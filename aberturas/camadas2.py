# Camadas em 3840x2160, da pintura ampliada (p2x.png). Mascaras SAM de 1280 refinadas pela propria pintura (filtro guiado)
# e cor de borda puxada de dentro da peca, para nao sobrar serrilhado nem halo. Numeros da cena seguem em px de 1920.
import cv2, numpy as np, json
M = "fonte/tools/art/title/masks/"; OUT = "cena/"; K = 2; EL = cv2.MORPH_ELLIPSE
o = cv2.imread("p2x.png").astype(np.float32) / 255; H, W = o.shape[:2]; assert (W, H) == (3840, 2160)
el = lambda r: cv2.getStructuringElement(EL, (2 * r + 1, 2 * r + 1))
def bruta(ns):
    k = np.zeros((720, 1280), np.uint8)
    for n in ns: k |= (cv2.imread(M + f"m_{n}.png", 0) > 127).astype(np.uint8) * 255
    k = cv2.morphologyEx(k, cv2.MORPH_CLOSE, el(1)); f = k.copy()
    cv2.floodFill(f, np.zeros((722, 1282), np.uint8), (1279, 0), 255); k |= cv2.bitwise_not(f)
    return cv2.GaussianBlur(cv2.resize(k, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255, (0, 0), 3.2)
def guiado(I, p, r, eps):
    """Filtro guiado colorido (He 2013): leva a borda da mascara para a borda da pintura."""
    b = lambda x: cv2.blur(x, (2 * r + 1, 2 * r + 1)); mI, mp = b(I), b(p); cov = b(I * p[..., None]) - mI * mp[..., None]
    S = np.empty(I.shape[:2] + (3, 3), np.float32)
    for i in range(3):
        for j in range(i, 3): S[..., i, j] = S[..., j, i] = b(I[..., i] * I[..., j]) - mI[..., i] * mI[..., j]
    S[..., range(3), range(3)] += eps; a = np.linalg.solve(S, cov[..., None])[..., 0]
    return np.clip((b(a) * I).sum(-1) + b(mp - (a * mI).sum(-1)), 0, 1)
def alfa(k, x0, y0, x1, y1):
    a = np.zeros((H, W), np.float32); s = np.s_[y0:y1, x0:x1]; m = (k[s] > .5).astype(np.float32); g = guiado(o[s], m, 9, 2e-4)
    dentro = cv2.erode(m, el(7)) > 0; fora = cv2.dilate(m, el(6)) == 0
    g = np.clip((g - .28) / .5, 0, 1); g[dentro] = 1; g[fora] = 0; g = np.maximum(g, 0); a[s] = cv2.GaussianBlur(g, (0, 0), .7); return a
def cor(a, box):
    """Cor da peca na borda: a do pixel cheio mais proximo, para a borda nao carregar o ceu de tras."""
    x0, y0, x1, y1 = box; s = np.s_[y0:y1, x0:x1]; c, al = o[s].copy(), a[s]; cheio = cv2.erode((al > .97).astype(np.uint8), el(2))
    _, lab = cv2.distanceTransformWithLabels(1 - cheio, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(cheio > 0); idx = np.zeros(lab.max() + 1, np.int64); idx[lab[ys, xs]] = np.arange(len(ys)); q = idx[lab]
    e = cv2.GaussianBlur(c[ys[q], xs[q]], (0, 0), 1.2); w = np.clip((al - .55) / .42, 0, 1)[..., None]; w[cheio > 0] = 1
    return c * w + e * (1 - w)
def vao(a):
    """Ceu entre as pernas do cacador."""
    y0, y1, x0, x1 = 655 * K, 814 * K, 262 * K, 400 * K; r = cv2.GaussianBlur(o[y0:y1, x0:x1], (0, 0), 2); b, g, v = r[..., 0], r[..., 1], r[..., 2]
    h = ((b > g * 1.18) & (b > .17) & (v > g * 1.02) & (b > v * .72)).astype(np.uint8); h = cv2.morphologyEx(h, cv2.MORPH_OPEN, el(4)); n, l, st, _ = cv2.connectedComponentsWithStats(h); z = np.zeros_like(h)
    for i in range(1, n):
        if st[i][4] > 1000: z[l == i] = 1
    z = cv2.morphologyEx(z, cv2.MORPH_CLOSE, el(5)); a[y0:y1, x0:x1] *= 1 - cv2.GaussianBlur(cv2.dilate(z, el(1)).astype(np.float32), (0, 0), 1.3); return a
old = json.load(open(OUT + "cena.json"))
def grava(nome, a, rect, q=93):
    """rect em px de 1920, como na cena; passa da pintura para a esquerda e para baixo com copia da borda."""
    x, y, w, h = [v * K for v in rect]; x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    c = cor(a, (x0, y0, x1, y1)); im = np.dstack([c, a[y0:y1, x0:x1]])
    if nome.startswith("near"):
        im[225:280, 90:158, 3] = 0; pol = np.ones(im.shape[:2], np.float32)
        cv2.fillPoly(pol, [np.array([(1062, 508), (1044, 516), (1024, 530), (1030, 546), (1010, 562), (1016, 580), (996, 598), (1062, 604)])], 0, cv2.LINE_AA); im[..., 3] *= cv2.GaussianBlur(pol, (0, 0), 1)
    im = cv2.copyMakeBorder(im, y0 - y, y + h - y1, x0 - x, x + w - x1, cv2.BORDER_REPLICATE); im = (im * 255 + .5).astype(np.uint8)
    cv2.imwrite(OUT + nome + ".png", im); cv2.imwrite(OUT + nome + ".webp", im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(nome, im.shape)
P = ["knight", "cape", "crag", "lantern"]
near = bruta(P + ["mace"]); a = vao(alfa(near, 0, 1000, 1500, H)); a[2070:, :1330] = np.maximum(a[2070:, :1330], (near[2070:, :1330] > .5)); np.save("a_near.npy", a)
grava("near", a, old["near"])
ilha = alfa(bruta(P), 0, 1000, 1500, H); ilha[2070:, :1330] = np.maximum(ilha[2070:, :1330], (near[2070:, :1330] > .5)); vao(ilha)  # C: a pedra vira ilha, sem a maca
yy = np.arange(H) / K - 514; borda = np.interp(yy, [300, 338, 352, 372, 385, 418, 430, 470, 520, 566], [215, 176, 150, 141, 112, 100, 78, 62, 40, 30]) + 1.5 * np.sin(yy * .31) + 1.2 * np.sin(yy * .13); borda[yy < 268] = -99
ilha *= np.clip((np.arange(W)[None] / K + 24 - borda[:, None]) / 1.6, 0, 1).astype(np.float32); grava("near_ilha", ilha, old["near"])
esp = bruta(P + ["mace", "sword_water"]); grava("near_esp", vao(alfa(esp, 0, 1000, 1500, H)), old["near"])
MID = ["portal", "cathedral_left", "towers_right", "pier", "arch_water", "ruins_right"]
hsv = cv2.cvtColor(cv2.resize((o * 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2HSV)
ring = cv2.dilate(cv2.imread(M + "m_portal.png", 0), np.ones((15, 15), np.uint8)) > 127; ecl = cv2.imread(M + "m_eclipse.png", 0) > 127
ouro = ((hsv[..., 0] > 10) & (hsv[..., 0] < 34) & (hsv[..., 1] > 70) & (hsv[..., 2] > 150) & ring & ~ecl).astype(np.uint8) * 255
cris = cv2.resize(cv2.dilate(ouro, np.ones((5, 5), np.uint8)), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
# anel do portal: o trecho coberto pelo feixe (placa lisa com degrau) vira a pedra vizinha, girada no plano do portal
o0 = o.copy(); fc = old["face"]; CX, CY = (fc["rect"][0] + fc["c"][0]) * K, (fc["rect"][1] + fc["c"][1]) * K; AX, AY = fc["ax"][0] * K, fc["ax"][1] * K; an = np.deg2rad(fc["ang"]); ca, sa = np.cos(an), np.sin(an)
def disco(x, y): dx, dy = x - CX, y - CY; return (ca * dx + sa * dy) / AX, (-sa * dx + ca * dy) / AY
def anel(x, y): u, v = disco(x, y); return np.hypot(u, v), np.arctan2(v, u)
X0, Y0, X1, Y1 = 2900, 1000, 3200, 1400; gx, gy = np.meshgrid(np.arange(X0, X1, dtype=np.float32), np.arange(Y0, Y1, dtype=np.float32)); R, F = anel(gx, gy)
fa0, fb0 = anel(3035., 1082.)[1], anel(3050., 1312.)[1]; lar = (fb0 - fa0 + np.pi) % (2 * np.pi) - np.pi; T = np.clip(((F - fa0 + np.pi) % (2 * np.pi) - np.pi) / lar, -9, 9)
am = alfa(np.maximum(bruta(MID), cris), 1200, 560, W, 1760); ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
def ponto(r, f): u, v = r * np.cos(f) * AX, r * np.sin(f) * AY; return (CX + ca * u - sa * v).astype(np.float32), (CY + sa * u + ca * v).astype(np.float32)
rs = np.linspace(1, 1.7, 700, dtype=np.float32)
def fora_r(f):  # raio em que a pedra acaba nesse angulo
    x, y = ponto(rs, np.full_like(rs, f)); a_ = cv2.remap(am, x[None], y[None], cv2.INTER_LINEAR)[0]; k = np.where(a_ < .5)[0]; return rs[k[0]] if len(k) else rs[-1]
ts = np.linspace(-.2, 1.2, 141); src = np.array([fora_r(fa0 + lar * (x + 1)) for x in ts]); src = np.convolve(np.pad(src, 6, "edge"), np.ones(13) / 13, "valid")
topo, pe = np.median([fora_r(fa0 - lar * x) for x in (.02, .05, .08)]), np.median([fora_r(fb0 + lar * x) for x in (.02, .05, .08)]); print("raios", topo, pe, src.min(), src.max())
Tc = np.clip(T, -.2, 1.2); alvo = topo + (pe - topo) * np.clip(Tc, 0, 1) + .012 * np.sin(Tc * 17); RS = np.where(R > 1, 1 + (R - 1) * (np.interp(Tc, ts, src) - 1) / (alvo - 1), R).astype(np.float32)
mx, my = ponto(RS, F + lar); fonte = cv2.remap(o0, mx, my, cv2.INTER_CUBIC)
# mesma luz da pedra de cima e da de baixo, com o feixe como veu
an2 = cv2.remap(am, mx, my, cv2.INTER_LINEAR); lum = fonte.mean(-1); cheio = (an2 > .95) & (R > 1.03); br = np.clip((Tc + .2) / 1.4 * 28, 0, 27).astype(int)
med = np.array([np.median(lum[cheio & (br == q)]) if (cheio & (br == q)).any() else .25 for q in range(28)]); med = np.convolve(np.pad(med, 3, "edge"), np.ones(7) / 7, "valid")
fonte = np.clip(fonte * (.27 / np.interp(Tc, np.linspace(-.2, 1.2, 28), med))[..., None], 0, 1)
PW = ramp(T, -.03, .08) * (1 - ramp(T, .84, 1.04)) * ramp(R, .93, .985) * (1 - ramp(R, 1.55, 1.65))
veu = np.array([.62, .30, .40], np.float32); k = (.40 * (1 - ramp(T, .0, .9)) + .04)[..., None]; fonte = fonte * (1 - k) + veu * k
def conserta(a):
    s = np.s_[Y0:Y1, X0:X1]; an2 = cv2.remap(a, mx, my, cv2.INTER_LINEAR); a[s] = a[s] * (1 - PW) + an2 * PW; return a
o[Y0:Y1, X0:X1] = o[Y0:Y1, X0:X1] * (1 - PW[..., None]) + fonte * PW[..., None]
# tracos brancos soltos na borda das torres
s_ = np.s_[600:1660, 3080:W]; q8 = (o[s_] * 255).astype(np.uint8); dif = q8.min(-1).astype(np.int16) - cv2.medianBlur(q8, 41).min(-1); br_ = cv2.dilate(((dif > 38) & (q8.min(-1) > 105)).astype(np.uint8), el(3)); br_[930:] = 0
o[s_] = cv2.inpaint(q8, br_, 7, cv2.INPAINT_TELEA).astype(np.float32) / 255
grava("mid2", conserta(alfa(np.maximum(bruta(MID), cris), 1200, 560, W, 1760)), old["mid"], 92)
grava("mid", conserta(alfa(np.maximum(bruta(MID + ["lamp_post", "bell"]), cris), 1200, 560, W, 1760)), old["mid"], 92)
# meio limpo: sem sobra de contorno ao lado do anel, e as ruinas da direita somem na nevoa (sem o arco cortado na borda)
for nm in ("mid2", "mid"):
    m_ = cv2.imread(OUT + nm + ".png", -1); a_ = m_[..., 3].astype(np.float32)
    f_ = np.ones(a_.shape, np.float32); cv2.fillPoly(f_, [np.array([(1727, 345), (1741, 375), (1757, 403), (1770, 430), (1783, 458), (1792, 480), (1830, 480), (1830, 400), (1790, 340)])], 0, cv2.LINE_AA)
    yy_ = np.arange(a_.shape[0], dtype=np.float32)[:, None]; xx_ = np.arange(a_.shape[1], dtype=np.float32)[None]; f_ *= 1 - ramp(yy_, 860, 965) * ramp(xx_, 2110, 2160)
    m_[..., 3] = np.clip(a_ * cv2.GaussianBlur(f_, (0, 0), .8), 0, 255).astype(np.uint8); cv2.imwrite(OUT + nm + ".png", m_); cv2.imwrite(OUT + nm + ".webp", m_, [cv2.IMWRITE_WEBP_QUALITY, 92])
m3 = cv2.imread(OUT + "mid2.png", -1).astype(np.float32); m3[..., 3] *= np.clip((np.arange(m3.shape[1]) / K + old["mid"][0] - 800) / 170, 0, 1)[None]  # B: sem o viaduto atras das pernas
cv2.imwrite(OUT + "mid3.webp", m3.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
m4 = cv2.imread(OUT + "mid2.png", -1); cx_, cy_ = (1209 - old["mid"][0]) * K, (550 - old["mid"][1]) * K; w4 = np.zeros(m4.shape[:2], np.uint8); cv2.ellipse(w4, (cx_, cy_), (62, 66), 0, 0, 360, 255, -1)
f4 = cv2.seamlessClone(np.roll(m4[..., :3], -170, 0), m4[..., :3].copy(), w4, (int(cx_), int(cy_)), cv2.NORMAL_CLONE); m4[..., :3] = f4; cv2.imwrite(OUT + "mid4.webp", m4, [cv2.IMWRITE_WEBP_QUALITY, 92])  # celular: sem o cristal atras do chapeu
# portal: luz baixa parada + detalhe que gira
x, y, w, h = [v * K for v in old["face"]["rect"]]; reg = o[y:y + h, x:x + w]; lo = cv2.GaussianBlur(reg, (0, 0), 15)
fa = cv2.imread(OUT + "face_lo.png", -1)[..., 3]; fa = cv2.GaussianBlur(cv2.resize(fa, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 1.6)
cv2.imwrite(OUT + "face_lo.webp", np.dstack([(lo * 255 + .5).astype(np.uint8), fa]), [cv2.IMWRITE_WEBP_QUALITY, 92])
cv2.imwrite(OUT + "face_detail.webp", (np.clip((reg - lo) * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 93])
# placas: fora das pecas, a pintura ampliada; sob elas, o preenchimento ja feito
for n in ("plate", "plate2"):
    v = cv2.resize(cv2.imread(OUT + n + ".png"), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; base = cv2.imread(OUT + n + ".png").astype(np.float32) / 255
    orig = cv2.resize(o0, (1920, 1080), interpolation=cv2.INTER_AREA); igual = (np.abs(cv2.GaussianBlur(base, (0, 0), 3) - cv2.GaussianBlur(orig, (0, 0), 3)).max(-1) < .02).astype(np.uint8)
    if n == "plate2": igual[620:820, 662:810] = 0
    igual = cv2.erode(cv2.morphologyEx(igual, cv2.MORPH_OPEN, el(4)), el(3)); m = cv2.GaussianBlur(cv2.resize(igual, (W, H)).astype(np.float32), (0, 0), 6)[..., None]
    fim = v * (1 - m) + o0 * m
    if n == "plate2": mm = cv2.GaussianBlur(((np.arange(W)[None] > 3420) & (np.arange(H)[:, None] > 1600)).astype(np.float32), (0, 0), 14)[..., None]; nv = cv2.GaussianBlur(fim[:, 3150:3280].mean(1, keepdims=True).repeat(W, 1), (0, 0), 9); m9 = np.zeros((H, W), np.float32); cv2.fillPoly(m9, [np.array([(3230, 1720), (3230, 1610), (3330, 1530), (3440, 1350), (W, 1350), (W, 1720)])], 1); m9 = cv2.GaussianBlur(m9, (0, 0), 24); m9 *= 1 - ramp(np.arange(H, dtype=np.float32)[:, None], 1646, 1656); m9 = m9[..., None]; fim = fim * (1 - m9) + nv * m9; fim = fim * (1 - mm) + fim[:, 3400 - np.abs(np.arange(W) - 3400)] * mm
    cv2.imwrite(OUT + n + ".webp", ((fim) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])

# D: moldura de ruinas para o eclipse centrado. Viaduto a esquerda, torres a direita, no espaco de 1920x592 a partir de y=298
m2 = cv2.imread(OUT + "mid2.png", -1); h2 = m2.shape[0]; d = np.zeros((h2, W, 4), np.uint8); X_ = old["mid"][0] * K
b1 = m2[:, 1580 - X_:2020 - X_].copy(); b1[..., 3] = (b1[..., 3] * (1 - ramp(np.arange(b1.shape[1]), 350, 392))[None]).astype(np.uint8); d[:, 0:b1.shape[1]] = b1
b2 = m2[:, 3160 - X_:W - X_].copy(); b2[..., 3] = (b2[..., 3] * ramp(np.arange(b2.shape[1]), 0, 6)[None]).astype(np.uint8); d[:, W - b2.shape[1]:] = b2
cv2.imwrite(OUT + "mid_d.webp", d, [cv2.IMWRITE_WEBP_QUALITY, 92]); cv2.imwrite(OUT + "mid_d.png", d)
