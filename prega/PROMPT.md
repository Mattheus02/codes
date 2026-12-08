# Prega: loja de streetwear com um provador de oito looks e uma arara em 3D

## Antes de começar: pergunte

Antes de escrever qualquer código, faça estas perguntas, uma por vez e em linguagem simples (a pessoa pode não ser programadora):

1. **O que você quer fazer com este site?**
   - **Montar a demo como ela é**, para ver funcionando e trocar depois.
   - **Fazer o site da minha loja** com esta estrutura e estas animações.
   - **Usar só algumas peças** (o provador com a fila de modelos, a arara 3D, a vitrine, o rodapé) num site que já tenho.
2. Se for a loja dela: o nome, o que vende, as peças (nome, preço, categoria), a faixa de preço e **que material já tem** (fotos de modelos de corpo inteiro, fotos das peças, logo, cores). Avise desde já:
   - os oito modelos do provador, as fotos de rua e as peças da arara 3D são da demo; com as roupas dela, eles só ficam iguais com fotos novas no mesmo formato (o guia mostra como, e `arquivos/receitas/LEIA.md` tem os prompts);
   - a arara 3D mostra as peças da demo e não se edita por prompt: peça nova pede um modelo 3D novo (ou fica na versão em foto, que o código já tem).
3. Se forem peças: quais, e onde está o site que vai recebê-las.

Depois, em qualquer caminho, **monte primeiro a demo completa como descrita abaixo** e confira que ela roda: é o caminho testado e fica de referência. Só então aplique a marca ou extraia as peças, seguindo a seção "Personalizar" do guia. Termine com uma lista curta do que ainda é da demo e do que falta a pessoa mandar.

## A demo

Construa a landing page de uma **loja de streetwear brasileiro chamada Prega** (marca fictícia) ("A rua é sua"). Leia antes o guia do projeto desta pasta (`CLAUDE.md`, ou `AGENTS.md` no Codex e outros agentes: arquitetura, design system, regras de motion, do 3D e do celular, como conferir e como personalizar) e olhe as imagens em `arquivos/conceito/`: são prints do site pronto, o alvo de cada cena, em `-desktop` e `-mobile` (`01-provador`, `03-foco`, `04-manifesto`, `05-arara`, `08-arara-modal`, `09-movimento`, `10-categorias`, `11-vitrine`, `12-rua`, `13-rodape`).

**Tudo o que o site usa já vem pronto em `arquivos/`:** o `index.html`, o `vite.config.js`, o código inteiro em `arquivos/src/` (seções, módulos de movimento, dados e CSS) e as imagens e modelos 3D em `arquivos/public/`. Use tudo isso como está: não gere imagem nova, não reescreva os módulos e não troque nada por uma versão "mais simples". O trabalho é montar o projeto, instalar as dependências com as versões certas, copiar os arquivos para o lugar e conferir.

A ideia da página: **um provador em uma tela só, e abaixo dele uma loja que rola com calma.**
- O site abre com a **estrela do logo em 3D** (quatro pontas, as duas de lado compridas, afinando até sumir) girando no branco enquanto a tela carrega; ela freia de frente, toma impulso e vem reta na direção da câmera, crescendo; o provador aparece por trás e ela se desfaz antes de encostar na lente.
- A primeira tela é o **provador**: oito modelos de corpo inteiro numa fila em arco, vistos por uma câmera só: o do meio nítido e os de trás menores, pisando mais alto e mais desfocados, cada um com a sombra no chão. A fila anda sozinha a cada 5 s, por setas, pelo trilho de segmentos, arrastando, deslizando dois dedos para o lado no trackpad ou pelo teclado. Clicar no do meio abre o **foco**: a câmera avança até ele, os outros abrem para os lados, desfocam e somem, e três pinos marcam as peças. Ao lado, o painel "Compre o look" lista as três peças com "+" e o botão do look completo com 10% de desconto, e a sacola soma tudo.
- Abaixo, a **loja**: manifesto preto que acende letra a letra, a **arara 3D** ("Direto da arara"), duas fotos de tela cheia que se trocam por uma **lente de vidro** ("A rua não para"), as categorias, a vitrine "Pronto pro rolê", as fotos de rua "Fora do provador" e o rodapé preto com a estrela gigante, de borda a borda da tela.

Nível de acabamento: site de premiação, com cara de loja grande de esporte e rua. Preto, branco e cinza: a cor vem da roupa.

---

## Parte 1 — O site

### Marca e tom
- Marca **Prega** (fictícia), em português do Brasil. Logo próprio em SVG, já desenhado em `src/data/marca.js`: **uma estrela de quatro pontas em que as duas pontas de lado correm sem fim** (afinam até sumir). `marca.logo` é a estrela (na nav, ao lado do nome PREGA em Anton, e sozinha na intro, no favicon e no manifesto); `marca.rodape` é a mesma estrela com as pontas de lado esticadas, para o rodapé. Nenhuma marca de verdade aparece no site: as roupas, os calçados e as bolas das fotos são lisos, sem logo.
- Tom de rua e quadra do Brasil: frases curtas, nomes de looks que são lugares (Baile, Último Busão, Várzea, Garrafão, Laje, Calçadão, Garoa, Rolê). Todos os textos estão em `src/data/marca.js` e `src/data/looks.js`.
- Cores (`src/styles/tokens.css`): `#111111` texto e botões, `#707072` secundário, `#E5E5E5` fios e trilho, `#F5F5F5` fundo das fotos de peça, `#FFFFFF` página; preto `#111` no manifesto, na faixa das categorias e no rodapé. Botões em pílula (raio 30 px).
- Tipos (Fontsource, livres): **Anton** 400 em caixa alta nos títulos (título da tela, nome do look, manifesto, categorias) e **Inter** variável no resto, 500 em links, nomes, preços e botões.

### 00 — Intro
- Cobertura branca com a estrela plana desde o primeiro quadro (no `<style>` do `index.html`); o Three.js chega à parte e assume com a estrela extrudada, preta com verniz, que dá uma volta, freia de frente e vem reta na direção da câmera, crescendo, com o centro sempre no meio da tela (nada de deslizar na diagonal). O site entra por trás e a estrela se desfaz em ~0,1 s antes de encostar na lente (o miolo é sólido: reta até o fim, a tela ficaria preta). `?intro=0` na URL pula a intro.

### 01 — Provador (a primeira tela, sem rolagem interna)
- Nav branca: a estrela e o nome PREGA, links Looks, Moletom, Jeans, Tênis e a sacola com contador.
- Título "A RUA É SUA" em Anton e a frase "Oito looks, peça por peça. Clique no do meio."
- Fila de 9 vagas em anel para 8 looks, numa câmera só (`src/motion/fila.js`, `perspectiva()`): a escala de cada vaga é a distância dela; os pés saem do horizonte (quem é menor pisa mais alto, na proporção exata) e o desfoque, da profundidade de campo com o foco no centro (2,5 px no ±1, 4,5 no ±2, 8,4 no fantasma ±4, a 30% de opacidade). Desfoque contínuo, `filter: blur` na figura em camada própria, nunca versões pré-desfocadas trocando (davam imagem dupla na troca). Troca de 0,85 s em `cubic-bezier(.65,0,.35,1)` (acelera e desacelera; clique seguido continua embalado).
- Um recorte por modelo, já com a sombra de chão (contato sob as solas e penumbra baixa) dentro da imagem: `public/looks/NN/recorte-1024.webp` e `recorte-1536.webp` (o de 1536 só em tela grande, como monitor 4K). Nada de elipse de CSS por baixo nem filtro de lente por cima.
- Trilho no pé: setas, oito segmentos (o ativo largo com o nome do look) e play/pausa do autoplay de 5 s.
- Foco: clicar no do meio faz o modelo crescer 1,205×, os outros somem, aparecem "01 / 08", o nome do look, o X e três pinos (peito, coxa, calçado); passar o mouse num pino abre ao lado um cartão com a foto da peça, o nome e o preço, e acende a linha do painel (e vice-versa); o pino só fica aceso enquanto o mouse está nele. Clicar fora do modelo volta ao carrossel.
- Painel "Compre o look": três linhas (foto, nome, categoria, preço, "+"), fecho "Leve o look completo / Economize 10%" com o preço riscado e o do conjunto, botão "Adicionar o look →". Na troca de look o painel nunca fica vazio: as peças que saem sobem e desfocam enquanto as novas entram de baixo, linha por linha; fios, frase do fecho e botão ficam parados (`src/motion/cascata.js`). A sacola abre no lugar do painel.
- Cursor próprio só com mouse: ponto rápido, bolha "VER" sobre o do meio e "ANDA" no resto do palco.
- Celular: fila com o centro e ±1 cortados nas bordas, arrasto com o dedo, trilho no pé e o painel vira uma folha fixa que sobe.

### 02 — Manifesto
- Bloco preto preso à tela, abaixo da nav. A frase em Anton acende letra a letra pela rolagem; a estrela do logo, uma bola de várzea, uma bola de basquete e um tênis branco entram no meio da frase quando a leitura chega neles. "o próprio campo" sublinhado.

### 03 — Direto da arara (3D)
- Um cano de ponta a ponta com seis peças (moletons e camisetas dos looks) em cabides de madeira, **malhas 3D de verdade no Three.js** (`.glb` + atlas WebP em `public/loja/arara/3d/`). O sombreador do tecido (em `src/motion/arara-3d.js`) soma à foto assada no atlas uma luz meio envolvente, o brilho da fibra na borda e um grão fino de malha que só aparece de perto.
- Em repouso as peças ficam de lado, como numa loja. Passar o mouse (no celular, o primeiro toque) vira a peça de frente e abre espaço; arrastar desliza a peça pelo cano empurrando as outras, com o balanço do cabide.
- Clicar (no celular, o segundo toque) tira a peça da arara: ela sobe para um modal, vira de frente e fica girando sozinha, devagar (0,45 rad/s); arrastar para o lado gira no dedo e, ao soltar, ela segue o impulso e volta a girar no sentido do arrasto. No 3D não há botão de virar (só nas fotos de reserva). O anel de foco das peças só aparece com teclado: o Safari dá `:focus-visible` ao foco devolvido à peça quando o modal fecha. Modal com nome, look, preço, "Adicionar à sacola" e "Ver no look" (volta ao provador com a peça aberta no corpo).
- Reserva: sem WebGL, ou com `?arara=2d`, valem as fotos de frente e costas com `rotateY`.

### 03b — Em movimento (a lente)
- Entre a arara e as categorias, um bloco de 2,5 telas com o palco preso abaixo da nav: **duas fotos de tela cheia** (`public/loja/movimento/`). A primeira é a noite (o look Garoa andando rápido por uma avenida molhada sob garoa, ele e os carros riscando juntos); a segunda é o dia (o look Várzea correndo com a bola num campo de terra, em panning).
- A rolagem leva de uma à outra por uma **lente circular em WebGL** (`src/motion/lente.js`, Three.js): o círculo nasce no cursor (no celular, num ponto fixo sobre a pessoa), cresce com o progresso do pino e mostra a segunda foto como por uma bola de vidro, com uma faixa de cores de câmera térmica e aberração cromática na borda, até tomar a tela. Com mouse, antes da rolagem já há uma lente pequena espiando sob o cursor.
- Por cima: "Em movimento", o título "A RUA NÃO PARA", "01 —— 02" (o fio enche com a lente), a legenda da foto da vez e o botão "Ver o look …", que sobe ao provador com a peça aberta.
- Celular: fotos verticais próprias (9:16), pino mais curto, texto e botão empilhados no pé; a lente segue a rolagem nativa, sem `scrollTo`.
- Reserva: sem WebGL (ou com `?lente=css`), a segunda foto aparece por um círculo de `clip-path`; com movimento reduzido, as duas fotos ficam empilhadas, sem pino.

### 04 — Categorias, 05 — Vitrine, 06 — Fora do provador
- **Categorias:** lista grande em Anton (Tudo, Tênis, Botas, Moletons, Jaquetas, Camisetas, Calças, Bermudas) com a contagem sobrescrita; uma faixa preta de borda a borda passa por trás do item ativo e a letra que cruza a faixa fica branca; duas fotos de peça nas pontas da faixa. Clique filtra a vitrine e desce até ela.
- **Vitrine "Pronto pro rolê":** chips das categorias, "1–4 de N" e setas; quatro cards 4:5 por página (2 × 2 no celular), com "+" para a sacola, nome, categoria · look, etiqueta e preço. Troca de página em cortina.
- **Fora do provador:** quatro fotos de rua 21:9 (4:5 no celular), uma por vez, com legenda, "01 / 04 ← →" e pílulas de vidro presas às peças do look, que põem a peça na sacola.

### 07 — Rodapé
- Bloco preto: "Par novo? Você sabe antes.", campo de e-mail em pílula com validação (sem envio), três colunas de links, linha legal, "Voltar ao topo" e a estrela do logo, gigante, na largura inteira da tela: as duas pontas de lado saem pelas bordas, a base da página a corta logo abaixo do eixo das pontas, e ela se abre do centro para os lados ao entrar.

### Movimento e acessibilidade
- Rolagem suave com **Lenis** na roda e no trackpad; no toque, a rolagem nativa.
- Entradas da loja uma vez só, quando chegam à tela, depois da intro.
- Teclado: setas trocam de look, Enter abre o foco, Esc fecha; Tab passa pelos pinos. Arara: setas, Home/End e Enter.
- `prefers-reduced-motion`: sem autoplay, sem intro 3D, trocas por fade, as duas fotos de "Em movimento" empilhadas sem lente, a arara sem balanço e a peça do modal de frente e parada (arrastar ainda gira).

---

## Parte 2 — Como construir (stack)

- **Vite sem framework**: HTML, CSS e JS puros. Crie o `package.json` à mão (não use um template do `npm create`, que traz arquivos de exemplo), com `"type": "module"`, `"private": true` e os scripts `"dev": "vite"`, `"build": "vite build"` e `"preview": "vite preview"` (nome e versão à sua escolha), e instale com versão travada, escrito por extenso (`npm install`, não `npm i`), um comando por linha:
  - `npm install -E three@0.186.1 lenis@1.3.27 @fontsource-variable/inter@5.3.0 @fontsource/anton@5.3.0` (o `GLTFLoader` e o decodificador meshopt do Three vêm de `three/addons`);
  - `npm install -E -D vite@8.3.3` (dependência de desenvolvimento).
- **Copie os arquivos** com `cp -R` (as pastas inteiras de uma vez, um comando por linha, sem encadear com `&&`: em sessões com permissões restritas, comando composto pede aprovação):

  | de | para |
  |---|---|
  | `arquivos/index.html` | a raiz |
  | `arquivos/vite.config.js` | a raiz (`base: './'`: o `dist/` abre em qualquer pasta da hospedagem) |
  | `arquivos/src/` (a pasta inteira) | `src/` |
  | `arquivos/public/` (a pasta inteira) | `public/` |

  Copie antes de existir uma pasta `src/` ou `public/` na raiz (senão o `cp -R` cria `src/src/`). A pasta `arquivos/` continua onde está: não entra no site nem no `dist/`.

  Confira depois da cópia: `src/main.js`, `src/data/`, `src/motion/`, `src/secoes/`, `src/styles/` (com `site.css`), `public/looks/01` a `08`, `public/loja/arara/` (12 fotos de reserva, frente e costas) e `public/loja/arara/3d/` (6 `.glb` e 12 `.webp`), `public/loja/movimento/` (6 `.webp`), `public/loja/pecas/`, `public/loja/rua/`, `public/loja/manifesto/`.
- **CSS numa folha só, por `<link>`**: o `arquivos/index.html` já traz, no `<head>`, o estilo crítico da cobertura da intro inline e, logo depois, `<link rel="stylesheet" href="/src/styles/site.css">` (fontes, tokens e seções por `@import`). Mantenha assim e nunca importe CSS pelo JS: no dev do Vite ele chega depois dos módulos e a página aparece crua por um instante a cada recarregamento.
- Leia o cabeçalho dos módulos antes de mexer em qualquer coisa: `src/main.js` liga tudo na ordem certa (Lenis parado até a intro sair, provador, loja, intro, entradas). O mapa de cada arquivo está no guia.
- `arquivos/conceito/` e `arquivos/receitas/` não entram no site; `arquivos/fonte/` só serve para refazer imagens e modelos 3D (ver o guia).
- No fim:
  - `npm run build` passa sem aviso de arquivo faltando (o aviso de "chunk" acima de 500 kB é do Three.js e é esperado: não mexa nisso);
  - `npx vite preview` abre o site, a intro roda, o console fica limpo e recarregar nunca mostra a página sem estilo;
  - o provador troca de look (setas, arrasto e dois dedos no trackpad, um look por gesto; num teste automático, o trackpad são eventos de roda com `deltaX` sobre o palco, como `page.mouse.wheel(dx, 0)` no Playwright), o foco abre com os pinos (mouse no pino: cartão com foto e preço; clique fora do modelo: volta ao carrossel) e a sacola soma;
  - a arara aparece em 3D, não nas fotos de reserva (o `.arara-palco` ganha a classe `tem-3d` e cada peça `.cabide` a `is-3d`); o modal abre com a peça de frente, sem botão de virar, e ela gira sozinha, devagar, e no arrasto;
  - em "A rua não para", rolar faz a lente crescer da primeira foto para a segunda (a seção ganha a classe `tem-lente`), a legenda passa de Garoa para Várzea e "Ver o look" sobe ao provador com a peça aberta;
  - nada rola para o lado no celular (390 px);
  - o `dist/` sobe em qualquer hospedagem estática, inclusive numa subpasta. Confira com um servidor estático de verdade, não com o `vite preview` (ele devolve o `index.html` para qualquer caminho e esconde arquivo faltando): copie o `dist/` para uma pasta `loja/` dentro de uma pasta de teste, rode `python3 -m http.server 8080` na pasta de teste, abra `http://localhost:8080/loja/` e confira o console sem nenhum 404, a arara em 3D e a lente.
