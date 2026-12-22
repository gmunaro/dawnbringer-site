// node itens.mjs : os itens da luta, da arte vetorial do jogo, sem a mão; e as moedas. Grava img/itens/<id>.png (itens.py recorta)
import { chromium } from "../abertura/comum.mjs"; import { readFileSync } from "node:fs";
const b = await chromium(), D = "C:/tmp/site-revamp/arte/itens/";
await Promise.all(["riveted_gauntlet", "ashen_warplate", "emberbrand", "hangmans_hood", "ashen_lung", "grave_iron_mace", "coins"].map(async (n) => {
  const p = await b.newPage({ viewport: { width: 1800, height: 1800 } });
  await p.setContent(`<style>body{margin:0}svg{width:1800px;height:1800px;display:block}</style>` + readFileSync(D + n + ".svg", "utf8").replace(/^<\?xml.*?\?>/, ""));
  await p.evaluate(() => { const m = document.querySelector("svg>#m"); if (m && document.querySelector("svg>#f")) m.remove(); document.querySelectorAll('[data-tint="skin"]').forEach((e) => e.remove()); });
  await p.screenshot({ path: `img/itens/${n}.png`, omitBackground: true }); }));
process.exit(0);
