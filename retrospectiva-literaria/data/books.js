// Dados da retrospectiva. Edite aqui seus livros.
// Para usar capas reais: coloque o arquivo em assets/images/ e preencha "cover": "assets/images/capa1.jpg".
// TODO: interface para adicionar/remover/reordenar e salvar em localStorage.
window.RETRO = {
  year: 2026,
  title: "Minha retrospectiva literária",
  closing: "Que 2027 tenha mais.",
  timing: {
    bookDisplay: 2.5,
    transition: 0.25,
    opening: 3,
    closing: 2,
    highlight: 2.4,
    statistics: 3.5,
    overallSpeed: 1
  },
  books: [
    { title: "Cem Anos de Solidão", author: "Gabriel García Márquez", cover: "assets/images/cem_anos.jpg", color: "#6b1f2e", rating: 5, pages: 256,
      comment: "Que final foi esse???", favorite: true, quote: "...o tempo não estava passando...estava girando em círculos..." },

    { title: "Frarehaint 451", author: "Ray Bradbury", cover: "assets/images/Frarehaint.jpg", color: "#2f4a2a", rating: 4, pages: 624,
      comment: "Otima utopia!", favorite: true, quote: "Queimar era um prazer." },

    { title: "O Grande Gaspy", author: "F. Scott Fitzgerald", cover: "assets/images/o_grande_gaspy.jpg", color: "#3a2b5c", rating: 5, pages: 88,
      comment: "Curto, mas deixa marcas.", favorite: false, quote: "" },

    { title: "Todas as Suas Imperfeçoes", author: "Colleen Hoover", cover: "assets/images/todas_as_suas_imperfeicoes.jpg", color: "#7a4a1c", rating: 4, pages: 264,
      comment: "Que romance!!!", favorite: false, quote: "" },

    { title: "Divina Comedia: O Inferno de Dante", author: "Dante Alighieri", cover: "assets/images/inferno_de_dante.jpg", color: "#7a4a1c", rating: 3, pages: 264,
      comment: "Isso é uma obra-prima!", favorite: false, quote: "" },

    { title: "Admirável Mundo Novo", author: "Aldous Huxley", cover: "assets/images/admiravel_mundo_novo.jpg", color: "#7a4a1c", rating: 5, pages: 264,
      comment: "Final inesquecível!", favorite: false, quote: "" },

    { title: "Verity", author: "Colleen Hoover", cover: "assets/images/verity.jpg", color: "#7a4a1c", rating: 4, pages: 264,
      comment: "Comercial, mas bom.", favorite: false, quote: "" },

    { title: "Demonio ou Anjo", author: "Anne Holt", cover: "assets/images/demonio_ou_anjo.jpg", color: "#7a4a1c", rating: 3, pages: 264,
      comment: "Vale a pena.", favorite: false, quote: "" },

    { title: "A Insustentável Leveza do Ser", author: "Milan Kundera", cover: "assets/images/a_insustentavel_leveza_do_ser.jpg", color: "#7a4a1c", rating: 2, pages: 264,
      comment: "So pra quem gosta de filosofia", favorite: false, quote: "" },

    { title: "A Torre Negra: O Pistoleiro", author: "Stephen King", cover: "assets/images/a_torre_negra_o_pistoleiro.jpg", color: "#7a4a1c", rating: 4, pages: 264,
      comment: "Stephen King nao é o melhor escritor de terror?", favorite: false, quote: "" },

    { title: "Frankenstein", author: "Mary Shelley", cover: "assets/images/frankenstein.jpg", color: "#7a4a1c", rating: 4, pages: 264,
      comment: "Ainda lendo, mas otimo!", favorite: false, quote: "" }
  ]
};
