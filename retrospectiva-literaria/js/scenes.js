// Cada cena cria seu DOM e retorna uma timeline GSAP. A timeline mestre (main.js) as encadeia.
// Para criar uma cena nova: escreva uma função (stage, data) => timeline e registre em Scenes.list.
(function () {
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
      .to(scene, { autoAlpha: 0, duration: .6 }, dur - .6)
      .set(scene, { visibility: "hidden" });
  }

  // CENA 1 — Introdução
  function intro(stage, d) {
    const s = makeScene(stage, "scene-intro", `<h1 class="title"></h1><p class="subtitle">${d.year}</p>`);
    const words = Anim.splitWords(s.querySelector(".title"), d.title);
    const tl = gsap.timeline();
    tl.from(words, { yPercent: 110, rotation: 4, duration: 1.1, stagger: .18, ease: "power4.out" })
      .from(".subtitle", { autoAlpha: 0, y: 30, duration: 1 }, "-=.3");
    // TODO: elementos de livros flutuando ao fundo, abertura cinematográfica
    return wrap(s, tl, 6);
  }

  // CENA 2 — Um bloco por livro (4s cada)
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
      tl.from(s.querySelector(".cover"), { rotationY: -70, z: -600, autoAlpha: 0, duration: 1.2, ease: "power3.out" })
        .to(s.querySelector(".cover"), { rotationY: 8, scale: 1.04, duration: 3, ease: "none" }, 0)
        .from(s.querySelectorAll(".book-title,.book-author,.stars,.comment"), { y: 40, autoAlpha: 0, duration: .8, stagger: .15 }, .6);
      // TODO: variações de entrada por livro (aproximação, rotação, profundidade)
      master.add(wrap(s, tl, 4));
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
      tl.from(".quote", { scale: .9, autoAlpha: 0, duration: 1.2, ease: "power2.out" }, 0)
        .from(s.querySelector(".book-author"), { autoAlpha: 0, y: 20, duration: .8 }, .8);
      master.add(wrap(s, tl, 4));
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
    tl.from(s.querySelectorAll(".stat"), { autoAlpha: 0, y: 60, duration: .8, stagger: .3 })
      .add(Anim.counter(s.querySelector("#n-books"), d.books.length, 2), .2)
      .add(Anim.counter(s.querySelector("#n-pages"), pages, 2.5), .5);
    // TODO: média de notas, gêneros, autor mais lido
    return wrap(s, tl, 6);
  }

  // CENA 5 — Encerramento
  function outro(stage, d) {
    const s = makeScene(stage, "scene-outro", `<h2 class="title" style="font-size:110px"></h2>`);
    const words = Anim.splitWords(s.querySelector(".title"), d.closing);
    const tl = gsap.timeline();
    tl.from(words, { yPercent: 110, duration: 1, stagger: .12, ease: "power4.out" });
    return wrap(s, tl, 5);
  }

  window.Scenes = { list: [intro, books, highlights, stats, outro] };
})();
