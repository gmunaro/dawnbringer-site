// a luta do PR 22 em andamento e perdida, para o júri comparar com o mesmo material
import { chromium, servidor } from "../abertura/comum.mjs";
const s = await servidor("C:/tmp/site-revamp/pagina"), b = await chromium();
await Promise.all([["pc", 1440, 900, 1], ["cel", 390, 744, 2]].map(async ([t, w, h, d]) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); await p.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
  await p.goto(s.url + "/"); await p.locator("#fight button:visible").filter({ hasText: /Fight/ }).first().click(); await p.waitForTimeout(3500); await p.screenshot({ path: `png/pr22_${t}_luta.png` });
  await p.waitForTimeout(7000); await p.screenshot({ path: `png/pr22_${t}_perdeu.png` }); console.log(t, await p.evaluate(() => document.getElementById("fight").dataset.state));
})); process.exit(0);
