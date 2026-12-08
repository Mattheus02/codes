# Guia do projeto — Prega

(Salve como `CLAUDE.md` na raiz do projeto se você usa o Claude Code, ou como `AGENTS.md` se usa o Codex, o Cursor ou outro agente. O conteúdo é o mesmo.)

Landing page da Prega, uma loja fictícia de streetwear ("A rua é sua"). Vite sem framework, Three.js (intro e arara), Lenis (rolagem suave só na roda e no trackpad), fontes Anton e Inter pelo Fontsource. **Um provador em uma tela só, e abaixo dele uma loja que rola com calma.** O código já vem pronto em `arquivos/src/` e as imagens e modelos em `arquivos/public/`: o trabalho é montar, conferir e, depois, personalizar. A régua é site de premiação: se algo parece "ok", ainda não está pronto.

## Arquitetura
- **Estado num objeto só** (`src/estado.js`): look do centro, foco, pino ativo, painel/sacola, folha do celular, autoplay, categoria. Cada seção assina e redesenha o que mudou. Mudar estado é sempre por `mudar()`, `andar()`, `irPara()`, `abrirFoco()`, `fecharFoco()`, `adicionarPeca()`.
- **Dados separados do código** (`src/data/`): textos em `marca.js`, looks e peças em `looks.js`, organização da loja em `loja.js`, fotos de rua em `rua.js`, as duas fotos de "Em movimento" em `movimento.js`, arara em `arara.js` + `arara-3d.json` + `arara-fotos.json`.
- **Uma seção por arquivo** em `src/secoes/` (nav, palco, trilho, painel, manifesto, arara, movimento, categorias, vitrine, rua, rodape), com o CSS de mesmo nome em `src/styles/`; tokens em `src/styles/tokens.css`.
- **O CSS é uma folha só**, `src/styles/site.css` (fontes, tokens e seções por `@import`, na ordem da cascata), ligada por `<link>` no `<head>` do `index.html`, depois do estilo crítico da cobertura (inline). Nunca importe CSS pelo JS: no dev do Vite ele chega depois dos módulos e a página pinta crua por um instante a cada recarregamento.
- **Motion em módulos próprios** (`src/motion/`):

  | módulo | o que faz |
  |---|---|
  | `fila.js`, `anel.js`, `curvas.js` | a fila em um laço só: 9 vagas para 8 looks, posição contínua, câmera (perspectiva, desfoque, foco), curvas e tempos |
  | `arrasto.js`, `roda.js`, `autoplay.js`, `cascata.js`, `cursor.js` | arrasto com inércia, trackpad (dois dedos de lado, um look por gesto), autoplay de 5 s, troca do painel (sai uma, entra a outra), cursor próprio |
  | `intro.js`, `intro-3d.js` | a cobertura e a estrela do logo em 3D (o Three chega por `import()`) |
  | `arara.js`, `arara-3d.js` | a física do cabide e o desenho 3D das peças |
  | `lente.js` | a lente de vidro entre as duas fotos de "Em movimento" (sombreador em Three.js; chega por `import()`) |
  | `lenis.js`, `rolagem.js`, `revela.js`, `letras.js`, `tema-nav.js` | rolagem suave, manifesto preso à rolagem, entradas da loja, letras, cor da nav |
  | `ocioso.js` | a fila do trabalho pesado (WebGL, texturas, descarte): uma tarefa por vez, só com a página parada (ver "Desempenho") |
- **`src/main.js`** liga tudo nesta ordem: Lenis parado, nav, palco, trilho, painel, autoplay, cursor, seções da loja, teclado, decodificação das imagens da fila, intro; quando a intro abre, o Lenis liga e as entradas começam.
- **`?intro=0`** pula a intro e **`?arara=2d`** força a arara nas fotos e **`?lente=css`** força a lente de "Em movimento" no círculo de `clip-path` (para conferir as reservas).

## Design system
- Cores (só em `tokens.css`, nunca hex solto no CSS das seções): `#111` texto, títulos e botões; `#707072` secundário; `#E5E5E5` fios e trilho; `#F5F5F5` fundo das fotos de peça; `#FFF` página; `#111` nos blocos pretos (manifesto, faixa, rodapé). Nenhuma cor de destaque: a cor vem da roupa.
- Tipos: Anton 400 em caixa alta (títulos, nome do look, manifesto, categorias), Inter variável no resto (500 em links, nomes, preços, botões). Rótulos nunca abaixo de 11 px.
- Três unidades: `--su` (texto, escala de site a partir de 1280), `--u` (estrutura do provador, 1 px em 1440) e `--h` (cena: modelos; 1 px de uma tela de 900 de altura).
- Botões em pílula (raio 30 px), fios de 1 px, sem sombra de caixa. Todo botão cede ao aperto (`scale` 0,94/0,98) e tem hover; anel de foco de 2 px.

## Regras de motion
- Fila: **uma câmera só** (`perspectiva()` em `fila.js`). A tabela de `anel.js` tem só eixo e escala por vaga; os pés saem do horizonte (`pés = horizonte + (pés do centro − horizonte) × escala`: quem está mais longe pisa mais alto, na proporção exata) e o desfoque, da profundidade de campo (`20 px × |escala do foco − escala|`, numa tela de 900). O horizonte é o que leva o centro aos pés do foco (`--foco-pes`) quando a câmera avança `--foco-escala`. Não mexa em pés ou desfoque de uma vaga à mão: o ±1 pisando baixo demais lia como um homem menor ao lado, não mais atrás.
- Desfoque **contínuo**: `filter: blur()` na `.fig`, que tem `will-change: transform, opacity, filter` (o navegador aplica na composição, sem redesenhar a imagem), em px da figura (`desfoque na tela ÷ escala`, porque o filtro vem antes da escala do transform). Nunca versões pré-desfocadas trocando (dão imagem dupla no meio da troca) e nunca filtro de lente sobre a fila (`feDisplacementMap` reamostra os modelos e quebra a nitidez).
- Troca de look: 0,85 s em `cubic-bezier(.65,0,.35,1)`, acelerando e desacelerando (+0,1 s por look a mais, até 1,1 s); um clique no meio de uma troca continua embalado com a curva de saída `(.33,1,.68,1)`. Abrir o foco é a câmera avançando até o centro: ele cresce 1,205×; os vizinhos, mais longe, crescem menos (`1 / (1/s − 1 + 1/F)`), abrem para os lados, ganham desfoque e somem em 0,36 s.
- Trackpad (`src/motion/roda.js`): deslizar dois dedos para o lado sobre o palco troca **um look por gesto, em qualquer velocidade**. O eixo do gesto se decide nos primeiros 8 px (o que tem movimento de lado espera a decisão); de lado, cada evento para ali (`stopPropagation` + `preventDefault`: o Lenis não rola a página com o tremor vertical e o navegador não faz "voltar"); para cima ou para baixo, passa direto e a página rola. A fila acompanha os dedos só até 0,3 de um passo, com resistência; passando 0,15 de um passo, troca um look e engole o resto do mesmo gesto (dedos e inércia do sistema). O gesto seguinte começa assim que aparece, sem esperar a inércia acabar (ela passa de 1 s): pausa de 70 ms sem evento, mudança de sentido, ou o delta voltando a crescer depois de ter caído (a inércia só cai; só dedo novo faz crescer de novo; enquanto os dedos do mesmo gesto ainda aceleram, isso não vale). Parou antes do limiar: volta. Com o foco aberto, fecha e anda um.
- Foco: com mouse, o pino ativo abre um cartão ao lado com a foto da peça, o nome e o preço (dentro do botão do pino, com uma ponte invisível até ele; para fora do corpo e, no calçado, para cima); sem mouse, a etiqueta com o nome e a folha do painel. O pino só fica aceso enquanto o mouse (ou o Tab) está nele ou na linha da peça no painel; no toque, até o próximo toque. Clicar ou tocar fora do modelo volta ao carrossel (fora = fora da silhueta do recorte, medida numa máscara de 64 × 96 do alfa; a sombra de chão não conta), com a lupa de afastar no cursor; com a folha do celular aberta, o primeiro toque fora fecha a folha.
- Arrasto (mouse e dedo): também um look por vez; a fila segue o ponteiro até 0,85 de um passo e endurece dali (nunca mostra o segundo look chegando).
- Encaixe depois de arrasto ou trackpad (`fila.soltar({ vel })`): a fila parte com a velocidade em que o gesto soltou (curva de Hermite casada com ela) e assenta; do repouso, acelera e desacelera.
- Painel na troca de look: nunca fica vazio. Uma cópia muda das peças antigas sobe e desfoca por cima das novas (0,16 s), que entram de baixo saindo do desfoque, linha por linha (`cascata.js`). Fios, frase do fecho e botão não se mexem; só os preços trocam. O clique não mede nada: o lugar da cópia é do CSS (`.linhas.is-saindo`), e as animações canceladas na troca seguinte são as que o módulo guardou, nunca `getAnimations()` (força recálculo de estilo do painel inteiro).

## Desempenho: trabalho pesado só com a página parada
- Criar um contexto WebGL segura a página ~50 ms; compilar sombreador, subir uma textura de 2048 px e descartar a intro, de 30 a 50 ms cada. No meio de uma troca de look ou de uma rolagem, cada um é um tranco que se vê. Tudo isso passa por `src/motion/ocioso.js`: `quandoLivre(fn, { prazo })` roda uma tarefa por vez quando nenhuma animação registrada anda (`marcar('fila' | 'arara' | 'intro', sim)`), a página não rolou nos últimos 220 ms e o navegador tem folga; um quadro inteiro entre uma tarefa e a próxima; passado o prazo, roda de qualquer jeito (quem rola direto até a seção ainda vê o 3D). A promessa tem `apressar(ms)`.
- O que passa por lá: o `import()` dos módulos 3D (o decodificador de malha traz um WASM), a criação do palco da arara, do renderer do modal e da lente (logo depois que a tela abre, evento `tela-aberta` de `main.js`), cada subida de textura (um passo por vez) e o descarte da intro (a cobertura some de vista na hora; o WebGL dela vai embora numa folga).
- Imagem para textura sai de `createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })`: do arquivo, decodifica fora da thread principal (do `<img>`, o Chrome decodificava na principal) e sobe sem conversão. O `close()` do ImageBitmap espera meio segundo: fechar logo depois da subida faz a página esperar a GPU terminar a cópia.
- Animação nova que roda em laço próprio de `requestAnimationFrame` chama `marcar()` no começo e no fim, senão o trabalho pesado pode cair no meio dela.
- O autoplay pausa com clique, toque, arrasto ou tecla de ação no provador; só o play religa. Fora da tela, congela sem contar como pausa.
- Foco e fila nunca andam juntos: trocar de look com o foco aberto fecha o foco antes.
- Entradas da loja: uma vez só, quando chegam à tela, e só depois da intro.
- "Em movimento" (a lente): o tamanho da lente é o progresso da rolagem do pino, nada mais. Sem relógio nem laço contínuo: só há quadro quando a rolagem anda, o mouse mexe ou a lente ainda assenta, e só com o palco na tela. O Three chega por `import()` a uma tela de distância. Um plano e duas texturas, sem antialias nem mipmaps; DPR até 2 na tela grande e 1,5 no celular; a foto decodificada é solta depois de subir a textura. No toque, nenhum `scrollTo` e nada preso ao dedo: a lente só acompanha a rolagem nativa. As `<img>` com `alt` continuam embaixo do canvas (são a reserva e o que o leitor de tela lê); o ponto de foco das fotos (`foco`, em `src/data/movimento.js`) vale para o CSS e para o sombreador, senão a lente desalinha da foto.
- `prefers-reduced-motion`: sem autoplay, sem intro 3D, troca por fade, "Em movimento" sem pino nem lente (as duas fotos empilhadas), arara sem entrada nem balanço e a peça do modal de frente e parada (arrastar ainda gira).

## O 3D da arara: regras que não se quebram
1. O Three só chega por `import()`, nunca no bundle inicial. O módulo e o palco (contexto e sombreadores) nascem numa folga logo depois que a tela abre, e o renderer do modal noutra (nascido no clique, a peça subia aos trancos); as peças descem em seguida na tela grande e, no celular, a duas telas de distância. Cada subida para a GPU é um passo de `quandoLivre`.
1a. Balançando, as peças não se atravessam: a física (`src/motion/arara.js`, `encostar()`) mantém a barra de cada peça (a 0,92 da altura, `alturaBarra`) longe da vizinha pelo menos a espessura das duas; quem encosta balança junto. Na entrada, as peças saem quando o cano já cresceu (espera de 0,3 s), vêm de fora do cano sem batente nas pontas (o batente as amontoava penduradas no ar) e o arranque, ainda fora da vista, não vira balanço.
2. Um renderer para o cano e um pequeno para o modal; DPR com teto (2 na tela grande, 1,5 no celular).
3. Desenho sob demanda: nada de `requestAnimationFrame` contínuo. Parado e fora da tela, zero desenhos.
4. Por quadro, só transform e a pose das malhas; nenhuma leitura de layout.
5. O canvas não muda de tamanho com a barra do navegador (mudança pequena só de altura, no toque, é ignorada).
6. Os botões continuam no DOM por cima do canvas, um por peça, com a área de toque acompanhando a peça: é o que mantém teclado, leitor de tela e testes.
7. O atlas já tem a luz: sem luzes nem sombras do Three. Trocar o material por um `MeshStandardMaterial` escurece e lava tudo.
8. A peça virada é desenhada por cima das outras (profundidade zerada): tirar isso faz as peças se atravessarem no celular.
9. Depois de subir a textura, a imagem decodificada é solta (fica só o Blob do WebP): senão são 100 MB presos na tela grande.
10. Peça nova: `.glb` com posição, normal e UV (meshopt), y para cima, frente em +z, altura 1 com o topo do gancho em y = 0 e x = 0 na haste; atlas em 2048 e 1024 px; uma linha em `src/data/arara-3d.json` (`corte`, `caixa`) e as duas fotos da reserva.

**A reserva 2D:** sem WebGL, com o contexto perdido, com um modelo que não chega ou com `?arara=2d`, cada peça aparece nas fotos `public/loja/arara/<chave>-frente.webp` e `-costas.webp` girando com `rotateY` de CSS (medidas em `src/data/arara-fotos.json`). Uma peça sem linha em `arara-3d.json` fica na foto sozinha, e o resto continua em 3D. **É o caminho para peças novas sem modelo 3D**: basta a foto de frente e a de costas, recortadas com fundo transparente, no cabide.

## Celular: regras que não se quebram
1. **Nunca rolar para o lado.** Nada passa da largura da tela, em nenhuma altura da página, em nenhum estado (intro, folha aberta, modal, animação de entrada). Conserte a origem (título grande demais, `100vw` com barra, `translateX` de entrada, trilho sem `overflow`); por último, como rede: `html, body { overflow-x: clip }` (`clip`, não `hidden`, que quebra o `position: sticky`). Trilho lateral de propósito fica dentro do próprio contêiner com `overflow-x: auto`.
2. **O script nunca briga com o dedo.** No toque, a rolagem é a nativa: Lenis sem `syncTouch` e nenhum `scrollTo` enquanto o dedo ou a inércia rolam. Mover a página pelo código é sempre por `rolarPara()` (`src/motion/lenis.js`).
3. **Imagens cabem na memória do iPhone.** Até ~150 MB de imagens decodificadas ao mesmo tempo. Nunca guardar decodificado o que não está na tela (a arara solta a imagem depois de subir a textura; a fila só decodifica os recortes).
4. **Nada de redimensionar o palco a cada quadro.** No iOS a barra do navegador some e volta rolando: canvas e WebGL ficam em `100svh`/`100lvh`, alturas de seção em `svh` (nunca `100vh`), e o `resize` que muda `canvas.width` ignora mudança só de altura menor que ~120 px no toque.

## Como checar
- `npm run build` passa; `npx vite preview` abre; console limpo; recarregar a página nunca mostra o site cru (sem estilo) nem por um instante.
- Hospedagem: o `vite preview` devolve o `index.html` para qualquer caminho e esconde arquivo faltando. Antes de publicar, sirva o `dist/` numa subpasta com um servidor estático de verdade (`python3 -m http.server` na pasta de cima) e confira o console sem nenhum 404. Caminho de arquivo escrito pelo JS dentro de CSS (uma `url()` em variável CSS) se resolve a partir da folha de estilo, não da página: use URL absoluta (`new URL(caminho, document.baseURI).href`).
- Desktop (1440 × 900) e celular (390 × 844), por prints ou no navegador:
  - a intro gira e vem reta na direção da câmera, sem deslizar na diagonal, e se desfaz; o provador entra com a fila, o título e o painel;
  - a seta troca de look em 0,85 s; dois dedos de lado no trackpad trocam um look por gesto, por mais rápido que seja; clicar no do meio abre o foco com os três pinos; o mouse num pino mostra o cartão com a foto e o preço, e tirar o mouse apaga o pino; clicar fora do modelo volta ao carrossel; o "+" e o botão somam na sacola;
  - o manifesto acende rolando; a arara aparece em 3D (canvas visível, não as fotos), vira no mouse/toque, desliza no arrasto e a peça do modal gira sozinha, devagar (e no dedo), sem botão de virar; ao fechar o modal no celular, nenhum quadrado de foco em volta da peça;
  - em "A rua não para", rolar faz a lente crescer do meio da foto (ou do cursor) até a segunda foto tomar a tela, e voltar a rolagem a encolhe; passado o meio, "01 —— 02" enche, a legenda vira a do Várzea e "Ver o look" sobe ao provador com a peça aberta; a seção tem a classe `tem-lente` (WebGL no ar); com `?lente=css` a passagem é um círculo simples;
  - categorias filtram a vitrine; as fotos de rua trocam; o rodapé mostra a estrela gigante de borda a borda;
  - nada rola para o lado no celular.
- A rolagem com a roda é suave (Lenis: a classe `lenis` no `<html>`).

## Personalizar

Esta seção vale para qualquer mudança futura, não só para a primeira.

### As três perguntas
- Pergunte primeiro, uma coisa por vez e em linguagem simples:
  1. **Ver a demo funcionando** como está, para trocar depois.
  2. **O site da minha loja**, com esta estrutura e estas animações.
  3. **Só algumas peças** (provador, arara 3D, vitrine, rodapé) para um site que já existe.
- Para o caminho 2, pergunte o que ainda não sabe: nome, o que vende, peças (nome, preço, categoria), quantos looks, frete e prazos, contato, e **que material já tem** (fotos de modelo de corpo inteiro, fotos de peça, logo, cores). Não peça tudo de uma vez.
- Para o caminho 3, pergunte quais peças e onde fica o site de destino. Leia o código do destino antes: se for React, Next ou outro framework, adapte o módulo de `src/secoes/` e `src/motion/` em vez de colar o HTML desta página.
- Diga com clareza o que muda só com texto e o que depende de foto ou modelo 3D novo (tabela abaixo). **Os modelos do provador, as fotos de rua e as peças 3D da arara mostram as roupas da demo e não se editam por prompt:** ninguém "troca a roupa do modelo" editando a imagem; uma foto nova entra no lugar, no mesmo formato.

### O que muda e onde
| o quê | onde | precisa de material novo? |
|---|---|---|
| Nome da marca, logo (caminho SVG), título, frases, textos do painel, sacola, nav, manifesto, arara, categorias, vitrine, rodapé | `src/data/marca.js`; título da aba, meta tags e favicon no `index.html` | não (dado que a pessoa não informou fica `[preencher]`) |
| Cores, raios, fontes | `src/styles/tokens.css`; fontes importadas no topo de `src/styles/site.css` | não |
| Nome do look, peças, preços, selo "Novo", posição dos pinos | `src/data/looks.js` (pino em % da imagem do recorte) | não |
| Categorias da loja, ordem e etiquetas da vitrine, categoria inicial | `src/data/loja.js` | não |
| Tempos e curvas da fila | `src/motion/curvas.js`; os 5 s do autoplay em `src/motion/autoplay.js` | não |
| Legendas e pílulas das fotos de rua | `src/data/rua.js` | não |
| "Em movimento": rótulo, título, legendas, a peça que o botão abre, onde a lente nasce | `src/data/movimento.js` (`rotulo`, `titulo`, `cenas[].legenda`, `cenas[].peca`, `lente`) | não |
| "Em movimento": a rapidez e o jeito da lente | `INICIO`, `FIM`, `CURVA` e `ESPIA` no topo de `src/secoes/movimento.js`; a altura do pino em `src/styles/movimento.css` (`250svh`, `210svh` no celular); cores da faixa térmica em `termica()` (`src/motion/lente.js`) | não |
| Modelos do provador (8 looks) | `public/looks/NN/recorte-1024.webp` (1024 × 1536) e `recorte-1536.webp` (1536 × 2304), fundo transparente, com a sombra de chão na imagem, topo da cabeça a 8 % e sola a 94 % da altura | sim, uma foto de corpo inteiro por look, no fundo branco |
| Fotos das peças do painel e da vitrine | `public/looks/NN/produto-1/2/3.webp` (painel) e `public/loja/pecas/NN-N.webp` (cards 4:5; calçado também em `-largo`) | sim, uma foto por peça (cabide no cinza `#F3F3F3`; calçado de lado no branco) |
| Peças da arara (3D) | `public/loja/arara/3d/<chave>.glb` + `-2048.webp` + `-1024.webp`, `src/data/arara-3d.json`; quais peças e em que ordem em `ORDEM` (`src/data/arara.js`) | sim: modelo 3D novo por peça; sem ele, a reserva em foto (abaixo) |
| Fotos da reserva 2D da arara | `public/loja/arara/<chave>-frente.webp` e `-costas.webp` + `src/data/arara-fotos.json` | sim, frente e costas da peça no cabide, fundo transparente |
| As duas fotos de "Em movimento" | `public/loja/movimento/<id>-2880.webp` e `-1920.webp` (16:9) + `<id>-celular.webp` (9:16, 1200 × 2122), e `src/data/movimento.js` (`id`, `alt`, `foco`) | sim: duas fotos largas da mesma série (a pessoa em movimento, de noite e de dia) e a versão vertical de cada uma |
| Fotos de rua | `public/loja/rua/<id>-1280/1920/2880.webp` + `<id>-retrato.webp` (4:5 do celular) e `src/data/rua.js` | sim, uma foto 21:9 por look |
| Recortes do manifesto | `public/loja/manifesto/*.webp` (fundo transparente, 300 px de altura) e os pedaços em `marca.loja.manifesto` | sim, ou tirar os `{ img }` da frase |
| Logo (a estrela) | o caminho de `marca.logo` (`src/data/marca.js`: `d` e `viewBox`) e o de `marca.rodape` (o mesmo desenho, esticado, para o rodapé), extrudado em `src/motion/intro-3d.js`; o mesmo desenho vai no `index.html` (cobertura e favicon) | não, se a marca nova tem um logo em SVG de formas fechadas (no rodapé, um logo que não estica bem usa o mesmo caminho de `marca.logo` e `preserveAspectRatio="xMidYMid meet"`) |
| Tirar uma seção da loja | o `<section>` dela no `index.html`, o `montar…()` em `src/main.js` e a linha do CSS dela em `src/styles/site.css` | não |

### Material da pessoa
Para cada peça visual, ofereça estes caminhos, do mais simples para o mais trabalhoso, e deixe a pessoa escolher:
1. **Manter a imagem da demo por enquanto** e trocar o resto (textos, preços, cores). O site funciona inteiro; os modelos e as peças ficam como exemplo até chegar o material dela.
2. **Usar fotos que ela já tem.** Antes de trocar, confira o formato:
   - modelo: corpo inteiro, de frente, no fundo branco liso, retrato 2:3, cabeça a 8 % e pés a 94 % da altura, na maior resolução que a ferramenta der; recorte com fundo transparente, feito da foto inteira e reduzido uma vez só para as duas larguras (`arquivos/fonte/recorte.py` e `recorte-hd.py`, que também desenha a sombra de chão igual para todos), em WebP de qualidade 88;
   - peça: no cabide, fundo `#F3F3F3`, 4:5; calçado de lado no branco, 3:2;
   - rua: 21:9, o modelo no centro, corpo inteiro;
   - "Em movimento": duas fotos 16:9 com a pessoa no meio do quadro (a lente nasce ali) e uma vertical 9:16 de cada; se a pessoa sai do meio, acerte `foco` e `lente` em `src/data/movimento.js`;
   - converta para WebP nos mesmos tamanhos dos arquivos da demo. Foto de celular com fundo bagunçado, cortada nos pés ou de lado estraga a fila: diga isso e proponha o caminho 3.
3. **Gerar com IA** seguindo `arquivos/receitas/LEIA.md`: são os prompts que fizeram cada imagem da demo (modelo primeiro, depois as peças a partir dele, depois a rua e a arara).
4. **Sem foto ou modelo novo:**
   - arara: sem `.glb`, a peça fica na reserva em foto (frente e costas) e o resto continua igual; sem nem as fotos, tire a peça de `ORDEM` em `src/data/arara.js`;
   - rua: tire a seção ou fique com menos fotos;
   - "Em movimento": precisa das duas fotos; sem elas, tire a seção (o `<section data-movimento>` do `index.html`, o `montarMovimento()` em `src/main.js` e a linha do `movimento.css` em `src/styles/site.css`);
   - manifesto: a frase funciona sem os recortes.

**O 3D da arara não se edita por prompt.** Cada peça é um modelo feito de uma foto (imagem → 3D) e pintado com as fotos de frente e costas. Uma peça nova pede: a foto de frente e a de costas no cabide, um serviço de imagem para 3D (Tripo, Meshy, Rodin, Hunyuan3D) e o preparo no Blender. Os scripts que fizeram as da demo estão em `arquivos/fonte/arara-3d/` (ver `receitas/LEIA.md`). Na dúvida, a reserva em foto é o caminho seguro.

### Regras ao trocar
- As regras do 3D e do celular acima continuam valendo. Depois de mexer na arara, confira o canvas visível no celular e a reserva com `?arara=2d`.
- Recorte novo de modelo: mesmo enquadramento (cabeça a 8 %, sola a 94 %), senão os pés saem da linha da fila, e a sombra de chão dentro da imagem (a de `recorte-hd.py`, igual para todos: contato sob as solas e penumbra baixa); depois, ajuste os pinos do look em `looks.js` olhando o foco aberto. Reduzir a foto, ampliar e comprimir de novo deixa o modelo mole: uma reamostragem só, da original para a largura final.
- Número de looks diferente de 8: o anel foi desenhado e conferido com 8 (9 vagas, ±4 repetem o mesmo look). Com outro número, confira a fila, o trilho e os fantasmas em print antes de dar por pronto; o mais seguro é manter 8.
- Nada de preço, prazo, CNPJ ou depoimento inventado como se fosse da loja: o que a pessoa não informou fica `[preencher]` e entra na lista do fim. A linha legal do rodapé é da demo: troque pelos dados da loja.
- Depois de cada troca, rode o "Como checar" de novo nos trechos que mudaram e, no fim, liste para a pessoa o que ainda é da demo (imagens, modelos 3D, textos) e o que falta ela mandar.
