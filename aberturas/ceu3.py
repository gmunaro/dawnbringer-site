# plate3: o eclipse no centro (x=960), maior, sem portal. Ceu e raios vem da pintura; o que o portal cobria
# (metade de baixo do anel, nevoa e agua) vem do proprio anel espelhado e do trecho esquerdo da pintura.
import cv2, numpy as np
W, H = 3840, 2160
p = cv2.imread("cena/plate2.webp").astype(np.float32) / 255
cv = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1); S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(ramp(x, a, b))
# centro e raio externo do anel na pintura (px de 3840): ajuste de circulo na borda dourada
hsv = cv2.cvtColor((p * 255).astype(np.uint8), cv2.COLOR_BGR2HSV); g = ((hsv[..., 0] > 12) & (hsv[..., 0] < 32) & (hsv[..., 1] > 70) & (hsv[..., 2] > 165)).astype(np.uint8)
g[:, :2560] = 0; g[:, 3340:] = 0; g[:440] = 0; g[860:] = 0; g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
pts = np.array([(x, np.where(g[:, x])[0][0]) for x in range(2620, 3300, 6) if g[:, x].any()], np.float64)
for _ in range(4):
    A = np.c_[2 * pts, np.ones(len(pts))]; sol = np.linalg.lstsq(A, (pts ** 2).sum(1), rcond=None)[0]; r = np.sqrt(sol[2] + sol[0] ** 2 + sol[1] ** 2)
    e = np.abs(np.hypot(pts[:, 0] - sol[0], pts[:, 1] - sol[1]) - r); pts = pts[e < max(6, np.percentile(e, 85))]
cx, cy = sol[:2]; print("anel", cx / 2, cy / 2, r / 2, len(pts))
EX, EY, K = 1920., 700., 1.42; R = r * K  # destino
X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); dx, dy = X - EX, Y - EY; D = np.hypot(dx, dy) / R; th = np.degrees(np.arctan2(-dy, dx))  # 90 = topo
pega = lambda x, y: cv2.remap(p, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
# 1. fundo: ceu e agua do lado esquerdo da pintura, espelhado no centro; horizonte da pintura em y=828*2
esq = pega(np.abs(dx) / 1.18 + 20, Y)
esq = esq * (1 - .0) ; esq2 = pega(1640 - np.abs(dx) / 1.18, Y); m = S(X, 1500, 2340)[..., None]; fundo = esq2 * (1 - m) + pega(np.clip(1640 - (dx) / 1.18, 0, 1660), Y) * m
esqd = pega(np.clip(800 + dx / 2.6, 10, 1545), Y); fundo = esqd
# 2. ceu em volta do eclipse, da pintura, so acima do anel
p[1:] = p[1:]; q_ = (p * 255).astype(np.uint8); mk = np.zeros((H, W), np.uint8); sx_, sy_ = int(cx + (2435 - EX) / K), int(cy + (315 - EY) / K); mk[sy_ - 34:sy_ + 34, sx_ - 26:sx_ + 26] = 255; p = cv2.inpaint(q_, mk, 7, cv2.INPAINT_TELEA).astype(np.float32) / 255  # sobra da torre
ceu = pega(cx + dx / K, cy + dy / K); wc = (1 - S(np.abs(dx), 760, 1240)) * (1 - S(dy, -.55 * R, .02 * R)); wd = 1 - S(D, 1.55, 2.6); w = (wc * wd)[..., None]
o = fundo * (1 - w) + ceu * w
# 3. anel completo: o arco bom (28 a 172 graus) estica ate o horizonte do disco e se espelha embaixo, sumindo
t = np.where(th >= 0, th, -th); t2 = 28 + t * (172 - 28) / 180; rr = D * r; an = pega(cx + rr * np.cos(np.radians(t2)), cy - rr * np.sin(np.radians(t2)))
forca = np.where(th >= 0, 1, 1 - S(-np.abs(np.abs(th) - 90) + 90, 6, 62)); forca = cv(forca.astype(np.float32), 6)
wa = S(D, .80, .86) * (1 - S(D, 1.015, 1.09)); wa = wa * forca
o = o * (1 - wa[..., None]) + an * wa[..., None]
# 4. miolo: escuro como o da pintura, sem o feixe do portal
mi = np.array([.105, .055, .062], np.float32) * (1 - .35 * S(dy / R, -.8, .8))[..., None] + np.array([.10, .035, .075], np.float32) * (np.exp(-((D - .93) / .16) ** 2) * .5)[..., None]
wm = (1 - S(D, .84, .885)); wm2 = (1 - S(D, .955, .985)) * (1 - forca); wm = np.maximum(wm, wm2)[..., None]; o = o * (1 - wm) + mi * wm
# fio de luz embaixo, onde o ouro some
fio = np.exp(-((D - .985) / .012) ** 2) * (1 - forca); o += fio[..., None] * np.array([.42, .34, .55], np.float32) * .55
o += (np.exp(-np.maximum(D - 1, 0) * 3.2) * (D > .985) * .10)[..., None] * np.array([.38, .42, .72], np.float32)
o = np.clip(o, 0, 1); print("eclipse em px de 1920:", EX / 2, EY / 2, R / 2)
cv2.imwrite("cena/plate3.webp", (o * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); cv2.imwrite("conf_p3.png", cv2.resize((o * 255).astype(np.uint8), (1440, 810), interpolation=cv2.INTER_AREA))
