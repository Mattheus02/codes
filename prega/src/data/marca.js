// Nome e textos da tela num lugar só: trocar a marca é trocar este arquivo.
export const marca = {
  nome: 'Prega',
  // Logo desenhado para a marca: uma estrela de quatro pontas em que as duas pontas de lado correm sem fim (afinam até
  // sumir). logo = a estrela (nav, intro 3D, manifesto, favicon); rodape = a mesma estrela com as pontas de lado
  // esticadas, para sangrar pelas bordas da tela no rodapé. Desenho gerado por curvas cúbicas, um quarto por vez.
  logo: {
    viewBox: '-172 -51 344 102',
    d: 'M0 -50C2.2 -10 34 -4.4 170 0C34 4.4 2.2 10 0 50C-2.2 10 -34 4.4 -170 0C-34 -4.4 -2.2 -10 0 -50Z',
  },
  rodape: {
    viewBox: '-1000 -51 2000 102',
    d: 'M0 -50C2.2 -10 150 -4.6 1000 0C150 4.6 2.2 10 0 50C-2.2 10 -150 4.6 -1000 0C-150 -4.6 -2.2 -10 0 -50Z',
  },
  titulo: 'A rua é sua',
  apoio: {
    mouse: 'Oito looks, peça por peça. Clique no do meio.',
    toque: 'Oito looks, peça por peça. Toque no do meio.',
  },
  foco: {
    sobretitulo: (n, total) => `${n} / ${total}`,
    legenda: 'CADA NÚMERO, UMA PEÇA',
    fechar: 'Fechar o look',
  },
  painel: {
    titulo: 'Compre o look',
    // categoria de cada linha, abaixo do nome, como numa vitrine de loja
    rotulos: ['Roupa de cima', 'Roupa de baixo', 'Calçado'],
    adicionar: 'Adicionar à sacola',
    fechoTitulo: 'Leve o look completo',
    fechoFrase: 'Economize 10%',
    botao: 'Adicionar o look',
    botaoFeito: 'Adicionado',
  },
  sacola: {
    titulo: 'Sacola',
    vazia: 'Sua sacola está vazia. Toque no + de uma peça para adicionar.',
    total: 'Total',
    pecas: n => (n === 1 ? '1 item' : `${n} itens`),
    conjunto: 'Look completo',
    voltar: 'Voltar ao look',
    remover: 'Remover da sacola',
  },
  nav: [
    { rotulo: 'Looks', acao: 'looks' },
    { rotulo: 'Moletom', acao: 'moletom' },
    { rotulo: 'Jeans', acao: 'jeans' },
    { rotulo: 'Tênis', acao: 'tenis' },
  ],
  cursor: { ver: 'VER', arrastar: 'ANDA' },
  trilho: { anterior: 'Look anterior', proximo: 'Próximo look', pausar: 'Pausar', tocar: 'Tocar' },

  // A loja, abaixo do provador. Textos em caixa normal: o CSS põe em caixa alta o que é título.
  loja: {
    // manifesto: pedaços de texto, a estrela da marca, o trecho sublinhado e os recortes (public/loja/manifesto/<img>.webp)
    manifesto: [
      { logo: true },
      ' Pra quem faz da rua ',
      { sublinhado: 'o próprio campo' },
      ': a várzea ',
      { img: 'bola-futebol', alt: 'bola de futebol gasta de terra' },
      ' de domingo, o garrafão ',
      { img: 'bola-basquete', alt: 'bola de basquete de couro gasto' },
      ' da quadra, o último busão e a laje no fim da tarde. Roupa que aguenta o dia ',
      { img: 'tenis-branco', alt: 'tênis Prega Quadra Low branco' },
      ' e ainda volta pro rolê.',
    ],
    // arara (src/secoes/arara.js): as camisetas e os moletons dos looks, pendurados num cabide cada
    arara: {
      titulo: 'Direto da arara',
      frase: 'As camisetas e os moletons que os modelos vestem. Arraste pela arara, passe o mouse para virar a peça e clique para vê-la de todos os lados.',
      fraseToque: 'As camisetas e os moletons que os modelos vestem. Arraste pela arara, toque para virar a peça e toque de novo para vê-la de todos os lados.',
      lista: 'Peças na arara',
      dica: 'Setas para passar as peças, Enter para tirar da arara',
      frente: 'Ver a frente',
      costas: 'Ver as costas',
      girar: 'Arraste para os lados para girar.',
      adicionar: 'Adicionar à sacola',
      adicionado: 'Na sacola',
      verNoLook: 'Ver no look',
      fechar: 'Devolver à arara',
      doLook: nome => `Do look ${nome}`,
    },
    categorias: {
      rotulo: '(01) — Categorias',
      frase: 'Sete categorias e vinte e quatro peças, todas vestidas nos looks lá de cima. Escolha uma e a vitrine logo abaixo mostra só ela.',
      lista: 'Categorias da loja',
    },
    vitrine: {
      titulo: 'Pronto pro rolê',
      frase: 'Tudo o que aparece nos looks, em estoque. Pedido feito até as 14h sai no mesmo dia.',
      filtros: 'Filtrar a vitrine',
      anterior: 'Peças anteriores',
      proximo: 'Próximas peças',
      adicionar: 'Adicionar à sacola',
      adicionado: 'Adicionado à sacola',
      verNoLook: 'Ver no look',
      doLook: nome => `look ${nome}`,
    },
    rua: {
      titulo: 'Fora do provador',
      frase: 'Os looks nos lugares que dão nome a eles. Toque num ponto para levar a peça.',
      anterior: 'Foto anterior',
      proximo: 'Próxima foto',
      adicionado: 'Adicionado',
    },
    rodape: {
      titulo: 'Par novo?\nVocê sabe antes.', // \n: quebra de linha
      frase: 'Um e-mail por lançamento, e só.',
      campo: 'Seu e-mail',
      botao: 'Assinar',
      feito: 'Pronto. Até o próximo par.',
      erro: 'Confira o e-mail: falta alguma coisa nele.',
      colunas: [
        { titulo: 'Loja', links: ['Lançamentos', 'Tênis', 'Roupas', 'Looks'] },
        { titulo: 'Ajuda', links: ['Status do pedido', 'Entrega', 'Trocas e devoluções', 'Fale com a gente'] },
        { titulo: 'Por aí', links: ['Instagram', 'TikTok', 'YouTube', 'Strava'] },
      ],
      legal: '© 2026 Prega · Marca fictícia de demonstração',
      assinatura: 'Feito pra rua',
      topo: 'Voltar ao topo',
    },
  },
};
