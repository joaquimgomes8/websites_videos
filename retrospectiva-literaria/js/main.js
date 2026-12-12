// Ponto de entrada: monta o palco, a timeline mestre e os controles.
(function () {
  const stage = document.getElementById("stage");
  const data = window.RETRO;
  const timing = data.timing;
  const exportMode = new URLSearchParams(window.location.search).get("export") === "video";
  let master;
  let selectedSpeed = 1;

  if (exportMode) document.body.classList.add("video-export");

  function applySpeed() {
    master.timeScale(timing.overallSpeed * selectedSpeed);
  }

  // Escala o palco 1080x1920 para caber na janela, mantendo 9:16
  function fit() {
    const vp = document.getElementById("viewport");
    const k = Math.min(vp.clientWidth / 1080, vp.clientHeight / 1920);
    stage.style.transform = `scale(${k})`;
  }

  function build() {
    Anim.dust(stage);
    master = gsap.timeline({ paused: true });
    Scenes.list.forEach(fn => master.add(fn(stage, data)));
    // TODO: trilha de áudio (assets/audio) sincronizada com a timeline
  }

  function bindControls() {
    const playBtn = document.getElementById("btn-play");
    playBtn.onclick = () => {
      if (master.paused() || master.progress() === 1) {
        if (master.progress() === 1) master.restart(); else master.play();
        playBtn.textContent = "Pausar";
      } else { master.pause(); playBtn.textContent = "Reproduzir"; }
    };
    document.getElementById("btn-restart").onclick = () => { master.restart(); playBtn.textContent = "Pausar"; };
    document.getElementById("speed").onchange = e => {
      selectedSpeed = parseFloat(e.target.value);
      applySpeed();
    };
    master.eventCallback("onComplete", () => (playBtn.textContent = "Reproduzir"));
    document.getElementById("btn-export").onclick = () => {
      master.pause(0);
      applySpeed();
      const playbackRate = timing.overallSpeed * selectedSpeed;
      Exporter.record({
        durationMs: master.duration() / playbackRate * 1000,
        onStart: () => master.play()
      });
    };
  }

  window.addEventListener("resize", fit);
  fit(); build(); applySpeed(); bindControls();
  window.retro = { master }; // facilita depurar no console: retro.master.seek(10)
})();
