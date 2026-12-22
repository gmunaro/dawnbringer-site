// node foto.mjs <pc|cel> : fotografa cada secao (terras uma a uma, luta em cada estado)
import { chromium, servidor } from "../abertura/comum.mjs";
const s = await servidor("C:/tmp/site-revamp/desenho"), b = await chromium(), n = process.argv[2] ?? "pc", [w, h, d] = n === "cel" ? [390, 744, 2] : [1440, 900, 1];
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(s.url + "/index.html?t=.9"); await p.evaluate(() => window.pronto);
const so = process.argv[3]?.split(",");
const tira = async (nome, sel) => { if (so && !so.includes(nome)) return; const e = p.locator(sel); await e.scrollIntoViewIfNeeded(); await e.screenshot({ path: `png/${n}_${nome}.png` }); };
for (const e of ["pede", "luta", "perdeu", "ganhou"]) { await p.evaluate((e) => (document.getElementById("luta").dataset.estado = e), e); await tira(e, "#luta"); }
for (let i = 0; i < 6; i++) { await p.evaluate((i) => { const t = document.querySelector(".trilho"); t.scrollLeft = i * t.clientWidth; }, i); await p.waitForTimeout(80); await tira("terra" + i, "#terras"); }
await tira("volta", "#volta"); await tira("fim", "#fim"); await tira("pe", ".pe"); process.exit(0);
