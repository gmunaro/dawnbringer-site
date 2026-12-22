// Toca na página um boneco do jogo (peças + animações do rig, de tools/art do jogo). Um <canvas> por boneco.
const curva = { linear: (f) => f, in: (f) => f ** 3, out: (f) => 1 - (1 - f) ** 3, back: (f) => 1 + 2.70158 * (f - 1) ** 3 + 1.70158 * (f - 1) ** 2, anticipate: (f) => 2.70158 * f ** 3 - 1.70158 * f * f };
const macia = (f) => f * f * (3 - 2 * f), mix = (a, b, f) => a + (b - a) * f;
function pose(trilha, t) {
  if (!trilha?.length) return [0, 0, 0, 1, 1];
  let i = 0; while (i < trilha.length - 1 && trilha[i + 1].t <= t) i++;
  const a = trilha[i], b = trilha[i + 1] ?? a, f = b === a ? 0 : (curva[b.e] ?? macia)(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  const A = [...(a.p ?? [0, 0]), a.r ?? 0, ...(a.s ?? [1, 1])], B = [...(b.p ?? [0, 0]), b.r ?? 0, ...(b.s ?? [1, 1])];
  return A.map((x, k) => mix(x, B[k], f));
}
/** Carrega o boneco `base`.json + folha e devolve {toca(nome), desenha(ms), parado()}. A caixa do canvas vale `L` unidades do rig, com os pés em (pe[0], pe[1]) dela. */
export async function boneco(canvas, base, { leve = false, L = 760, pe = [380, 700] } = {}) {
  const im = new Image(); im.src = base + (leve ? "_m.webp" : ".webp");
  const [r] = await Promise.all([fetch(base + ".json").then((x) => x.json()), im.decode()]);
  const g = canvas.getContext("2d"), por = Object.fromEntries(r.parts.map((p) => [p.id, p])), k = leve ? .5 : 1;
  const ordem = r.parts.filter((p) => p.src).sort((a, b) => a.z - b.z);
  let nome = "idle", t0 = null, t = 0, de = null;
  const matriz = (id, tr, mem) => {
    if (id && !por[id]) id = "";
    if (mem[id]) return mem[id];
    const p = por[id], piv = id ? p.pivot : r.feet, pai = id ? matriz(p.parent === "@" ? "" : p.parent, tr, mem) : null, pp = id ? (por[p.parent]?.pivot ?? r.feet) : [0, 0];
    let q = pose(tr[id || "root"], t); if (de) { const d = de[id]; if (d) q = q.map((x, i) => mix(d[i], x, macia(Math.min(1, t / .25)))); }
    ult[id] = q; const m = new DOMMatrix(pai ?? undefined).translate(piv[0] - pp[0] + q[0], piv[1] - pp[1] + q[1]).rotate(q[2]).scale(q[3], q[4]); return (mem[id] = m);
  };
  let ult = {};
  const desenha = (ms) => {
    t0 ??= ms; const a = r.anims[nome]; t = (ms - t0) / 1000;
    if (t >= a.length) { if (a.loop) { t0 += a.length * 1000; t %= a.length; de = null; } else { de = ult; nome = "idle"; t0 = ms; t = 0; } }
    const tam = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (canvas.width !== tam) canvas.width = canvas.height = tam;
    const e = tam / L, mem = {}; ult = {}; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tam, tam); g.imageSmoothingQuality = "high";
    const raiz = new DOMMatrix([e, 0, 0, e, (pe[0] - r.feet[0]) * e, (pe[1] - r.feet[1]) * e]);
    for (const p of ordem) { const m = raiz.multiply(matriz(p.id, r.anims[nome].tracks, mem)); g.setTransform(m); const [x, y, w, h] = p.src.map((v) => v * k); g.drawImage(im, x, y, w, h, p.box[0] - p.pivot[0], p.box[1] - p.pivot[1], p.src[2] / r.e, p.src[3] / r.e); }
  };
  return { desenha, toca(n) { if (r.anims[n]) { de = ult; nome = n; t0 = null; } }, get tocando() { return nome; } };
}
