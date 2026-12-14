const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const projectRoot = path.resolve(__dirname, "..");
const outputDirectory = path.join(projectRoot, "exports");
const outputPath = path.join(outputDirectory, "retrospectiva-2026.mp4");
const videoSize = { width: 1080, height: 1920 };
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

function startServer() {
  const server = http.createServer((request, response) => {
    let filePath;
    try {
      const requestPath = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      filePath = path.resolve(projectRoot, `.${requestPath === "/" ? "/index.html" : requestPath}`);
    } catch (error) {
      response.writeHead(400).end("Bad request");
      return;
    }

    if (filePath !== projectRoot && !filePath.startsWith(projectRoot + path.sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, contents) => {
      if (error) {
        response.writeHead(error.code === "ENOENT" ? 404 : 500).end("File unavailable");
        return;
      }

      response.writeHead(200, {
        "Cache-Control": "no-store",
        "Content-Type": contentTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream"
      });
      response.end(contents);
    });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function startScreenCapture(page, directory) {
  const session = await page.context().newCDPSession(page);
  const frames = [];
  let frameIndex = 0;
  let captureError;
  let writeQueue = Promise.resolve();
  let resolveFirstFrame;
  let rejectFirstFrame;
  const firstFrame = new Promise((resolve, reject) => {
    resolveFirstFrame = resolve;
    rejectFirstFrame = reject;
  });

  session.on("Page.screencastFrame", frame => {
    const filename = `frame-${String(frameIndex++).padStart(6, "0")}.jpg`;
    writeQueue = writeQueue
      .then(async () => {
        if (!Number.isFinite(frame.metadata.timestamp)) {
          throw new Error("O navegador não forneceu o horário de um quadro gravado.");
        }
        await fs.promises.writeFile(
          path.join(directory, filename),
          Buffer.from(frame.data, "base64")
        );
        frames.push({ filename, timestamp: frame.metadata.timestamp });
        if (frames.length === 1) resolveFirstFrame();
      })
      .catch(error => {
        captureError = error;
        rejectFirstFrame(error);
      })
      .then(() => session.send("Page.screencastFrameAck", { sessionId: frame.sessionId }))
      .catch(error => {
        captureError = captureError || error;
      });
  });

  await session.send("Page.startScreencast", {
    everyNthFrame: 1,
    format: "jpeg",
    maxHeight: videoSize.height,
    maxWidth: videoSize.width,
    quality: 95
  });
  await firstFrame;
  await writeQueue;
  const initialFrame = frames.shift();
  if (initialFrame) {
    await fs.promises.rm(path.join(directory, initialFrame.filename), { force: true });
  }

  return async () => {
    await session.send("Page.stopScreencast");
    await writeQueue;
    await session.detach();
    if (captureError) throw captureError;
    if (frames.length < 2) throw new Error("A captura terminou sem quadros suficientes para exportar.");

    const tailDuration = 1 / 30;
    const manifest = [];
    for (let index = 0; index < frames.length; index++) {
      manifest.push(`file '${frames[index].filename}'`);
      const duration = index + 1 < frames.length
        ? frames[index + 1].timestamp - frames[index].timestamp
        : tailDuration;
      manifest.push(`duration ${Math.max(duration, 0.001).toFixed(6)}`);
    }
    manifest.push(`file '${frames[frames.length - 1].filename}'`);

    const manifestPath = path.join(directory, "frames.txt");
    await fs.promises.writeFile(manifestPath, manifest.join("\n"), "utf8");
    const durationSeconds = frames[frames.length - 1].timestamp - frames[0].timestamp + tailDuration;
    return { manifestPath, durationSeconds };
  };
}

function convertVideo(inputPath, outputPath, durationSeconds) {
  const ffmpegPath = require("ffmpeg-static");
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    throw new Error("FFmpeg não foi encontrado. Execute npm install novamente para instalar ffmpeg-static.");
  }

  const args = [
    "-y",
    "-f", "concat",
    "-safe", "0",
    "-i", inputPath,
    "-t", durationSeconds.toFixed(3),
    "-an",
    "-vf", `fps=30,scale=${videoSize.width}:${videoSize.height}:flags=lanczos`,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    outputPath
  ];

  return new Promise((resolve, reject) => {
    const process = spawn(ffmpegPath, args, { stdio: "inherit" });
    process.once("error", reject);
    process.once("close", code => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg encerrou com código ${code}.`));
    });
  });
}

async function exportVideo() {
  let server;
  let browser;
  let context;
  let page;
  let temporaryDirectory;
  let stopScreenCapture;

  try {
    fs.mkdirSync(outputDirectory, { recursive: true });
    temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "retrospectiva-"));
    server = await startServer();
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Não foi possível iniciar o servidor local do website.");
    }

    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({
      viewport: videoSize,
      deviceScaleFactor: 1
    });
    page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") console.error(`Navegador: ${message.text()}`);
    });

    const response = await page.goto(`http://127.0.0.1:${address.port}/?export=video`, { waitUntil: "load" });
    console.log(`Website carregado (HTTP ${response.status()}).`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const backgrounds = Array.from(document.querySelectorAll(".cover"))
        .map(element => getComputedStyle(element).backgroundImage)
        .flatMap(value => Array.from(value.matchAll(/url\(["']?(.*?)["']?\)/g), match => match[1]));
      await Promise.all(backgrounds.map(url => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = () => reject(new Error(`Não foi possível carregar a imagem: ${url}`));
        image.src = url;
      })));
    });
    const layout = await page.evaluate(() => {
      const bounds = document.getElementById("stage").getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        stageWidth: bounds.width,
        stageHeight: bounds.height,
        controlsHidden: getComputedStyle(document.getElementById("controls")).display === "none"
      };
    });
    if (layout.viewportWidth !== videoSize.width || layout.viewportHeight !== videoSize.height
      || layout.stageWidth !== videoSize.width || layout.stageHeight !== videoSize.height
      || !layout.controlsHidden) {
      throw new Error(`O quadro de exportação está fora do formato esperado: ${JSON.stringify(layout)}`);
    }

    const animationReady = await page.evaluate(() => Boolean(window.retro && window.retro.master));
    if (!animationReady) {
      throw new Error(`O website não inicializou a timeline da animação. Erros: ${pageErrors.join("; ")}`);
    }

    console.log("Gravando a retrospectiva em 1080 × 1920...");
    await page.evaluate(() => {
      window.retro.master.pause(0);
    });
    stopScreenCapture = await startScreenCapture(page, temporaryDirectory);
    await page.evaluate(() => new Promise(resolve => {
      const timeline = window.retro.master;
      const onComplete = timeline.eventCallback("onComplete");
      timeline.eventCallback("onComplete", () => {
        if (onComplete) onComplete.call(timeline);
        resolve();
      });
      timeline.restart();
    }));
    await page.waitForTimeout(500);
    const recording = await stopScreenCapture();
    stopScreenCapture = undefined;

    if (pageErrors.length) {
      throw new Error(`Erro durante a animação: ${pageErrors.join("; ")}`);
    }

    await page.close();
    await context.close();
    context = undefined;
    await browser.close();
    browser = undefined;

    console.log("Convertendo para MP4...");
    await convertVideo(recording.manifestPath, outputPath, recording.durationSeconds);
    const output = fs.statSync(outputPath);
    if (!output.size) throw new Error("O arquivo MP4 foi gerado vazio.");
    console.log(`Vídeo pronto: ${outputPath}`);
  } finally {
    if (stopScreenCapture) await stopScreenCapture();
    if (page && !page.isClosed()) await page.close();
    if (context) await context.close();
    if (browser) await browser.close();
    if (server) await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    if (temporaryDirectory) fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

exportVideo().catch(error => {
  console.error(`Falha na exportação: ${error.message}`);
  process.exitCode = 1;
});
