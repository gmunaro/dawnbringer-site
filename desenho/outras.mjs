// node outras.mjs : pagina inteira de hoje e do PR 22, PC e celular
import { chromium, servidor } from "../abertura/comum.mjs";
const b = await chromium();
for (const [n, r] of [["hoje", "C:/tmp/site-revamp/hoje_site"], ["pr22", "C:/tmp/site-revamp/pagina"]]) { const s = await servidor(r);
  for (const [t, w, h, d] of [["pc", 1440, 900, 1], ["cel", 390, 744, 2]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d, ...(t === "cel" ? { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/161.0.0.0 Mobile Safari/537.36" } : {}) }); await p.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
    await p.goto(s.url + "/", { waitUntil: "load" }); const H = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < H; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    await p.screenshot({ path: `png/${n}_${t}.png`, fullPage: true }); console.log(n, t, H); await p.close();
  } }
process.exit(0);
