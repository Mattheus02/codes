// Palco: título e frase, a fila de 9 vagas, o cabeçalho e a legenda do foco, e os pinos do modelo do centro.
// Quem posiciona as figuras e escolhe o look de cada uma é o laço da fila (src/motion/fila.js); aqui fica o HTML,
// os cliques e a ligação com o estado.
import { marca } from '../data/marca.js';
import { looks, reais } from '../data/looks.js';
import { $, $$, esc, pad, toque, celular, menosMovimento, X } from '../dom.js';
import { assinar, ler, mudar, total, andar, abrirFoco, fecharFoco, ativarPino } from '../estado.js';
import { VAGAS_N } from '../motion/anel.js';
import { criarFila } from '../motion/fila.js';
import { ligarArrasto } from '../motion/arrasto.js';
import { ligarRoda } from '../motion/roda.js';

// um recorte por figura, já com a sombra de chão; o desfoque é filter, posto pelo laço da fila
const figuraHTML = () => `
  <figure class="fig" aria-hidden="true">
    <div class="fig-caixa">
      <img class="fig-img" alt="" decoding="async" draggable="false" />
    </div>
    <span class="fig-alvo"></span>
  </figure>`;

// a camada do centro: pinos e o botão de abrir; fica sempre na vaga 0, acima das figuras
const sobreHTML = () => `
  <div class="fig fig-sobre" data-sobre>
    <div class="fig-caixa"><div class="pinos" data-pinos></div></div>
    <button class="fig-alvo" type="button" data-abrir></button>
  </div>`;

// pino: disco numerado na peça. Com mouse (e no foco de teclado), o pino ativo abre um cartão ao lado com a foto, o
// nome e o preço da peça, para fora do corpo (data-fora) e para cima quando o pino está embaixo (data-v); no toque,
// a etiqueta com o nome e a folha do painel, como antes.
const pinoHTML = p => `
  <button class="pino" type="button" data-pino="${p.n}" data-lado="${p.pino.x > 50 ? 'esq' : 'dir'}"
    data-fora="${p.pino.x > 50 ? 'dir' : 'esq'}" data-v="${p.pino.y > 70 ? 'cima' : 'meio'}"
    style="--px:${p.pino.x}%;--py:${p.pino.y}%;--i:${p.n - 1}"
    aria-label="Peça ${p.n}: ${esc(p.nome)}, ${reais(p.preco)}">
    <span class="pino-halo" aria-hidden="true"></span>
    <span class="pino-disco" aria-hidden="true">${p.n}</span>
    <span class="pino-etiqueta" aria-hidden="true">${esc(p.nome)}</span>
    <span class="pino-cartao" aria-hidden="true">
      <span class="pino-foto pino-foto--${p.fundo}"><img src="${p.foto}" alt="" decoding="async" loading="lazy" draggable="false" /></span>
      <span class="pino-nome">${esc(p.nome)}</span>
      <span class="pino-preco">${reais(p.preco)}</span>
    </span>
  </button>`;

// Silhueta pequena (64 × 96, só o alfa) do recorte de cada look: diz se um clique no foco caiu no modelo ou no vazio
// do palco. A sombra de chão (alfa baixo) não conta como modelo; a borda da roupa conta, com uma célula de folga.
const silhuetas = new Map();
function silhueta(l) {
  let s = silhuetas.get(l.id);
  if (s) return s;
  s = { w: 64, h: 96, a: null };
  silhuetas.set(l.id, s);
  const img = new Image();
  img.decoding = 'async';
  img.src = l.recorte;
  img.decode().then(() => {
    const c = document.createElement('canvas');
    c.width = s.w;
    c.height = s.h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, s.w, s.h);
    const d = ctx.getImageData(0, 0, s.w, s.h).data;
    s.a = new Uint8Array(s.w * s.h);
    for (let i = 0; i < s.a.length; i++) s.a[i] = d[i * 4 + 3];
  }).catch(() => {});
  return s;
}

export function montarPalco(raiz) {
  const textos = $('[data-textos]', raiz);
  const cabeca = $('[data-foco-cabeca]', raiz);
  const filaEl = $('[data-fila]', raiz);
  const legenda = $('[data-foco-legenda]', raiz);

  textos.innerHTML = `
    <h1 class="titulo">${esc(marca.titulo)}</h1>
    <p class="apoio" data-apoio></p>`;
  const apoio = $('[data-apoio]', textos);
  const frase = () => (apoio.textContent = toque.matches ? marca.apoio.toque : marca.apoio.mouse);
  frase();
  toque.addEventListener('change', frase);

  cabeca.innerHTML = `
    <p class="foco-sobre" data-foco-sobre></p>
    <h2 class="foco-nome" data-foco-nome></h2>
    <button class="foco-fechar" type="button" data-fechar aria-label="${esc(marca.foco.fechar)}">${X}</button>`;
  legenda.textContent = marca.foco.legenda;

  filaEl.innerHTML = Array.from({ length: VAGAS_N * 2 + 1 }, figuraHTML).join('') + sobreHTML();
  const figuras = $$('.fig:not([data-sobre])', filaEl);
  const sobre = $('[data-sobre]', filaEl);
  const pinos = $('[data-pinos]', sobre);
  const alvo = $('[data-abrir]', sobre);

  const fila = criarFila({ palco: raiz, figuras, sobre, looks, celular, menosMovimento });

  function preencher(centro) {
    const l = looks[centro];
    pinos.innerHTML = l.pecas.map(pinoHTML).join('');
    for (const p of $$('[data-pino]', pinos)) p.tabIndex = emFoco ? 0 : -1;
    alvo.setAttribute('aria-label', `Abrir o look ${l.nome}: ${l.alt}`);
    $('[data-foco-sobre]', cabeca).textContent = marca.foco.sobretitulo(pad(centro + 1), pad(total));
    $('[data-foco-nome]', cabeca).textContent = l.nome;
  }

  // arrasto no palco, fora dos botões e do foco
  ligarArrasto({
    alvo: raiz,
    fila,
    ignorar: e => ler().foco || !!e.target.closest('button:not([data-abrir]), a, .trilho, .foco-cabeca'),
    aoComecar: () => mudar({ autoplay: false }),
    aoSoltar: (passo, vel) => {
      fila.soltar({ vel });
      if (passo) andar(passo);
    },
  });

  // trackpad: deslizar com dois dedos para o lado também anda a fila, com a mesma física do arrasto; com o foco
  // aberto, fecha e anda um look (como as setas do teclado)
  ligarRoda({
    alvo: raiz,
    fila,
    emFoco: () => ler().foco,
    aoComecar: () => mudar({ autoplay: false }),
    aoSoltar: (passo, vel) => {
      fila.soltar({ vel });
      if (passo) andar(passo);
    },
    aoFocoAndar: d => {
      fecharFoco();
      andar(d);
    },
  });

  // cliques: centro abre o foco, vizinho anda a fila até ele
  let abriuEm = -1; // o clique que abriu o foco não pode fechá-lo logo em seguida (ele sobe até o palco)
  filaEl.addEventListener('click', e => {
    const pino = e.target.closest('[data-pino]');
    if (pino) {
      ativarPino(Number(pino.dataset.pino));
      if (celular.matches) mudar({ folha: true }); // no celular, o toque no pino sobe a folha
      return;
    }
    if (ler().foco) return;
    if (e.target.closest('[data-abrir]')) { abriuEm = e.timeStamp; abrirFoco(); return; }
    const f = e.target.closest('.fig.is-alcance');
    if (!f) return;
    const k = fila.vagaDe(f);
    if (k === 0) { abriuEm = e.timeStamp; abrirFoco(); }
    else if (k) andar(k);
  });
  // Pino ativo só enquanto o mouse está nele (ou o foco de teclado): ao sair, apaga (antes ficava preto). No toque,
  // o pino tocado fica ativo até outro toque, porque não há "sair".
  filaEl.addEventListener('pointerover', e => {
    const pino = e.target.closest('[data-pino]');
    if (pino && e.pointerType === 'mouse') ativarPino(Number(pino.dataset.pino));
  });
  filaEl.addEventListener('pointerout', e => {
    const pino = e.target.closest('[data-pino]');
    if (!pino || e.pointerType !== 'mouse' || pino.contains(e.relatedTarget)) return;
    if (ler().pino === Number(pino.dataset.pino) && !pino.matches(':focus-visible')) ativarPino(null);
  });
  filaEl.addEventListener('focusin', e => {
    const pino = e.target.closest('[data-pino]');
    if (pino) ativarPino(Number(pino.dataset.pino));
  });
  filaEl.addEventListener('focusout', e => {
    const pino = e.target.closest('[data-pino]');
    if (!pino || e.relatedTarget?.closest?.('[data-pino]') || toque.matches) return;
    if (ler().pino === Number(pino.dataset.pino) && !pino.matches(':hover')) ativarPino(null);
  });

  // No foco, clicar (ou tocar) fora do modelo volta para o carrossel, como o X. Fora = qualquer ponto do palco que
  // não seja a silhueta do modelo, um pino ou o X. Com a folha do celular aberta, o primeiro toque fora fecha a folha.
  const caixaSobre = $('.fig-caixa', sobre);
  const noModelo = (x, y) => {
    const r = caixaSobre.getBoundingClientRect();
    const u = (x - r.left) / r.width;
    const v = (y - r.top) / r.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    const s = silhueta(looks[ler().centro]);
    if (!s.a) return Math.abs(u - 0.5) < 0.2 && v > 0.07 && v < 0.95; // silhueta ainda chegando: a caixa do corpo
    const cx = Math.floor(u * s.w), cy = Math.floor(v * s.h);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && yy >= 0 && xx < s.w && yy < s.h && s.a[yy * s.w + xx] > 110) return true;
      }
    }
    return false;
  };
  const fora = e => emFoco && !e.target.closest('[data-pino], [data-fechar], .foco-cabeca') && !noModelo(e.clientX, e.clientY);
  raiz.addEventListener('click', e => {
    if (e.timeStamp === abriuEm || !fora(e)) return;
    if (ler().folha) mudar({ folha: false });
    else fecharFoco();
  });
  // com mouse, o cursor diz que o clique ali fecha (lupa de afastar)
  let pedidoCursor = 0;
  raiz.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || pedidoCursor) return;
    pedidoCursor = requestAnimationFrame(() => {
      pedidoCursor = 0;
      raiz.classList.toggle('is-fora', fora(e));
    });
  });
  // o botão redondo do canto é o X: fecha o foco e devolve a fila ao estado em que estava (Esc faz o mesmo, em main.js)
  const fechar = $('[data-fechar]', cabeca);
  fechar.addEventListener('click', () => fecharFoco());

  // O foco visto na tela (classe, pinos, cabeçalho e o modelo crescido) segue o estado, mas só abre com a fila
  // parada. Trocar de look com o foco aberto fecha, anda e reabre no look novo (links Moletom, Jeans e Tênis), e o
  // cabeçalho e os pinos só passam para o look novo na hora de abrir: nada dele aparece por cima dos que passam.
  let emFoco = false;
  let esperando = false;
  function desenharFoco(aberto) {
    const ativo = document.activeElement;
    const dentro = cabeca.contains(ativo) || pinos.contains(ativo);
    raiz.classList.toggle('is-foco', aberto);
    alvo.tabIndex = aberto ? -1 : 0;
    for (const p of $$('[data-pino]', pinos)) p.tabIndex = aberto ? 0 : -1;
    // o foco de teclado acompanha (depois da classe, que deixa o X visível): abrir leva ao X, e o Tab segue para
    // os pinos; fechar devolve ao modelo do centro, se o foco de teclado estava dentro do detalhe
    if (aberto && (ativo === alvo || ativo === document.body || !ativo)) fechar.focus({ preventScroll: true });
    if (!aberto && dentro) alvo.focus({ preventScroll: true });
  }
  function marcarPinos(s) {
    for (const p of $$('[data-pino]', pinos)) {
      const ativo = Number(p.dataset.pino) === s.pino;
      p.classList.toggle('is-ativo', ativo);
      p.setAttribute('aria-pressed', ativo);
    }
  }
  function abrirVisual() {
    if (emFoco) return;
    emFoco = true;
    silhueta(looks[ler().centro]); // a silhueta do look aberto fica pronta antes do primeiro clique
    preencher(ler().centro);
    marcarPinos(ler());
    desenharFoco(true);
    fila.abrirFoco();
  }
  function fecharVisual() {
    if (!emFoco) return;
    emFoco = false;
    raiz.classList.remove('is-fora');
    desenharFoco(false);
    fila.fecharFoco();
  }
  // abre quando a fila assentar, se o estado ainda pedir o foco; fecha na hora
  function sincronizar() {
    if (!ler().foco) { fecharVisual(); return; }
    if (emFoco || esperando) return;
    esperando = true;
    fila.aoParar(() => {
      esperando = false;
      if (ler().foco) abrirVisual();
    });
  }

  assinar((s, mudou) => {
    if (!mudou) {
      preencher(s.centro);
      desenharFoco(false);
      marcarPinos(s);
      return;
    }
    let fechouAgora = false;
    if (mudou.has('centro') && s.passo) {
      fechouAgora = emFoco;
      fecharVisual(); // a fila só sai do lugar quando o foco quase fechou (fila.js)
      fila.irPara(s.passo);
    }
    // com o foco fechado, cabeçalho e pinos já acompanham o look do centro (estão invisíveis); se ele acabou de
    // fechar, o look antigo fica no cabeçalho até o fade de saída (0,19 s) terminar
    if (mudou.has('centro') && !emFoco) {
      if (fechouAgora) setTimeout(() => { if (!emFoco) preencher(ler().centro); }, 220);
      else preencher(s.centro);
    }
    if (mudou.has('foco') || mudou.has('centro')) sincronizar();
    if (mudou.has('pino') || mudou.has('centro') || mudou.has('foco')) marcarPinos(s);
  });

  return fila;
}
