// Troca do painel a cada troca de look. O painel nunca fica vazio: as peças do look que sai sobem e desfocam enquanto
// as do look que chega entram de baixo, saindo do desfoque, linha por linha. Fios, título, a frase do fecho e o botão
// não mudam de um look para outro e ficam parados; só os preços do fecho trocam, com o mesmo movimento.
//   peças que saem    +0,00 / +0,03 / +0,06   0,16 s   opacidade 1 → 0, y 0 → −8, desfoque 0 → 3 px
//   peças que chegam  +0,10 / +0,16 / +0,22   0,55 s   opacidade 0 → 1, y +10 → 0, desfoque 4 → 0 px (assenta)
//   preços            saem em +0,00 (0,16 s); entram em +0,14 (0,5 s)
// A saída começa rápida e acaba antes de a peça nova aparecer de verdade: com saída lenta, as duas ficavam um
// instante uma em cima da outra (texto dobrado).
// A saída é uma cópia do conteúdo antigo (fotografar(), antes de o painel ser redesenhado), por cima do novo, sem
// eventos nem leitor de tela; o painel de verdade já é o do look novo desde o primeiro quadro. Antes, tudo sumia seco
// e o painel ficava vazio por 0,3 s a cada troca, com o botão voltando de cinza: lia como recarregamento.
const SUAVE = 'cubic-bezier(0.5, 1, 0.89, 1)';
const SAIDA = 'cubic-bezier(0.16, 1, 0.3, 1)';

// cópia muda de um pedaço do painel: sem data-*, sem foco, sem eventos, fora da árvore de acessibilidade
function copiaMuda(el) {
  const c = el.cloneNode(true);
  for (const n of [c, ...c.querySelectorAll('*')]) {
    for (const a of [...n.attributes]) if (a.name.startsWith('data-') || a.name === 'id') n.removeAttribute(a.name);
  }
  c.setAttribute('aria-hidden', 'true');
  c.inert = true;
  c.style.pointerEvents = 'none';
  return c;
}

// guarda as peças e os preços que estão na tela, antes de o painel ser redesenhado para o look novo
export function fotografar(raiz) {
  const linhas = raiz.querySelector('[data-linhas]');
  const precos = raiz.querySelector('.fecho-precos');
  if (!linhas || !linhas.children.length) return null;
  return { linhas: copiaMuda(linhas), precos: precos ? copiaMuda(precos) : null };
}

// As animações que este módulo pôs no painel, para a próxima troca cancelar só elas. Perguntar ao navegador
// (getAnimations() em cada elemento) forçava um recálculo de estilo do painel inteiro no meio do clique, e ler a
// posição das linhas (offsetTop) forçava o layout: eram dois terços do custo do clique no celular.
const ativas = new Set();
const guardar = a => { ativas.add(a); a.finished.then(() => ativas.delete(a), () => ativas.delete(a)); return a; };

// remove as cópias de saída que ainda estejam na tela (troca seguida, sacola) e para o que ainda anima
function limparSaidas(raiz) {
  for (const a of ativas) a.cancel();
  ativas.clear();
  raiz.querySelectorAll('.is-saindo').forEach(el => el.remove());
}

// Abrir a sacola: a lista trocava seca. Entrada curta, sem desfoque: cada item sobe 8 px em fade, 45 ms entre eles
// (no máximo 5 de atraso), e o total em fade. Tirar ou somar um item com a sacola aberta não reanima.
export function entradaSacola(raiz, { menosMovimento = false } = {}) {
  limparSaidas(raiz);
  const linhas = raiz.querySelector('[data-linhas]');
  const fecho = raiz.querySelector('[data-fecho]');
  const itens = [...linhas.querySelectorAll('.linha')];
  if (menosMovimento) {
    for (const el of [linhas, fecho]) guardar(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out', fill: 'backwards' }));
    return;
  }
  itens.forEach((li, i) => guardar(li.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { delay: 40 + Math.min(i, 5) * 45, duration: 420, easing: SAIDA, fill: 'backwards' },
  )));
  for (const filho of fecho.children) guardar(filho.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 140, duration: 320, easing: SUAVE, fill: 'backwards' }));
}

// antes: o que fotografar() guardou antes do redesenho (sem ele, na volta da sacola, só a entrada)
export function cascata(raiz, { menosMovimento = false, antes = null } = {}) {
  limparSaidas(raiz);
  const corpo = raiz.querySelector('.painel-corpo');
  const linhas = raiz.querySelector('[data-linhas]');
  const fecho = raiz.querySelector('[data-fecho]');
  const precos = fecho.querySelector('.fecho-precos');
  const itens = [...linhas.querySelectorAll('.linha')];

  if (menosMovimento) {
    for (const el of [linhas, precos]) if (el) guardar(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out', fill: 'backwards' }));
    return;
  }

  // entrada segura o começo até o próprio início (backwards) e devolve o estilo normal no fim; a saída fica no fim
  // (both) até a cópia sair do DOM
  const anim = (el, quadros, inicio, duracao, easing) =>
    guardar(el.animate(quadros, { delay: inicio * 1000, duration: duracao * 1000, easing, fill: quadros === sai ? 'both' : 'backwards' }));
  const entra = [
    { opacity: 0, filter: 'blur(4px)', transform: 'translateY(10px)' },
    { opacity: 1, filter: 'blur(0px)', transform: 'none' },
  ];
  const sai = [
    { opacity: 1, filter: 'blur(0px)', transform: 'none' },
    { opacity: 0, filter: 'blur(3px)', transform: 'translateY(-8px)' },
  ];

  // saída: a cópia das peças antigas, por cima das novas, no mesmo lugar (as linhas têm altura fixa; o lugar é do CSS,
  // .linhas.is-saindo e .fecho-precos.is-saindo em painel.css, sem medir nada)
  if (antes?.linhas) {
    const velhas = antes.linhas;
    velhas.classList.add('is-saindo');
    corpo.append(velhas);
    let ultima;
    [...velhas.children].forEach((li, i) => {
      for (const filho of li.children) ultima = anim(filho, sai, 0.03 * i, 0.16, SUAVE);
    });
    if (ultima) ultima.finished.then(() => velhas.remove(), () => velhas.remove());
    else velhas.remove();
  }
  if (antes?.precos && precos) {
    const velhos = antes.precos;
    velhos.classList.add('is-saindo');
    fecho.append(velhos);
    anim(velhos, sai, 0, 0.16, SUAVE).finished.then(() => velhos.remove(), () => velhos.remove());
  }

  // entrada: conteúdo de cada linha (foto, texto, +); a linha e o fio dela ficam
  itens.forEach((li, i) => {
    for (const filho of li.children) anim(filho, entra, 0.1 + 0.06 * i, 0.55, SAIDA);
  });
  if (precos) anim(precos, entra, 0.14, 0.5, SAIDA);
}
