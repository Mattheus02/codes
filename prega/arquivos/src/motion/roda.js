// Trackpad: deslizar com dois dedos para o lado troca o look, um por gesto, qualquer que seja a velocidade.
// O trackpad chega como evento de roda (wheel) com deltaX; a roda comum do mouse (só deltaY) continua rolando a
// página pelo Lenis, e o gesto vertical do trackpad também.
//
// - Eixo: o gesto é decidido nos primeiros px (TRAVA_PX). De lado, o gesto é da fila até acabar: cada evento para
//   ali (o Lenis não rola a página por causa do tremor vertical) e não vira o "voltar" do navegador. Para cima ou
//   para baixo, o gesto inteiro passa direto.
// - A fila acompanha os dedos só um pouco, com resistência (até PUXA de um passo), para o gesto ter resposta na
//   mão. Passando LIMIAR de um passo, troca um look (a fila parte com a velocidade dos dedos e assenta) e o resto
//   do mesmo gesto, dedos e inércia do sistema, é engolido.
// - O gesto seguinte começa assim que aparece, sem esperar a inércia do anterior acabar (ela dura mais de 1 s, e
//   duas passadas seguidas ficavam travadas): numa pausa curta (PAUSA_MS sem evento), quando o gesto muda de
//   sentido (a inércia nunca muda), ou quando o delta volta a crescer depois de ter caído. A inércia só cai; só
//   dedo novo faz crescer de novo. Enquanto o delta ainda sobe (os dedos do mesmo gesto acelerando depois da troca),
//   nada disso vale: a primeira versão contava esse aumento como gesto novo e pulava dois.
// - Parou antes do limiar (FIM_MS sem evento): a fila volta para o look em que estava.
// - Com o foco aberto, o mesmo limiar fecha o foco e anda um look, como as setas do teclado.
const TRAVA_PX = 8; // px até decidir o eixo do gesto
const LIMIAR = 0.15; // fração de um passo de vaga (29,3 % do palco) que já troca o look
const PUXA = 0.3; // até onde a fila acompanha os dedos antes de trocar, em fração de um passo (com resistência)
const FIM_MS = 120; // sem evento por esse tempo, antes de trocar: o gesto acabou e a fila volta
const PAUSA_MS = 70; // depois de trocar, uma pausa assim (sem evento) já encerra o gesto
const CAIU = 0.7; // o delta caiu abaixo desta fração do pico: os dedos soltaram (ou desaceleram), é inércia
const VOLTOU = 2; // ... e voltou a crescer mais que isso sobre o mínimo da queda (e 4 px): dedo novo

export function ligarRoda({ alvo, fila, aoComecar, aoSoltar, emFoco, aoFocoAndar }) {
  let g = null; // gesto em curso
  let relogio = 0;

  const escala = e => (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  // a fila segue os dedos 1:1 no começo e endurece perto de PUXA, sem nunca chegar ao vizinho
  const puxar = raw => Math.sign(raw) * PUXA * Math.tanh(Math.abs(raw) / PUXA);

  // velocidade dos dedos (looks/s, no sentido em que a fila anda) nos últimos 40 ms
  function velocidade(s) {
    const fim = s.amostras[s.amostras.length - 1];
    const ini = s.amostras.find(a => fim.t - a.t <= 40) || s.amostras[0];
    const dt = (fim.t - ini.t) / 1000;
    return dt > 0.012 ? (fim.d - ini.d) / s.passo / dt : 0;
  }

  // parou antes do limiar: volta
  function desistir() {
    clearTimeout(relogio);
    const s = g;
    g = null;
    if (s?.eixo === 'x' && !s.foco && !s.trocou) aoSoltar(0, 0);
  }

  function trocar(s, sinal) {
    clearTimeout(relogio);
    s.trocou = true;
    s.sinal = sinal; // a volta (gesto novo) é o sentido contrário a esta troca
    // daqui em diante acompanha o tamanho do delta (média dos dois últimos): sobe com os dedos, cai na inércia
    s.pico = s.ultimoAbs || 0;
    s.caindo = false;
    s.minimo = Infinity;
    if (s.foco) { aoFocoAndar(sinal); return; }
    // a fila mostrava ~80 % do que os dedos andaram (a resistência): a velocidade vai na mesma medida
    aoSoltar(sinal, velocidade(s) * 0.8);
  }

  alvo.addEventListener('wheel', e => {
    if (e.ctrlKey) return; // pinça de zoom
    const k = escala(e);
    const dx = e.deltaX * k;
    const dy = e.deltaY * k;
    const t = e.timeStamp;

    if (g) {
      const pausa = t - g.ultimo > (g.trocou ? PAUSA_MS : FIM_MS);
      // a inércia do sistema nunca muda de sentido: de lado e no sentido contrário, é outro gesto
      const volta = g.trocou && Math.abs(dx) >= 4 && Math.abs(dx) > Math.abs(dy) && Math.sign(dx) !== g.sinal;
      // depois de cair (inércia), o delta voltou a crescer: dedo novo, outro gesto
      let novo = false;
      if (g.trocou && !pausa && !volta) {
        const v = (Math.abs(dx) + (g.ultimoAbs ?? Math.abs(dx))) / 2;
        if (!g.caindo) {
          g.pico = Math.max(g.pico, v);
          if (v < g.pico * CAIU) { g.caindo = true; g.minimo = v; }
        } else {
          g.minimo = Math.min(g.minimo, v);
          novo = v > Math.max(g.minimo * VOLTOU, g.minimo + 4);
        }
      }
      g.ultimoAbs = Math.abs(dx);
      if (pausa || volta || novo) {
        if (g.trocou) { clearTimeout(relogio); g = null; } else desistir();
      }
    }
    if (!g) g = { eixo: null, sx: 0, sy: 0, ultimo: t, ultimoAbs: Math.abs(dx) };
    g.ultimo = t;

    if (!g.eixo) {
      g.sx += dx;
      g.sy += dy;
      // enquanto decide, o que tem algum movimento de lado espera (não vai para o Lenis nem para o "voltar" do
      // navegador): o tremor vertical do começo de um gesto de lado rolava a página uns px. A roda do mouse (só
      // deltaY) passa direto; no gesto vertical do trackpad, só os primeiros px ficam retidos.
      if (Math.abs(dx) >= 0.5 || Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); e.stopPropagation(); }
      if (Math.max(Math.abs(g.sx), Math.abs(g.sy)) < TRAVA_PX) return;
      if (Math.abs(g.sy) >= Math.abs(g.sx)) { g.eixo = 'y'; return; }
      g.eixo = 'x';
      g.sinal = Math.sign(g.sx);
      g.passo = fila.passoPx();
      g.d = g.sx; // o que andou enquanto decidia entra já
      g.amostras = [{ t, d: g.d }];
      g.foco = emFoco();
      if (!g.foco) {
        g.P0 = fila.segurar();
        aoComecar();
      }
    } else {
      if (g.eixo === 'y') return; // gesto vertical: a página rola
      e.preventDefault();
      e.stopPropagation();
      if (g.trocou) return; // já trocou: o resto do gesto é engolido
      g.d += dx;
      g.amostras.push({ t, d: g.d });
      if (g.amostras.length > 8) g.amostras.shift();
    }

    const raw = g.d / g.passo;
    if (Math.abs(raw) >= LIMIAR) { trocar(g, Math.sign(raw)); return; }
    if (!g.foco) fila.mover(g.P0 + puxar(raw));
    clearTimeout(relogio);
    relogio = setTimeout(desistir, FIM_MS);
  }, { passive: false });
}
