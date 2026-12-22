// node pecas.mjs <ids> : cada chefe vira uma folha .webp (as pecas do boneco, ja iluminadas) e um .json (peca -> recorte, pivo, animacoes)
import { chromium } from "../abertura/comum.mjs"; import fs from "node:fs"; import { spawnSync } from "node:child_process";
const R = "C:/tmp/site-revamp/arte/svg/game/assets/svg/chars/", E = 2; // pontos por unidade: 1280 px de altura de corpo
const ids = process.argv[2].split(","), b = await chromium(), p = await b.newPage({ viewport: { width: 1400, height: 1400 } });
for (const id of ids) {
  const D = R + "boss_the_" + id + "/", r = JSON.parse(fs.readFileSync(D + "rig.json")), an = JSON.parse(fs.readFileSync(D + "anims.json")), out = `chefes/_${id}`; fs.mkdirSync(out, { recursive: true });
  for (const q of r.parts.filter((q) => q.file && q.id !== "shadow")) {
    const [, , w, h] = q.box; await p.setViewportSize({ width: Math.ceil(w * E), height: Math.ceil(h * E) });
    await p.setContent(`<body style="margin:0;background:transparent"><img style="display:block;width:${w * E}px;height:${h * E}px" src="data:image/svg+xml;base64,${fs.readFileSync(D + q.file).toString("base64")}">`, { waitUntil: "load" }); await p.screenshot({ path: `${out}/${q.id}.png`, omitBackground: true });
  }
  fs.writeFileSync(`${out}/rig.json`, JSON.stringify({ feet: r.feet, parts: r.parts.filter((q) => q.id !== "shadow").map(({ id, parent, pivot, box, z, file }) => ({ id, parent, pivot, box: file ? box : null, z })), anims: Object.fromEntries(["idle", "entrance", "attack"].map((k) => [k, an.anims[k]])) }));
}
await b.close();
const x = spawnSync("python", ["folha_pecas.py", ...ids], { encoding: "utf8" }); console.log(x.stdout, x.stderr); process.exit(0);
