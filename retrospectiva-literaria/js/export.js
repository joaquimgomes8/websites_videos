// Exportação — ESTRUTURA INICIAL.
// Versão 1 (funcional): grava a aba do navegador com getDisplayMedia + MediaRecorder -> arquivo .webm.
// TODO (próxima etapa): renderizar quadro a quadro em <canvas> a 30 FPS (resolução exata 1080x1920)
//   e converter para MP4 com ffmpeg.wasm (@ffmpeg/ffmpeg) ou FFmpeg local:
//   ffmpeg -i retrospectiva.webm -r 30 -c:v libx264 -pix_fmt yuv420p retrospectiva.mp4
window.Exporter = {
  isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder);
  },

  // onStart: chamado quando a gravação começa (para disparar a animação); onEnd: ao terminar
  async record({ onStart, durationMs }) {
    if (!this.isSupported()) { alert("Gravação não suportada neste navegador. Use Chrome ou Edge."); return; }
    // Dica: no diálogo, escolha "Esta guia" e esconda os controles/zoom para capturar só o palco.
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
    const rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9", videoBitsPerSecond: 12e6 });
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      a.download = "retrospectiva-2026.webm";
      a.click();
    };
    rec.start();
    onStart && onStart();
    setTimeout(() => rec.stop(), durationMs + 500);
  }
};
