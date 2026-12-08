// Rodapé: bloco preto com a newsletter, três colunas de links, a linha legal e a estrela do logo, gigante, de borda
// a borda da tela e cortada pela base da página, com as duas pontas de lado saindo pelas bordas.
// Entrada: título com as letras fora de ordem, colunas em fade e a estrela se abrindo do centro para as bordas.
import { marca } from '../data/marca.js';
import { $, esc, SETA_DIR, SETA_CIMA, CHECK } from '../dom.js';
import { embaralhar } from '../motion/letras.js';
import { rolarPara } from '../motion/lenis.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function montarRodape(raiz) {
  const t = marca.loja.rodape;
  raiz.innerHTML = `
    <div class="rod-miolo">
      <div class="rod-topo" data-revela="0.3">
        <div class="rod-news">
          <h2 class="rod-titulo" id="rodape-titulo">${esc(t.titulo)}</h2>
          <p class="rod-frase">${esc(t.frase)}</p>
          <form class="rod-form" data-news novalidate>
            <label class="visualmente-oculto" for="rod-email">${esc(t.campo)}</label>
            <input class="rod-campo" id="rod-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="${esc(t.campo)}" aria-describedby="rod-aviso" required />
            <button class="rod-botao" type="submit"><span class="rod-botao-rotulo">${esc(t.botao)}</span><span class="rod-botao-icone">${SETA_DIR}${CHECK}</span></button>
          </form>
          <p class="rod-aviso" id="rod-aviso" data-aviso aria-live="polite"></p>
        </div>
        <nav class="rod-colunas" aria-label="Rodapé">
          ${t.colunas.map((c, i) => `
            <div class="rod-coluna" style="--i:${i}">
              <p class="rod-coluna-titulo">${esc(c.titulo)}</p>
              <ul>${c.links.map(l => `<li><a href="#" data-sem-destino>${esc(l)}</a></li>`).join('')}</ul>
            </div>`).join('')}
        </nav>
      </div>
      <div class="rod-legal">
        <p>${esc(t.legal)}</p>
        <p>${esc(t.assinatura)}</p>
        <a class="rod-topo-link" href="#" data-topo>${esc(t.topo)} ${SETA_CIMA}</a>
      </div>
    </div>
    <div class="rod-logo" data-revela="0.05" aria-hidden="true">
      <svg viewBox="${marca.rodape.viewBox}" preserveAspectRatio="none"><path d="${marca.rodape.d}" fill="currentColor"/></svg>
    </div>`;
  raiz.setAttribute('aria-labelledby', 'rodape-titulo');
  embaralhar($('.rod-titulo', raiz), { janela: 0.6 });

  const form = $('[data-news]', raiz);
  const aviso = $('[data-aviso]', raiz);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const campo = form.elements.email;
    const ok = EMAIL.test(campo.value.trim());
    form.classList.toggle('is-erro', !ok);
    campo.setAttribute('aria-invalid', String(!ok));
    aviso.textContent = ok ? t.feito : t.erro;
    if (ok) { form.classList.add('is-feito'); campo.value = ''; campo.blur(); }
    else campo.focus();
  });
  form.addEventListener('input', () => {
    form.classList.remove('is-erro', 'is-feito');
    form.elements.email.removeAttribute('aria-invalid');
    aviso.textContent = '';
  });

  // links sem página de destino neste conceito: não pulam a página para o topo
  raiz.addEventListener('click', e => {
    if (e.target.closest('[data-sem-destino]')) e.preventDefault();
    if (e.target.closest('[data-topo]')) {
      e.preventDefault();
      rolarPara(0);
    }
  });
}
