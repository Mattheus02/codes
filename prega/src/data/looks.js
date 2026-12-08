// Os 8 looks da fila, na ordem do anel (o 01 abre no centro). Editar peça, preço ou pino é aqui e só aqui.
//
// Imagens em public/looks/NN/:
//   recorte-1024.webp   modelo de corpo inteiro, recortado em alfa, 1024 × 1536 (2:3), com a sombra de chão
//   recorte-1536.webp   o mesmo em 1536 × 2304, para telas que mostram o foco com mais de 1536 px de altura
//   produto-1/2/3.webp  foto de cada peça no painel (1 = parte de cima, 2 = parte de baixo, 3 = tênis)
// Os recortes saem da foto original inteira, numa reamostragem só (arquivos/fonte/recorte-hd.py), e têm todos o mesmo
// enquadramento: topo da cabeça a 8 % da altura e sola a 94 %. O desfoque das vagas é filter na tela, não arquivo.
//
// pino: posição em % da imagem do recorte (x da borda esquerda, y do topo da imagem). O pino N é a peça da linha N.
// selo: texto curto sobre a foto da peça (ou null).
// tipo: o que os links da nav procuram ('moletom', 'jeans', 'tenis'; a bota é 'bota' e não entra em Tênis).

const img = (id, arquivo) => `${import.meta.env.BASE_URL}looks/${id}/${arquivo}`;

// A de 1536 só em tela grande que mostra o foco com bem mais de 1536 px de altura (altura do recorte, 62 % da tela,
// × a escala do foco × a densidade): monitor 4K, iMac 5K. Num MacBook (840 de altura, 2×) o foco pede 1260 px e vale a
// de 1024. No celular, sempre a de 1024: no foco ela amplia uns 6 % num iPhone de 3×, invisível, e as oito
// decodificadas ocupam 50 MB em vez de 113 (o Safari do iPhone aguenta ~150 MB de imagens na página inteira).
const largo = matchMedia('(min-width: 900px)').matches;
const precisa = 0.623 * 1.205 * innerHeight * (devicePixelRatio || 1);
const RECORTE = largo && precisa > 1700 ? 'recorte-1536.webp' : 'recorte-1024.webp';

const look = ({ id, nome, alt, pecas }) => ({
  id,
  nome,
  alt,
  recorte: img(id, RECORTE),
  pecas: pecas.map((p, i) => ({ ...p, n: i + 1, foto: img(id, `produto-${i + 1}.webp`), fundo: i === 2 ? 'branco' : 'cabide' })),
});

export const looks = [
  look({
    id: '01',
    nome: 'Baile',
    alt: 'Rapaz de pele morena escura e cavanhaque, de capuz sobre gorro creme com strass, moletom creme com zíper, correntes douradas, cinto branco de ilhós, calça cargo camuflada bem larga e botas Prega trigo.',
    pecas: [
      { tipo: 'moletom', nome: 'Moletom Prega Zip Creme', preco: 499, pino: { x: 59, y: 30 }, selo: null, fotoAlt: 'Moletom creme de capuz com zíper, curto e quadrado, no cabide' },
      { tipo: 'cargo', nome: 'Calça Cargo Prega Camuflada', preco: 449, pino: { x: 42, y: 60 }, selo: null, fotoAlt: 'Calça cargo larga em camuflado verde e bege, no cabide' },
      { tipo: 'bota', nome: 'Bota Prega Trigo', preco: 899, pino: { x: 39, y: 91.3 }, selo: null, fotoAlt: 'Par de botas Prega de nobuck trigo com solado tratorado, de lado e de frente' },
    ],
  }),
  look({
    id: '02',
    nome: 'Último Busão',
    alt: 'Rapaz de pele clara com capuz cinza sobre durag preto, moletom mescla aberto sobre camiseta branca, uma mão no bolso, jeans índigo cru bem largo e botas Prega trigo de cano alto.',
    pecas: [
      { tipo: 'moletom', nome: 'Moletom Prega Zip Mescla', preco: 449, pino: { x: 60, y: 29 }, selo: null, fotoAlt: 'Moletom cinza mescla de capuz com zíper, no cabide' },
      { tipo: 'jeans', nome: 'Jeans Prega Índigo Cru', preco: 399, pino: { x: 42, y: 60 }, selo: 'Novo', fotoAlt: 'Calça jeans índigo cru, larga, com pesponto caramelo, no cabide' },
      { tipo: 'bota', nome: 'Bota Prega Trigo Cano Alto', preco: 949, pino: { x: 38.5, y: 91.3 }, selo: null, fotoAlt: 'Par de botas Prega de nobuck trigo, cano alto, de lado e de frente' },
    ],
  }),
  look({
    id: '03',
    nome: 'Várzea',
    alt: 'Rapaz magro de pele clara e cabelo cacheado sob gorro azul, de camisa de futebol amarela retrô com o número 9, bermuda jeans preta lavada com corrente, meias brancas e Prega Várzea com sola de borracha.',
    pecas: [
      { tipo: 'camisa', nome: 'Camisa Prega Retrô Amarela', preco: 349, pino: { x: 58, y: 30 }, selo: null, fotoAlt: 'Camisa de futebol amarela com gola e frisos verdes e o número 9, no cabide' },
      { tipo: 'jeans', nome: 'Bermuda Jeans Prega Preta', preco: 299, pino: { x: 43, y: 63 }, selo: null, fotoAlt: 'Bermuda jeans preta lavada, longa e larga, com corrente, no cabide' },
      { tipo: 'tenis', nome: 'Prega Várzea', preco: 599, pino: { x: 38.5, y: 91.5 }, selo: null, fotoAlt: 'Par de Prega Várzea branco com biqueira de camurça e sola de borracha, de lado e de frente' },
    ],
  }),
  look({
    id: '04',
    nome: 'Garrafão',
    alt: 'Rapaz de pele clara com tatuagens no pescoço, gorro preto e óculos escuros estreitos, de moletom canguru preto sobre camiseta branca, cinto preto, calça de sarja preta bem larga e Prega Quadra High trigo.',
    pecas: [
      { tipo: 'moletom', nome: 'Moletom Prega Canguru Preto', preco: 449, pino: { x: 57, y: 31 }, selo: 'Novo', fotoAlt: 'Moletom preto de capuz com bolso canguru, no cabide' },
      { tipo: 'sarja', nome: 'Calça Prega Sarja Preta', preco: 399, pino: { x: 43, y: 62 }, selo: null, fotoAlt: 'Calça de sarja preta bem larga, no cabide' },
      { tipo: 'tenis', nome: 'Prega Quadra High Trigo', preco: 999, pino: { x: 38.5, y: 91.3 }, selo: null, fotoAlt: 'Par de Prega Quadra High de nobuck trigo com tira no tornozelo, de lado e de frente' },
    ],
  }),
  look({
    id: '05',
    nome: 'Laje',
    alt: 'Rapaz de pele preta e cabelo crespo torcido, de camiseta branca larga, uma mão no bolso, bermuda jeans clara com correntes, meias brancas e Prega Mola prata.',
    pecas: [
      { tipo: 'camiseta', nome: 'Camiseta Prega Branca Larga', preco: 229, pino: { x: 57, y: 32 }, selo: null, fotoAlt: 'Camiseta branca larga, de ombro caído, no cabide' },
      { tipo: 'jeans', nome: 'Bermuda Jeans Prega Clara', preco: 299, pino: { x: 42, y: 64 }, selo: null, fotoAlt: 'Bermuda jeans azul-claro lavada, longa e larga, com correntes, no cabide' },
      { tipo: 'tenis', nome: 'Prega Mola', preco: 1199, pino: { x: 38.5, y: 91 }, selo: null, fotoAlt: 'Par de Prega Mola branco e prata de tela e cabedal metalizado, de lado e de frente' },
    ],
  }),
  look({
    id: '06',
    nome: 'Calçadão',
    alt: 'Rapaz de pele preta e tranças curtas, com correntes douradas, de camiseta cinza com recortes brancos, bermuda jeans cinza desfiada com chaves no passante, meias brancas e Prega Fôlego branco.',
    pecas: [
      { tipo: 'camiseta', nome: 'Camiseta Prega Recortes Cinza', preco: 249, pino: { x: 57, y: 32 }, selo: null, fotoAlt: 'Camiseta cinza com recortes brancos nos ombros e nas laterais, no cabide' },
      { tipo: 'jeans', nome: 'Bermuda Jeans Prega Cinza', preco: 319, pino: { x: 42, y: 63 }, selo: null, fotoAlt: 'Bermuda jeans cinza manchada, com barra desfiada, no cabide' },
      { tipo: 'tenis', nome: 'Prega Fôlego', preco: 1099, pino: { x: 38.5, y: 91 }, selo: null, fotoAlt: 'Par de Prega Fôlego todo branco, de lado e de frente' },
    ],
  }),
  look({
    id: '07',
    nome: 'Garoa',
    alt: 'Rapaz de pele preta com balaclava preta até o nariz, gorro preto e óculos de neve, de jaqueta puffer preta aberta sobre moletom preto, calça de neve preta e botas Prega Trilha pretas.',
    pecas: [
      { tipo: 'jaqueta', nome: 'Jaqueta Puffer Prega Preta', preco: 1199, pino: { x: 59, y: 33 }, selo: null, fotoAlt: 'Jaqueta puffer preta com capuz, no cabide' },
      { tipo: 'calca', nome: 'Calça de Neve Prega Preta', preco: 699, pino: { x: 44, y: 62 }, selo: null, fotoAlt: 'Calça de neve preta com bolso cargo, no cabide' },
      { tipo: 'bota', nome: 'Bota Prega Trilha Preta', preco: 999, pino: { x: 39.5, y: 91.3 }, selo: null, fotoAlt: 'Par de botas Prega Trilha pretas impermeáveis com solado tratorado, de lado e de frente' },
    ],
  }),
  look({
    id: '08',
    nome: 'Rolê',
    alt: 'Rapaz de pele preta e dreads até o ombro sob boné verde-oliva, de jaqueta bomber creme com chamas nas mangas, mãos no cinto, calça cargo camuflada bem larga e Prega Quadra Low branco.',
    pecas: [
      { tipo: 'jaqueta', nome: 'Jaqueta Bomber Prega Creme', preco: 899, pino: { x: 57, y: 36 }, selo: null, fotoAlt: 'Jaqueta bomber de lona creme com chamas nas mangas, no cabide' },
      { tipo: 'cargo', nome: 'Calça Cargo Prega Camuflada Lavada', preco: 499, pino: { x: 43, y: 63 }, selo: null, fotoAlt: 'Calça cargo camuflada lavada, bem larga, franzida no tornozelo, no cabide' },
      { tipo: 'tenis', nome: 'Prega Quadra Low Branco', preco: 799, pino: { x: 37.5, y: 92 }, selo: null, fotoAlt: 'Par de Prega Quadra Low todo branco, de lado e de frente' },
    ],
  }),
];

// desconto do conjunto (as três peças juntas)
export const DESCONTO_CONJUNTO = 0.1;

export const soma = l => l.pecas.reduce((t, p) => t + p.preco, 0);
export const precoConjunto = l => Math.round(soma(l) * (1 - DESCONTO_CONJUNTO) * 100) / 100;

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = v => moeda.format(v);
