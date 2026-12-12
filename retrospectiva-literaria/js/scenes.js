// Cada cena cria seu DOM e retorna uma timeline GSAP. A timeline mestre (main.js) as encadeia.
// Para criar uma cena nova: escreva uma função (stage, data) => timeline e registre em Scenes.list.
(function () {
  const timing = window.RETRO.timing;

  function makeScene(stage, id, html) {
    const s = document.createElement("section");
    s.className = "scene"; s.id = id; s.innerHTML = html;
    stage.appendChild(s);
    return s;
  }
  // Mostra a cena no início e esconde no fim da sua timeline
  function wrap(scene, tl, dur) {
    return gsap.timeline()
      .set(scene, { visibility: "visible" })
      .add(tl)
      .to(scene, { autoAlpha: 0, duration: timing.transition }, dur - timing.transition)
      .set(scene, { visibility: "hidden" });
  }

  // CENA 1 — Introdução
  function intro(stage, d) {
    const s = makeScene(stage, "scene-intro", `<h1 class="title"></h1><p class="subtitle">${d.year}</p>`);
    const words = Anim.splitWords(s.querySelector(".title"), d.title);
    const tl = gsap.timeline();
    tl.from(words, { yPercent: 110, rotation: 3, duration: timing.transition * 2, stagger: timing.transition * .3, ease: "power3.out" })
      .from(s.querySelector(".subtitle"), { autoAlpha: 0, y: 18, duration: timing.transition * 1.5 }, "-=.15");
    // TODO: elementos de livros flutuando ao fundo, abertura cinematográfica
    return wrap(s, tl, timing.opening);
  }

  // CENA 2 — Um bloco curto por livro
  function books(stage, d) {
    const master = gsap.timeline();
    d.books.forEach((b, i) => {
      const bg = b.cover ? `background-image:url('${b.cover}')` : `background:${b.color}`;
      const s = makeScene(stage, "scene-book-" + i, `
        <div class="cover" style="${bg}">${b.cover ? "" : b.title}</div>
        <h2 class="book-title">${b.title}</h2>
        <p class="book-author">${b.author}</p>
        <p class="stars">${Anim.stars(b.rating)}</p>
        <p class="comment">${b.comment || ""}</p>`);
      const tl = gsap.timeline();
      tl.from(s.querySelector(".cover"), { rotationY: -16, z: -40, autoAlpha: 0, duration: timing.transition, ease: "power2.out" })
        .to(s.querySelector(".cover"), { scale: 1.015, duration: timing.bookDisplay, ease: "none" }, 0)
        .from(s.querySelectorAll(".book-title,.book-author,.stars,.comment"), {
          y: 16, autoAlpha: 0, duration: timing.transition, stagger: timing.transition * .15
        }, timing.transition * .5);
      // TODO: variações de entrada por livro (aproximação, rotação, profundidade)
      master.add(wrap(s, tl, timing.bookDisplay));
    });
    return master;
  }

  // CENA 3 — Destaques (versão base: favoritos com frase)
  function highlights(stage, d) {
    const master = gsap.timeline();
    d.books.filter(b => b.favorite && b.quote).forEach((b, i) => {
      const s = makeScene(stage, "scene-fav-" + i,
        `<p class="quote">“${b.quote}”</p><p class="book-author">${b.title} — ${b.author}</p>`);
      const tl = gsap.timeline();
      tl.from(s.querySelector(".quote"), { scale: .97, autoAlpha: 0, duration: timing.transition * 2, ease: "power2.out" }, 0)
        .from(s.querySelector(".book-author"), { autoAlpha: 0, y: 12, duration: timing.transition }, timing.transition * 1.5);
      master.add(wrap(s, tl, timing.highlight));
    });
    return master;
  }

  // CENA 4 — Estatísticas
  function stats(stage, d) {
    const pages = d.books.reduce((t, b) => t + (b.pages || 0), 0);
    const s = makeScene(stage, "scene-stats", `
      <div class="stat"><div class="num" id="n-books">0</div><div class="lbl">livros lidos</div></div>
      <div class="stat"><div class="num" id="n-pages">0</div><div class="lbl">páginas viradas</div></div>`);
    const tl = gsap.timeline();
    tl.from(s.querySelectorAll(".stat"), { autoAlpha: 0, y: 30, duration: timing.transition * 1.5, stagger: timing.transition * .5 })
      .add(Anim.counter(s.querySelector("#n-books"), d.books.length, timing.statistics * .4), .15)
      .add(Anim.counter(s.querySelector("#n-pages"), pages, timing.statistics * .5), .35);
    // TODO: média de notas, gêneros, autor mais lido
    return wrap(s, tl, timing.statistics);
  }

  // CENA 5 — Encerramento
  function outro(stage, d) {
    const s = makeScene(stage, "scene-outro", `<h2 class="title" style="font-size:110px"></h2>`);
    const words = Anim.splitWords(s.querySelector(".title"), d.closing);
    const tl = gsap.timeline();
    tl.from(words, { yPercent: 110, duration: timing.transition * 2, stagger: timing.transition * .2, ease: "power3.out" });
    return wrap(s, tl, timing.closing);
  }

  window.Scenes = { list: [intro, books, highlights, stats, outro] };
})();
