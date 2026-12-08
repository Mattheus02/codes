// A fila em um laço só. Uma posição contínua P (float, em looks) decide tudo: cada figura tem um número inteiro n na
// linha infinita, fica a v = n − P do centro, e vaga(v) devolve eixo, escala e opacidade.
//
// - Nove elementos para as vagas −4 a +4. O elemento i guarda o n ≡ i (mod 9) que cai em [c − 4, c + 4], com
//   c = round(P). Ao passar de meio look, só o elemento que sai por uma ponta muda: vira o novo da outra ponta, com o
//   look seguinte (o elemento que sai por −4 é reaproveitado como o novo +4).
// - Cada vaga mostra o look n mod 8: o anel é de vagas, não de looks, e ±4 caem no mesmo look.
// - Uma câmera só (perspectiva(), abaixo). A escala de cada figura é a distância dela; os pés saem do horizonte e o
//   desfoque, da profundidade de campo com o foco no centro. Abrir o foco é a câmera avançar em direção ao modelo do
//   centro: ele cresce 1,205×, e os vizinhos, mais longe, crescem menos, abrem para os lados e desfocam enquanto somem.
// - Desfoque contínuo: filter: blur na figura (camada própria, will-change), recalculado a cada quadro em px da
//   figura (o filtro vem antes da escala do transform). Nada de versões pré-desfocadas trocando: na troca, a mistura
//   de uma nítida com uma borrada aparecia como imagem dupla.
// - O laço só roda enquanto algo anda (troca, arrasto, foco, entrada); parado, não gasta quadro.
// - Foco e fila não andam juntos: o foco só abre com a fila parada. Uma troca pedida com o foco aberto (ou
//   fechando) espera ele quase fechar para a fila sair do lugar, e quem reabre o foco é o palco, quando a fila para
//   (aoParar). O sumiço dos vizinhos ainda cai com a distância ao centro (pesoCentro), então nenhum caso que escape
//   dessa ordem apaga o modelo do centro seco: o que sai perde o foco andando e o que chega ganha andando.
import { vaga, VAGAS_N, PES_CENTRO, FANTASMA } from './anel.js';
import { C, T, tween, clamp01, lerp } from './curvas.js';
import { marcar } from './ocioso.js';

const N_EL = VAGAS_N * 2 + 1; // 9
// a fila sai do lugar quando o fechamento do foco passa desta fração do tempo (o foco já está em ~12 %)
const FECHA_ANTES_DE_ANDAR = 0.55;
// presença no centro: 1 na vaga 0, 0 a meia vaga, contínuo no meio
const pesoCentro = a => clamp01(1 - 2 * a);
const mod = (a, m) => ((a % m) + m) % m;
const agora = () => performance.now() / 1000;

// profundidade de campo: desfoque (px numa tela de 900 de altura) por unidade de distância à escala em foco.
// ±1 (0,875) dá 2,5 px; ±2 dá 4,5; ±3, 6,8; o fantasma (±4), 8,4.
const DESFOQUE_POR_ESCALA = 20;
// no foco, os vizinhos ganham este desfoque a mais enquanto somem (px numa tela de 900)
const DESFOQUE_SAIDA = 6;

/**
 * Câmera da fila. s = escala da figura com a câmera parada (1 = modelo do centro); F = quanto a câmera avançou
 * (1 parada, focoEscala no foco). Quem está a uma distância z ∝ 1/s fica, depois de a câmera andar, com a escala
 * 1 / (1/s − 1 + 1/F): o centro vai a F e os de trás crescem menos. Eixo e pés afastam do ponto de fuga e do
 * horizonte na mesma proporção.
 */
export const escalaNaCamera = (s, F) => 1 / (1 / s - 1 + 1 / F);

/**
 * @param {object} o
 * @param {HTMLElement} o.palco
 * @param {HTMLElement[]} o.figuras   nove .fig, cada uma com uma .fig-img (o recorte já traz a sombra de chão)
 * @param {HTMLElement} o.sobre       .fig-foco, a camada dos pinos e do clique do centro (sempre na vaga 0)
 * @param {object[]} o.looks
 * @param {MediaQueryList} o.celular
 * @param {MediaQueryList} o.menosMovimento
 */
export function criarFila({ palco, figuras, sobre, looks, celular, menosMovimento }) {
  const total = looks.length;
  let P = 0; // posição contínua
  let alvo = 0; // inteiro, sem módulo; o look é alvo mod 8
  let anim = null; // tween de P
  let arrastando = false;
  let foco = tween(0, 0, { duracao: 0 });
  let vizinhos = tween(1, 1, { duracao: 0 });
  let entrada = null; // { op, extra } durante a entrada da tela
  let rodando = false;
  let medida = null;
  let aoPararFila = []; // callbacks para quando a fila assentar

  const els = figuras.map((el, i) => ({
    el,
    i,
    n: null,
    img: el.querySelector('.fig-img'),
    fadeT0: null, // início do fade próprio do novo ±4
    cache: {},
  }));

  function medir() {
    const r = palco.getBoundingClientRect();
    const cs = getComputedStyle(document.documentElement);
    const cel = celular.matches;
    const H = sonda.getBoundingClientRect().height || innerHeight; // 100svh em px
    const focoEscala = parseFloat(cs.getPropertyValue('--foco-escala')) || 1.205;
    const focoPes = parseFloat(cs.getPropertyValue('--foco-pes')) || 94;
    const pes0 = PES_CENTRO[cel ? 'celular' : 'desktop'];
    medida = {
      W: r.width,
      topo: r.top,
      H,
      cel,
      focoEscala,
      pes0,
      // horizonte (% da tela): o mesmo que leva os pés do centro de pes0 a --foco-pes quando a câmera avança focoEscala
      horizonte: pes0 - (focoPes - pes0) / (focoEscala - 1),
      // 1 px de desenho (tela de 900 de altura; 844 no celular) em px desta tela
      px: H / (cel ? 844 : 900),
    };
  }
  const sonda = document.createElement('div');
  sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(sonda);

  // escreve só o que mudou: transform e opacidade a cada quadro, o resto raramente
  const escreve = (e, chave, valor, fn) => {
    if (e.cache[chave] !== valor) { e.cache[chave] = valor; fn(valor); }
  };

  function atribuir(e, n, emTroca) {
    const l = looks[mod(n, total)];
    const veioDeFora = e.n !== null && emTroca;
    e.n = n;
    e.img.src = l.recorte;
    e.el.dataset.look = l.id;
    e.fadeT0 = veioDeFora && anim ? anim.inicio : null;
  }

  // posição, escala e desfoque de uma figura de escala s (câmera parada) e eixo x (% do palco), com a câmera
  // avançada F. Pés no chão: afastam do horizonte na proporção da escala.
  function perspectiva(s, x, F) {
    const { horizonte, pes0 } = medida;
    const sc = escalaNaCamera(s, F);
    return {
      escala: sc,
      x: 50 + (x - 50) * (sc / s),
      pes: horizonte + (pes0 - horizonte) * sc,
      desfoque: DESFOQUE_POR_ESCALA * Math.abs(F - sc), // em foco só quem está na distância do centro
    };
  }

  function desenhar(t) {
    if (!medida) medir();
    const { W, H, topo, cel, focoEscala, px } = medida;
    const c = Math.round(P);
    const fT = foco.valor(t);
    const F = lerp(1, focoEscala, fT); // quanto a câmera avançou
    const viz = vizinhos.valor(t);
    const entOp = entrada ? entrada.op.valor(t) : 1;
    const extra = entrada ? entrada.extra.valor(t) : 0;
    let pendente = false;

    for (const e of els) {
      const n = c - VAGAS_N + mod(e.i - (c - VAGAS_N), N_EL);
      if (e.n !== n) atribuir(e, n, !!anim || arrastando);
      const v = n - P;
      const a = Math.abs(v);
      const g = vaga(v, cel);
      const wc = pesoCentro(a);
      const cam = perspectiva(g.escala, g.x, F);

      let op = g.opacidade;
      if (e.fadeT0 !== null && !cel) {
        // o novo ±4 fica parado na vaga e entra por último, com fade próprio
        const p = clamp01((t - e.fadeT0 - T.novoQuarto.inicio) / T.novoQuarto.duracao);
        op = (a >= VAGAS_N ? FANTASMA : op) * C.suave(p);
        if (p >= 1 || a < 3.5) e.fadeT0 = null;
        else pendente = true;
      }
      const saida = 1 - lerp(viz, 1, wc); // 0 → 1 enquanto os vizinhos somem no foco
      op *= 1 - saida; // o centro fica, e a passagem entre os dois é contínua
      op *= entOp;

      const x = (W * cam.x) / 100;
      const y = (H * cam.pes) / 100 - topo;
      e.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${cam.escala.toFixed(4)})`;
      escreve(e, 'op', op.toFixed(3), val => (e.el.style.opacity = val));
      escreve(e, 'vis', op > 0.002 ? '' : 'hidden', val => (e.el.style.visibility = val));
      escreve(e, 'z', g.z, val => (e.el.style.zIndex = val));
      escreve(e, 'alcance', a <= 2.5 && op > 0.5 && fT === 0, val => e.el.classList.toggle('is-alcance', val));

      // desfoque na tela, em px, convertido para px da figura (o filtro vem antes da escala do transform)
      const d = (cam.desfoque + extra + DESFOQUE_SAIDA * saida) * px;
      const local = d / cam.escala;
      escreve(e, 'filtro', local < 0.05 ? 'none' : `blur(${local.toFixed(2)}px)`, val => (e.el.style.filter = val));
    }

    // a camada dos pinos e do clique do centro fica sempre na vaga 0
    const c0 = perspectiva(1, 50, F);
    const y0 = (H * c0.pes) / 100 - topo;
    sobre.style.transform = `translate3d(${(W * 0.5).toFixed(2)}px, ${y0.toFixed(2)}px, 0) scale(${c0.escala.toFixed(4)})`;
    sobre.style.setProperty('--s', c0.escala.toFixed(4));

    return pendente;
  }

  function quadro() {
    const t = agora();
    if (anim && !arrastando) {
      P = anim.valor(t);
      if (anim.acabou(t)) { P = alvo; anim = null; }
    }
    if (entrada && entrada.op.acabou(t) && entrada.extra.acabou(t)) entrada = null;
    const pendente = desenhar(t);
    if (!anim && !arrastando && aoPararFila.length) {
      const fns = aoPararFila;
      aoPararFila = [];
      fns.forEach(fn => fn());
    }
    const ativo = pendente || arrastando || anim || entrada || !foco.acabou(t) || !vizinhos.acabou(t);
    if (ativo) requestAnimationFrame(quadro);
    else { rodando = false; marcar('fila', false); }
  }

  // com o foco fechando, a fila espera ele quase sumir; com o foco aberto, quem chama fecha antes (palco.js)
  function esperaDoFoco(t) {
    if (foco.para !== 0 || foco.acabou(t)) return 0;
    return Math.max(0, foco.inicio + foco.duracao * FECHA_ANTES_DE_ANDAR - t);
  }

  function pedir() {
    if (rodando) return;
    rodando = true;
    marcar('fila', true); // trabalho pesado de GPU (src/motion/ocioso.js) espera a fila parar
    requestAnimationFrame(quadro);
  }

  // Encaixe depois de um arrasto ou de um gesto no trackpad: a fila parte com a velocidade em que o gesto soltou
  // (looks/s) e assenta devagar. Curva de Hermite com a inclinação inicial casada com essa velocidade (de 0 a 3,
  // para não passar do alvo): do repouso, acelera e desacelera; embalada, continua no mesmo embalo, sem tranco.
  let soltura = null; // { vel, t }: a última soltura, para a troca que vem logo em seguida
  function encaixe(de, para, vel, extra = {}) {
    const duracao = duracaoAte(para);
    const D = para - de;
    const m0 = D ? Math.max(0, Math.min(3, (vel * duracao) / D)) : 0;
    const curva = u => m0 * (u * u * u - 2 * u * u + u) + 3 * u * u - 2 * u * u * u;
    return tween(de, para, { duracao, curva, ...extra });
  }

  function duracaoAte(destino) {
    const d = Math.abs(destino - P);
    if (d < 1) return lerp(T.encaixe, T.fila, d);
    return Math.min(T.fila + T.filaPorPasso * (d - 1), 1.1);
  }

  const api = {
    // troca de look pelo caminho do anel (passo de −4 a +4); anda a partir de onde a fila está agora
    irPara(passo) {
      alvo += passo;
      if (menosMovimento.matches) {
        P = alvo;
        anim = null;
        palco.querySelector('.fila')?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
      } else {
        const t = agora();
        const espera = esperaDoFoco(t);
        // vindo do foco, os vizinhos terminam de voltar antes de a fila andar: senão o modelo que sai do centro
        // passaria por vagas ainda apagadas e ficaria translúcido no caminho
        if (vizinhos.para === 1 && !vizinhos.acabou(t)) {
          vizinhos = tween(vizinhos.valor(t), 1, { duracao: Math.max(0.12, espera), curva: C.suave, inicio: t });
        }
        // logo depois de um arrasto ou gesto no trackpad: parte com a velocidade dele (encaixe). Parada, a fila
        // acelera e desacelera (C.troca); já andando (clique seguido), segue embalada com a curva de saída, que
        // começa rápida: recomeçar do zero de velocidade dava um tranco no meio do caminho
        const solta = soltura && t - soltura.t < 0.1 ? soltura : null;
        soltura = null;
        const andando = anim && !anim.acabou(t);
        if (solta && !espera) anim = encaixe(P, alvo, solta.vel, { inicio: t });
        else anim = tween(P, alvo, { duracao: duracaoAte(alvo), curva: andando ? C.fila : C.troca, atraso: espera, inicio: t });
      }
      pedir();
    },
    // a fila está parada no alvo (sem troca, sem arrasto)
    get parada() { return !anim && !arrastando && P === alvo; },
    // chama fn quando a fila assentar (na hora, se já está parada)
    aoParar(fn) {
      if (api.parada) { fn(); return; }
      aoPararFila.push(fn);
      pedir();
    },
    // arrasto: segura a fila onde está, move livre e, ao soltar, encaixa no alvo (ou volta)
    segurar() {
      arrastando = true;
      anim = null;
      pedir();
      return P;
    },
    mover(p) { P = p; pedir(); },
    // vel: looks/s no sentido em que P cresce, na hora em que o gesto soltou
    soltar({ vel = 0 } = {}) {
      arrastando = false;
      soltura = { vel, t: agora() };
      if (P !== alvo) anim = encaixe(P, alvo, vel, { inicio: agora() });
      pedir();
    },
    // o alvo atual, inteiro: o arrasto usa para saber quantos looks andou
    get alvo() { return alvo; },
    get posicao() { return P; },
    // vaga (inteira) em que a figura está agora; o clique em vizinho anda até ela
    vagaDe(el) {
      const e = els.find(x => x.el === el);
      return e ? Math.round(e.n - P) : null;
    },
    passoPx() { if (!medida) medir(); return (medida.W * (medida.cel ? 42 : 29.3)) / 100; },
    abrirFoco() {
      const t = agora();
      foco = tween(foco.valor(t), 1, { duracao: T.focoAbre, curva: C.fila, inicio: t });
      vizinhos = tween(vizinhos.valor(t), 0, { duracao: T.vizinhosSaem, curva: C.linear, atraso: 0.02, inicio: t });
      pedir();
    },
    fecharFoco() {
      const t = agora();
      foco = tween(foco.valor(t), 0, { duracao: T.focoFecha, curva: C.fila, inicio: t });
      vizinhos = tween(vizinhos.valor(t), 1, { duracao: T.vizinhosVoltam, curva: C.suave, atraso: T.vizinhosVoltamAtraso, inicio: t });
      pedir();
    },
    // entrada da tela: modelos aparecem e assentam saindo de um desfoque extra
    entrar() {
      const t = agora();
      if (menosMovimento.matches) {
        entrada = { op: tween(0, 1, { duracao: 0.25, curva: C.suave, inicio: t }), extra: tween(0, 0, { duracao: 0 }) };
      } else {
        entrada = {
          op: tween(0, 1, { duracao: 0.25, curva: C.suave, inicio: t }),
          extra: tween(2.5, 0, { duracao: T.entrada, curva: C.fila, inicio: t }),
        };
      }
      pedir();
    },
    esconder() { entrada = { op: tween(0, 0, { duracao: 0.01 }), extra: tween(2.5, 2.5, { duracao: 0.01 }) }; desenhar(agora()); },
    redesenhar() { medir(); pedir(); },
    // imagens de todas as vagas para decodificar antes da entrada
    imagensIniciais() {
      const c = Math.round(P);
      const set = new Set();
      for (let k = -VAGAS_N; k <= VAGAS_N; k++) set.add(looks[mod(c + k, total)].recorte);
      return [...set];
    },
  };

  addEventListener('resize', () => api.redesenhar());
  celular.addEventListener('change', () => api.redesenhar());
  return api;
}
