// Trabalho pesado de GPU espera a página parada: criar um contexto WebGL (~50 ms segurando a página), compilar
// sombreador, subir textura grande, descartar a intro. Cada um desses, no meio de uma troca de look ou de uma
// rolagem, é um tranco que se vê. Aqui eles entram numa fila e rodam um por vez, quando:
//   - nenhuma animação registrada está andando (a fila do provador, a física da arara, a intro);
//   - a página não rolou nos últimos 220 ms;
//   - o navegador tem folga (requestIdleCallback);
// e com um quadro inteiro entre uma tarefa e a próxima. O prazo é a rede de segurança: passado ele, a tarefa roda
// mesmo com a página andando (quem rola sem parar até a arara ainda vê as peças em 3D).
//
//   marcar(nome, andando)          a animação avisa quando começa e quando para
//   quandoLivre(fn, { prazo })     → promessa com o retorno de fn
const andando = new Set();
const fila = [];
let ultimaRolagem = 0;
let agendado = false;
let espera = 0;

addEventListener('scroll', () => { ultimaRolagem = performance.now(); }, { passive: true });

const ocioso = cb => (typeof requestIdleCallback === 'function'
  ? requestIdleCallback(cb, { timeout: 400 })
  : setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 8 }), 60));

function agendar() {
  if (agendado || !fila.length) return;
  agendado = true;
  ocioso(rodar);
}

function rodar() {
  agendado = false;
  const tarefa = fila[0];
  if (!tarefa) return;
  const agora = performance.now();
  const livre = andando.size === 0 && agora - ultimaRolagem > 220;
  if (!livre && agora - tarefa.desde < tarefa.prazo) {
    clearTimeout(espera);
    espera = setTimeout(agendar, 120);
    return;
  }
  fila.shift();
  let r;
  try { r = tarefa.fn(); } catch (e) { tarefa.erro(e); r = undefined; }
  Promise.resolve(r).then(tarefa.ok, tarefa.erro);
  // um quadro inteiro antes da próxima: o navegador desenha no meio
  requestAnimationFrame(() => requestAnimationFrame(agendar));
}

export function marcar(nome, sim) {
  if (sim) andando.add(nome);
  else if (andando.delete(nome)) agendar();
}

// a promessa traz apressar(ms): a tarefa passa a rodar no máximo daqui a ms, mesmo com a página andando (a pessoa
// chegou perto da seção antes da folga)
export function quandoLivre(fn, { prazo = 6000 } = {}) {
  let tarefa;
  const promessa = new Promise((ok, erro) => {
    tarefa = { fn, ok, erro, prazo, desde: performance.now() };
    fila.push(tarefa);
    agendar();
  });
  promessa.apressar = ms => {
    if (!fila.includes(tarefa)) return;
    tarefa.prazo = Math.min(tarefa.prazo, performance.now() - tarefa.desde + ms);
    agendar();
  };
  return promessa;
}
