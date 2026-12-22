import { boneco } from "./boneco.js";
const q = new URLSearchParams(location.search), fixo = q.get("t"), calmo = matchMedia("(prefers-reduced-motion:reduce)");
const fone = innerWidth <= 760, cenas = [...document.querySelectorAll(".cena")].map((el) => ({ el, vis: false }));

// o tempo de cada terra, como no jogo: po, chuva, brasas, poeira de luz, nevoa
const CLIMA = {
  po: { n: 60, cor: "236,206,150", r: [1, 2.6], vx: [-16, -5], vy: [4, 14], a: .55 },
  luz: { n: 46, cor: "255,214,130", r: [1, 2.8], vx: [-5, 5], vy: [-14, -4], a: .6 },
  brasa: { n: 80, cor: "255,140,60", r: [1, 3], vx: [-10, 22], vy: [-70, -22], a: .8 },
  chuva: { n: 130, cor: "170,180,240", r: [.8, 1.4], vx: [-70, -60], vy: [620, 860], a: .26, risco: 22 },
  nevoa: { n: 14, cor: "120,160,160", r: [90, 200], vx: [-12, -4], vy: [-1, 1], a: .07 },
};
const sorte = (i) => { const x = Math.sin(i * 91.17) * 43758.5453; return x - Math.floor(x); }, entre = ([a, b], f) => a + (b - a) * f, volta = (x, n) => ((x % n) + n) % n;
function clima(c, nome, t) {
  const k = CLIMA[nome], d = Math.min(devicePixelRatio || 1, 1.5), W = c.clientWidth, H = c.clientHeight, g = c.getContext("2d");
  if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  for (let i = 0; i < k.n * (W < 760 ? .5 : 1); i++) {
    const r = entre(k.r, sorte(i)), M = r + 30, x = volta(sorte(i + 200) * W + entre(k.vx, sorte(i + 400)) * t + (k.risco ? 0 : 12 * Math.sin(t * .6 + i)), W + 2 * M) - M, y = volta(sorte(i + 600) * H + entre(k.vy, sorte(i + 800)) * t, H + 2 * M) - M;
    const a = k.a * (.45 + .55 * sorte(i + 900)) * (k.risco || nome === "nevoa" ? 1 : .6 + .4 * Math.sin(t * 1.7 + i * 2.3));
    if (k.risco) { g.strokeStyle = `rgba(${k.cor},${a})`; g.lineWidth = r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - k.risco); g.stroke(); }
    else { const l = g.createRadialGradient(x, y, 0, x, y, r * 2.6); l.addColorStop(0, `rgba(${k.cor},${a})`); l.addColorStop(1, `rgba(${k.cor},0)`); g.fillStyle = l; g.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2); }
  }
}

const liga = async (s) => {
  if (s.ligada) return s.ligada;
  const c = s.el.querySelector("canvas.boneco");
  s.ligada = c ? boneco(c, "chefes/" + c.dataset.chefe, { leve: fone }).then((z) => { s.z = z; if (fixo === null && !calmo.matches) z.toca("entrance"); quadro(s, +(fixo ?? 0) * 1000); }) : Promise.resolve();
  return s.ligada;
};
function quadro(s, ms) { s.z?.desenha(ms); const c = s.el.querySelector("canvas.clima"); if (c) clima(c, s.el.dataset.clima, ms / 1000 + 20); }
function roda(ms) { for (const s of cenas) if (s.vis) quadro(s, ms); if (!calmo.matches) requestAnimationFrame(roda); }

if (fixo !== null) window.pronto = Promise.all(cenas.map(liga)).then(() => cenas.forEach((s) => quadro(s, fixo * 1000)));
else {
  new IntersectionObserver((es) => es.forEach((e) => { const s = cenas.find((x) => x.el === e.target); s.vis = e.isIntersecting; if (s.vis) liga(s); }), { rootMargin: "200px" }).observe;
  const o = new IntersectionObserver((es) => es.forEach((e) => { const s = cenas.find((x) => x.el === e.target); s.vis = e.isIntersecting; if (s.vis) liga(s); }));
  cenas.forEach((s) => o.observe(s.el)); requestAnimationFrame(roda);
}

const trilho = document.querySelector(".trilho"), nomes = [...document.querySelectorAll(".lugares button")];
const marca = () => { const i = Math.round(trilho.scrollLeft / trilho.clientWidth); nomes.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); };
nomes.forEach((b, i) => b.addEventListener("click", () => trilho.scrollTo({ left: i * trilho.clientWidth, behavior: calmo.matches ? "auto" : "smooth" })));
trilho.addEventListener("scroll", marca, { passive: true }); trilho.scrollLeft = +(q.get("terra") ?? 0) * trilho.clientWidth; marca();
if (q.get("estado")) document.getElementById("luta").dataset.estado = q.get("estado");
