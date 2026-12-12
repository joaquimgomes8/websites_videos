// Dados da retrospectiva. Edite aqui seus livros.
// Para usar capas reais: coloque o arquivo em assets/images/ e preencha "cover": "assets/images/capa1.jpg".
// TODO: interface para adicionar/remover/reordenar e salvar em localStorage.
window.RETRO = {
  year: 2026,
  title: "Minha retrospectiva literária",
  closing: "Que 2027 tenha mais páginas viradas.",
  timing: {
    bookDisplay: 1.8,
    transition: 0.25,
    opening: 3.5,
    closing: 2.5,
    highlight: 2.4,
    statistics: 3.5,
    overallSpeed: 1
  },
  books: [
    { title: "Cem Anos de Solidão", author: "Gabriel García Márquez", cover: "assets/images/cem_anos.jpg", color: "#6b1f2e", rating: 5, pages: 256,
      comment: "Que final foi esse???", favorite: true, quote: "...o tempo não estava passando...estava girando em círculos..." },

    { title: "Frarehaint 451", author: "Ray Bradbury", cover: "assets/images/Frarehaint.jpg", color: "#2f4a2a", rating: 5, pages: 624,
      comment: "Otima utopia!", favorite: true, quote: "Queimar era um prazer." },

    { title: "O Grande Gaspy", author: "F. Scott Fitzgerald", cover: "assets/images/o_grande_gaspy.jpg", color: "#3a2b5c", rating: 4, pages: 88,
      comment: "Curto, mas deixa marcas.", favorite: false, quote: "" },

    { title: "Todas as Suas Imperfeçoes", author: "Colleen Hoover", cover: "assets/images/todas_as_suas_imperfeicoes.jpg", color: "#7a4a1c", rating: 4, pages: 264,
      comment: "Que romance!!!", favorite: false, quote: "" }
  ]
};
