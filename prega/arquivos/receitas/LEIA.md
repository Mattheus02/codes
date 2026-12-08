# Receitas: como as imagens e os modelos 3D da demo foram feitos

Estes são os prompts (em inglês, como foram usados) que geraram cada imagem da demo. Servem para refazer uma peça ou criar as da sua loja no mesmo estilo. Nada aqui é obrigatório: o site funciona inteiro com as imagens que já vêm em `arquivos/public/`.

## Ferramentas
- **Imagem:** qualquer gerador de imagem que aceite imagem de referência (GPT Image, Nano Banana, Seedream, Midjourney com referência). Os da demo saíram de um modelo de imagem fotorrealista em qualidade alta.
- **Imagem → 3D (só a arara):** Tripo, Meshy, Rodin ou Hunyuan3D, a partir da foto de frente da peça.
- **Recorte e conversão:** qualquer removedor de fundo bom (o do macOS, Photoshop, remove.bg) e um conversor para WebP (Squoosh, `cwebp`, `sharp`).

Custo aproximado: uma imagem fotorrealista de alta qualidade sai de alguns centavos a pouco mais de um real por geração; um modelo de imagem → 3D, de um a três reais por peça. Conte com duas ou três tentativas por imagem.

## A ordem
1. **Modelo do look** (`elenco/<NN>/modelo.prompt.txt`): corpo inteiro, de frente, no branco, retrato 2:3. O "IMAGE 1" do prompt é uma foto de referência da roupa; o "IMAGE 2" é um modelo da série já pronto, só para manter enquadramento e luz (use um recorte de `public/looks/01/recorte-1024.webp` sobre fundo branco). Cabeça a 8 % e solas a 94 % da altura.
2. **Fotos das peças** (`elenco/<NN>/produto-1/2/3.prompt.txt`): cada uma gerada **com o modelo pronto como IMAGE 1**, para a cor e a lavagem baterem. Roupa no cabide de madeira, fundo `#F3F3F3`, 4:5; calçado de lado no branco, 3:2.
3. **Recorte do modelo:** fundo transparente, em duas larguras: `recorte-1024.webp` (1024 × 1536) e `recorte-1536.webp` (1536 × 2304), com a sombra de chão dentro da imagem. O desfoque das vagas é feito na tela (`filter: blur`): não gere versões desfocadas. Os scripts da demo são `fonte/recorte.py` (silhueta e enquadramento, na foto reduzida a 1024; grava `recorte-dados.npz`) e `fonte/recorte-hd.py` (leva a silhueta para a foto inteira, reduz uma vez só para cada largura e desenha a sombra igual para todos), em Python com numpy, scipy e Pillow; depois, `cwebp -q 88 -alpha_q 100 -m 6 -sharp_yuv`. A máscara vem do Vision do macOS por `recorte.swift`, que não vai junto: use qualquer removedor de fundo e pule essa parte, mas mantenha a sombra e uma reamostragem só (reduzir, ampliar e comprimir de novo deixa o modelo mole).
4. **Fotos de rua** (`rua/*.prompt.txt`): 21:9, com o modelo pronto como IMAGE 1. Exporte em 1280, 1920 e 2880 px de largura e um recorte 4:5 em volta do modelo (900 × 1125) para o celular.
5. **Recortes do manifesto** (`manifesto/*.prompt.txt`): objeto sozinho em fundo transparente, 1:1, exportado com 300 px de altura.
6. **Arara:**
   - `arara/frente.prompt.txt`: a foto de peça no cabide, de frente, com o fundo tirado;
   - `arara/<NN>-costas.prompt.txt` (o modelo geral é `costas.prompt.txt`): a mesma peça de costas, alinhada com a da frente;
   - essas duas fotos são a **reserva 2D** (`public/loja/arara/<chave>-frente|costas.webp`, 900 px de altura) e também a cor do 3D.

7. **Em movimento** (`movimento/*.prompt.txt`): as duas fotos de tela cheia da lente.
   - `garoa-2` e `varzea-1`: foto larga 16:9 na maior resolução do gerador (as da demo têm 3840 × 2160), com o modelo pronto como IMAGE 1 e as fotos das peças dele como IMAGE 2 em diante. As duas são **em movimento**, numa só exposição com a câmera acompanhando a pessoa (panning): na da noite (`garoa-2`) ele anda rápido pela avenida sob garoa, o rosto quase nítido no flash e as mãos, a barra da jaqueta e a perna de trás borradas na mesma direção dos riscos de luz dos carros; na do dia (`varzea-1`) ele corre com a bola no campo de terra e o fundo corre em riscos. A pessoa fica perto do centro do quadro nas duas: é onde a lente nasce.
   - O `garoa-2` cita uma IMAGE 4 só como referência de clima (rua, noite, cor, riscos de luz), sem copiar a pose: na demo foi uma primeira versão da mesma cena, com ele parado. Sem uma foto assim, tire a IMAGE 4 do prompt; o texto já descreve a cena inteira.
   - `garoa-celular-2` e `varzea-celular-1`: a mesma cena em 9:16 para o celular, gerada **com a foto larga pronta como IMAGE 1** ("re-enquadre esta foto"), de corpo inteiro.
   - Exporte a larga em 2880 e 1920 px de largura e a vertical em 1200 px, em WebP (`fonte/exporta-movimento.mjs` faz isso com `sharp`; ele espera os PNG ao lado dele, com os nomes `<id>-<versão>.png` e `<id>-celular-<versão>.png` (a versão de cada foto está em `VERSAO`, no topo), e escreve em `public/loja/movimento/`: ajuste os caminhos no topo).

## O 3D da arara (avançado)
Só para quem vai trocar uma peça em 3D. Pede Node, o Blender 5 e alguma familiaridade com terminal. Os scripts estão em `arquivos/fonte/arara-3d/` e foram escritos para a pasta do projeto original: **ajuste os caminhos no topo de cada um** antes de rodar (eles procuram `sharp` e `meshoptimizer` no `package.json` da raiz e escrevem em `public/loja/arara/3d/` e `src/data/arara-3d.json`).

1. Gere o modelo bruto num serviço de imagem → 3D a partir da foto de frente (sem a transparência: peça escura sobre fundo branco, senão o upload achata o fundo em preto e a peça some).
2. `enxuga.mjs <NN>`: solda os vértices e simplifica para duas malhas, uma de 300 mil triângulos (de onde sai a luz) e a do site (22 a 30 mil).
3. `prepara.py` (Blender, sem interface): gira a frente para +z, corta o gancho do modelo (o site desenha o dele), abre UV e assa um atlas de 2048 px com as fotos de frente e costas projetadas e a luz de cúpula. A textura do serviço de 3D não entra (outra cor, sem a luz da foto).
4. `monta.mjs`: compacta o `.glb` com meshopt, exporta o atlas em WebP 2048 e 1024 e grava a linha da peça em `arara-3d.json`.
5. `exporta-fotos.mjs`: as fotos da reserva 2D e `arara-fotos.json`.

Formato que o site espera de cada peça: `.glb` com posição, normal e UV, y para cima, frente em +z, altura 1, topo do gancho em y = 0 e x = 0 na haste; atlas `-2048.webp` e `-1024.webp`.

## O que adaptar quando o produto é outro
- Troque nos prompts a descrição da roupa (cor, tecido, corte) e do modelo (idade, corpo, cabelo), e mantenha o resto: fundo, luz, enquadramento e as proibições (sem texto, sem marca d'água, sem outra marca).
- As peças da demo não têm logo (as linhas de "Branding" pedem roupa lisa). Para pôr a sua marca, troque essas linhas pela descrição do seu logo e de onde ele vai em cada peça.
- Algumas fotos da demo passaram por retoque para tirar marcas que o gerador pôs por conta própria. Se o gerador desenhar o logo de uma marca conhecida numa peça, gere de novo ou apague na edição: não publique com marca de terceiros.
- Sem dinheiro ou tempo para gerar: mantenha as imagens da demo e troque só textos e preços; na arara, a reserva em foto dispensa o 3D.
