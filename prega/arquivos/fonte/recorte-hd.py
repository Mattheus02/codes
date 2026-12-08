#!/usr/bin/env python3
# Recorte em alta de um modelo do provador, a partir da foto original (2336 × 3504).
#
# O recorte.py decide a silhueta na foto reduzida a 1024 px (vão, fresta, roupa branca, sola) e grava, no fim, o alfa e
# o enquadramento (recorte-dados.npz). Aqui a mesma silhueta vai para a foto inteira:
#   1. o alfa de 1024 sobe para a resolução da foto (bicúbico); a cor da borda é limpa do branco do fundo com a cor de
#      dentro mais próxima, como no recorte.py, mas nos pixels da foto original;
#   2. o enquadramento (cabeça a 8 %, sola a 94 %, corpo centrado) é o mesmo do recorte.py, aplicado direto da foto
#      inteira para cada largura de saída: uma reamostragem só, Lanczos, em cor pré-multiplicada;
#   3. com --retoque (opcional; só nas fotos do elenco desta loja, e o retoque fica em fonte/retoque, fora da entrega),
#      as marcas de terceiros que vieram na geração (logos e letras em roupa, calçado e boné) saem do corpo já
#      enquadrado, antes da sombra (caixas em % do quadro, em retoque.json, chave 'recortes', iguais para as duas
#      larguras; um op com 'restaura' devolve a foto num retângulo, como o zíper do 08);
#   4. a sombra de chão é desenhada aqui, igual nos oito looks (a das fotos é fraca e varia de uma geração para outra):
#      contato escuro e curto logo abaixo de cada sola e uma penumbra larga e baixa sob os dois pés.
# Por que: o recorte antigo saía da foto reduzida a 1024, era reamostrado de novo no enquadramento e comprimido forte;
# o modelo ficava mole (pele, malha e pedras do gorro borradas). As duas versões desfocadas que ele também gravava
# saíram: o desfoque das vagas é filter na tela (src/motion/fila.js).
# Uso: python recorte-hd.py <original.png> <recorte-dados.npz> <saida-prefixo> [--larguras 1024,1536] [--previa]
#      [--retoque <retoque.json> <chave>] [--param NOME=valor ...]   (o retoque pede opencv-python-headless)
# Saída: <saida-prefixo>-<largura>.png (RGBA). Depois, em cada PNG: cwebp -q 88 -alpha_q 100 -m 6 -sharp_yuv.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

orig, dados, out = sys.argv[1:4]
LARGURAS = [int(v) for v in (sys.argv[sys.argv.index('--larguras') + 1] if '--larguras' in sys.argv else '1024,1536').split(',')]
PREVIA = '--previa' in sys.argv
TOPO, SOLA = .08, .94

# sombra, em fração da altura do corpo (Hc = cabeça à sola)
CONTATO_MAX = .8      # alfa do contato, onde a sola encosta
CONTATO_DESCE = .008   # queda do contato abaixo da sola (exponencial)
CONTATO_LADO = .009    # desfoque do contato na largura
CONTATO_SOBE = .0012   # o contato sobe um pouco para baixo da borda da sola (fica escondido; evita fresta)
PONTA_ERGUE = .004     # sola que sobe (bico, calcanhar) perde o contato nessa escala
PENUMBRA_MAX = .32     # alfa da penumbra no meio
PENUMBRA_LADO = .60    # a penumbra passa dos pés, de cada lado, nesta fração da largura da base
PENUMBRA_FOLGA = .012  # e mais isso de cada lado
PENUMBRA_ALTA = .026   # meia altura da penumbra (achatada: o chão visto de cima, quase de lado)
PENUMBRA_RECUO = .006  # o centro da penumbra fica um pouco atrás da linha das solas (luz de cima e da frente)
COR_SOMBRA = np.array([14., 14., 15.])
# ajuste sem editar o arquivo: --param NOME=valor (pode repetir)
for i, a in enumerate(sys.argv):
    if a == '--param':
        nome, valor = sys.argv[i + 1].split('=')
        globals()[nome] = float(valor)

RETOQUE = None
if '--retoque' in sys.argv:
    import json, os
    i = sys.argv.index('--retoque')
    arq, chave = sys.argv[i + 1], sys.argv[i + 2]
    sys.dont_write_bytecode = True
    sys.path.insert(0, os.path.dirname(os.path.abspath(arq)))
    import retoque
    RETOQUE = json.load(open(arq))['recortes'][chave]

I = np.asarray(Image.open(orig).convert('RGB')).astype(np.float32)
H0, W0 = I.shape[:2]
d = np.load(dados)
k = W0 / 1024
e, ox, oy = float(d['e']), int(d['ox']), int(d['oy'])

# 1. alfa na resolução da foto
A = np.asarray(Image.fromarray(d['alfa'].astype(np.float32), 'F').resize((W0, H0), Image.BICUBIC))
A = np.clip(A, 0, 1).astype(np.float32)
A[A < .004] = 0
A[A > .996] = 1

# fundo da foto, por linha (as fotos têm um branco quase uniforme; a 05 tem um véu azulado em degradê)
Bl = ndi.gaussian_filter1d(np.median(I[:, :160], 1), 20, axis=0, mode='nearest')
Br = ndi.gaussian_filter1d(np.median(I[:, -160:], 1), 20, axis=0, mode='nearest')
xs = np.linspace(0, 1, W0, dtype=np.float32)[None, :, None]
B = (Bl[:, None, :] * (1 - xs) + Br[:, None, :] * xs).astype(np.float32)

# cor da borda limpa do fundo: dentro vale a foto; na borda, (I − (1 − a)·B) / a, puxada para a cor de dentro onde a é baixo
solido = ndi.binary_erosion(A >= 1, iterations=2)
idx = ndi.distance_transform_edt(~solido, return_distances=False, return_indices=True)
F = I[idx[0], idx[1]]
del idx
F = np.stack([ndi.gaussian_filter(F[..., c], 1.5) for c in range(3)], -1)
borda = (A > 0) & (A < 1)
aa = np.maximum(A, .02)[..., None]
C = (I - (1 - aa) * B) / aa
p = np.clip(A / .6, 0, 1)[..., None]
C = np.where(borda[..., None], p * C + (1 - p) * F, I)
C = np.clip(C, 0, 255)
del F, B
P = C * A[..., None]  # pré-multiplicado
del C


def sombra(alfa, Hc, y_sola):
    """Sombra de chão no quadro de saída: contato por coluna sob cada sola e penumbra larga sob a base."""
    h, w = alfa.shape
    zona0 = int(y_sola - .045 * Hc)
    yy = np.arange(h, dtype=np.float32)[:, None]
    # fim da sola, por coluna, com fração de pixel: última linha com alfa > .5 na faixa dos pés
    faixa = alfa[zona0:int(y_sola + .01 * Hc)]
    tem = (faixa > .5).any(0)
    ult = faixa.shape[0] - 1 - np.argmax((faixa > .5)[::-1], 0)
    # fração: quanto da linha seguinte ainda é sola
    prox = np.clip(ult + 1, 0, faixa.shape[0] - 1)
    frac = faixa[prox, np.arange(w)]
    ys = zona0 + ult + .5 + np.clip(frac, 0, 1)
    ys = np.where(tem, ys, np.nan)
    # só conta como pé o que chega perto do chão (barra de calça larga que não encosta fica sem contato)
    pe = tem & (ys > y_sola - .02 * Hc)
    rot, n = ndi.label(pe)
    contato = np.zeros(w, np.float32)
    piso = np.full(w, np.nan, np.float32)
    pes = []
    for i in range(1, n + 1):
        c = np.where(rot == i)[0]
        if c.size < .01 * Hc:
            continue
        chao = np.percentile(ys[c], 92)
        sobe = np.clip(chao - ys[c], 0, None)
        contato[c] = np.exp(-sobe / (PONTA_ERGUE * Hc))
        piso[c] = ys[c]
        pes.append(c)
    S = np.zeros((h, w), np.float32)
    if not pes:
        return S
    # contato: cada coluna escurece logo abaixo da sola (e um fio acima, escondido sob a borda), com queda exponencial
    col = np.where(np.isnan(piso), 0, piso)
    dy = yy - col[None, :]
    perfil = np.where(dy >= 0, np.exp(-np.clip(dy, 0, None) / (CONTATO_DESCE * Hc)), np.exp(np.clip(dy, None, 0) / (CONTATO_SOBE * Hc)))
    Sc = perfil * contato[None, :] * (~np.isnan(piso))[None, :]
    Sc = ndi.gaussian_filter1d(Sc, CONTATO_LADO * Hc, axis=1)
    Sc = ndi.gaussian_filter1d(Sc, .0008 * Hc, axis=0)
    Sc = np.clip(Sc * CONTATO_MAX / max(Sc.max(), 1e-6), 0, CONTATO_MAX)
    # penumbra: elipse gaussiana achatada sob a base inteira (do pé mais à esquerda ao mais à direita)
    x0, x1 = min(c[0] for c in pes), max(c[-1] for c in pes)
    base = x1 - x0
    cx = (x0 + x1) / 2
    rx = base / 2 * (1 + PENUMBRA_LADO) + PENUMBRA_FOLGA * Hc
    chao = np.nanpercentile(piso, 85)
    cy = chao - PENUMBRA_RECUO * Hc
    ry = PENUMBRA_ALTA * Hc
    xx = np.arange(w, dtype=np.float32)[None, :]
    r2 = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    Sp = PENUMBRA_MAX * np.exp(-2.2 * r2)
    S = 1 - (1 - Sc) * (1 - Sp)
    return S.astype(np.float32)


for Wout in LARGURAS:
    m = Wout / 1024
    Hout = round(Wout * 1.5)
    sc = m * e / k
    tam = (round(W0 * sc), round(H0 * sc))
    px, py = round(m * ox), round(m * oy)
    tela = np.zeros((Hout, Wout, 4), np.float32)
    for c in range(4):
        canal = P[..., c] if c < 3 else A * 255
        im = Image.fromarray(np.ascontiguousarray(canal), 'F').resize(tam, Image.LANCZOS)
        folha = Image.new('F', (Wout, Hout), 0)
        folha.paste(im, (px, py))
        tela[..., c] = np.asarray(folha)
    tela = np.clip(tela, 0, None)
    tela[..., 3] = np.clip(tela[..., 3], 0, 255)
    tela[..., :3] = np.minimum(tela[..., :3], tela[..., 3:4])  # pré-multiplicado não passa do alfa
    if RETOQUE:
        # o retoque trabalha na cor sem o alfa (como no WebP) e só pinta onde o corpo tem alfa (>= 8). Debaixo do alfa
        # zero vai a cor do pixel de corpo mais perto: a mediana das caixas e a máscara medem a peça, não o preto do
        # fundo (o preenchimento nem olha para lá: retoque.preencher com alfa)
        a8 = tela[..., 3:4] / 255
        cor = tela[..., :3] / np.maximum(a8, 1e-4)
        alfa = np.round(tela[..., 3]).astype(np.uint8)
        fora = alfa < 8
        idx = ndi.distance_transform_edt(fora, return_distances=False, return_indices=True)
        cor[fora] = cor[idx[0], idx[1]][fora]
        del idx
        antes = cor.copy()
        for op in RETOQUE:
            if 'restaura' in op:
                # devolve a foto como era num retângulo, com a borda em pena: o que a caixa de cima apagou junto com a
                # marca e precisa ficar (o zíper que cruza as letras do peito)
                x0, y0, x1, y1 = op['restaura']
                R = np.zeros(alfa.shape, np.float32)
                R[int(y0 * Hout / 100):int(np.ceil(y1 * Hout / 100)), int(x0 * Wout / 100):int(np.ceil(x1 * Wout / 100))] = 1
                R = ndi.gaussian_filter(R, max(.6, op.get('pena', .1) * Wout / 100))[..., None]
                cor = cor * (1 - R) + antes * R
                continue
            M = retoque.mascara(cor, op, alfa)
            if M.any():
                cor = retoque.preencher(cor, M, op, alfa)
        tela[..., :3] = np.clip(cor, 0, 255) * a8
    a_corpo = tela[..., 3] / 255
    Hc = (SOLA - TOPO) * Hout
    S = sombra(a_corpo, Hc, SOLA * Hout)
    # sombra por baixo do corpo
    a_s = S * (1 - a_corpo)
    tela[..., :3] += a_s[..., None] * COR_SOMBRA
    tela[..., 3] += a_s * 255
    a = np.clip(tela[..., 3], 0, 255)
    rgb = tela[..., :3] / np.maximum(a[..., None] / 255, 1e-4)
    png = f'{out}-{Wout}.png'
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a]).round().astype(np.uint8), 'RGBA').save(png)
    if PREVIA:
        fundo = np.full((Hout, Wout, 3), 255, np.float32)
        comp = tela[..., :3] + fundo * (1 - a[..., None] / 255)
        Image.fromarray(np.clip(comp, 0, 255).round().astype(np.uint8)).save(f'{out}-{Wout}-previa.png')
    yy, xx = np.where(a > 127)
    print(f'{png}: {Wout}×{Hout}; escala da foto {sc:.4f}; cabeça {yy.min() / Hout:.4f}; sola {(np.where(a_corpo > .5)[0].max() + 1) / Hout:.4f}')
