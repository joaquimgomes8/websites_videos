// Helpers de animação reutilizáveis (GSAP). Adicione novos efeitos aqui.
window.Anim = {
  // Partículas de poeira iluminadas pelo abajur (efeito contínuo, independe da timeline)
  dust(stage, count = 40) {
    for (let i = 0; i < count; i++) {
      const d = document.createElement("div");
      d.className = "dust";
      stage.appendChild(d);
      gsap.set(d, { x: gsap.utils.random(0, 1080), y: gsap.utils.random(0, 1920), scale: gsap.utils.random(.5, 2) });
      gsap.to(d, { y: "-=" + gsap.utils.random(200, 500), x: "+=" + gsap.utils.random(-80, 80),
        opacity: gsap.utils.random(.2, .7), duration: gsap.utils.random(6, 12),
        repeat: -1, yoyo: true, ease: "sine.inOut", delay: gsap.utils.random(0, 5) });
    }
  },

  // Divide um texto em palavras com máscara para revelar de baixo para cima
  splitWords(el, text) {
    el.innerHTML = text.split(" ").map(w => `<span class="w"><span>${w}</span></span>`).join(" ");
    return el.querySelectorAll(".w > span");
  },

  // Contador numérico animado
  counter(el, to, duration = 2) {
    const o = { v: 0 };
    return gsap.to(o, { v: to, duration, ease: "power2.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
  },

  stars(n) { return "★".repeat(n) + "☆".repeat(5 - n); }
};
