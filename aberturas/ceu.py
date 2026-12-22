# plate2: a placa sem o cacador, para composicoes que o mudam de lugar. Depois, tudo em webp.
import cv2, numpy as np
p = cv2.imread("cena/plate.png").astype(np.float32); H, W = p.shape[:2]; o = p.copy()
hor = 828
g = np.median(np.concatenate([p[:, 570:650], p[:, 2:30]], 1), 1)
gs = cv2.GaussianBlur(g.reshape(H, 1, 3), (0, 0), sigmaX=.1, sigmaY=7).reshape(H, 3)
n = np.repeat(gs[:, None], 760, 1)
# nuvens do ceu de verdade, espelhadas
src = p[40:440, 640:1160]; hf = src - cv2.GaussianBlur(src, (0, 0), 60); hf = cv2.resize(hf[:, ::-1], (760, 400))
f = np.clip(np.minimum(np.arange(400) / 80, (400 - np.arange(400)) / 160), 0, 1)[:, None, None]
n[400:800] += hf * f * 1.5
# cidade ao longe, repetida e espelhada
far = np.clip(p[690:hor + 4, 470:655] - gs[690:hor + 4, None], -3, 45)
w = np.clip(np.minimum(np.arange(185) / 25, (185 - np.arange(185)) / 25), 0, 1)[None, :, None] * np.clip(np.arange(142) / 25, 0, 1)[:, None, None]
for x, fl in ((470, 0), (215, 0), (-70, 1)):
    q = (far[:, ::-1] if fl else far) * w; a = max(0, -x)
    n[690:hor + 4, max(x, 0):x + 185] += q[:, a:] * (1 if x == 470 else .6)
n[hor:] = p[hor:, 700:1460][:, ::-1]
A = np.zeros((H, W), np.float32); A[470:, :600] = 1; A = cv2.GaussianBlur(A, (0, 0), 28); A[hor:] = 0
B = np.zeros((H, W), np.float32); B[hor:, :690] = 1; B = cv2.GaussianBlur(B, (0, 0), 14); B[:hor] = 0
m = np.maximum(A, B)[:, :760, None]; o[:, :760] = p[:, :760] * (1 - m) + n * m
o = np.clip(o, 0, 255).astype(np.uint8)
# sobras do poste do sino (gancho e corrente)
c = o[630:812, 672:800]; g = c.min(2).astype(np.int16); mk = ((cv2.medianBlur(c, 31).min(2).astype(np.int16) - g) > 7).astype(np.uint8)
o[630:812, 672:800] = cv2.inpaint(c, cv2.dilate(mk, np.ones((7, 7), np.uint8)), 5, cv2.INPAINT_TELEA)
cv2.imwrite("cena/plate2.png", o)
