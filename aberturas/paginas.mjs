// node paginas.mjs : gera a.html, b.html, c.html e d.html do modelo
import { readFile, writeFile } from "node:fs/promises";
const m = await readFile("modelo.html", "utf8");
for (const v of ["a", "b", "c", "d"]) await writeFile(v + ".html", m.replaceAll("{{V}}", v));
await writeFile("index.html", '<!doctype html><meta charset="utf-8"><title>Aberturas</title>' + ["a", "b", "c", "d"].map((v) => `<p><a href="${v}.html">${v.toUpperCase()}</a>`).join(""));
