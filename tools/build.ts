// Builds the static site into the repo root, which GitHub Pages publishes as-is (.nojekyll):
//   bun run build
// Reads src/locales/*.json, src/releases.json, src/fight.json, src/landlords.json, src/privacy.md, src/assets, src/fonts and
// src/presskit. Writes the pages (index.html, <lang>/index.html, presskit/, privacy.html, 404.html),
// assets/, the press kit zip, sitemap.xml, robots.txt and site.webmanifest. Same inputs give the same files.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { zipSync, type Zippable } from "fflate";
import { marked } from "marked";
import { BASE, BETA, LOCALES, SITE, type Locale } from "./config.ts";
import { homePage } from "./home.ts";
import { betaPage, changelogPage, downloadPage, duelPage, notFoundPage, pressPage, privacyPage, PRESS_FILES, ZIP_NAME } from "./pages.ts";
import { asset, demoOf, type Ctx, type Page, type ReleaseEntry, type Strings } from "./parts.ts";

const ROOT = join(import.meta.dir, "..");
const SRC = join(ROOT, "src");
const out = (p: string) => join(ROOT, p);

/** Everything the build writes at the root, removed first so deleted pages do not linger. */
function clean(): void {
  // latest.json is not here: the game repo's tools/publish writes it and the build leaves it alone.
  const fixed = ["index.html", "404.html", "privacy.html", "sitemap.xml", "robots.txt", "site.webmanifest", ".nojekyll", "assets", "presskit", "changelog", "beta", "download", "duelo"];
  const dirs = LOCALES.map((l) => l.dir).filter((d) => /^[a-z]{2}(-[a-z]{2})?\/$/.test(d));
  for (const p of [...fixed, ...dirs]) rmSync(out(p), { recursive: true, force: true });
}

function write(p: string, data: string | Uint8Array): void {
  mkdirSync(dirname(out(p)), { recursive: true });
  writeFileSync(out(p), data);
}

/** src/releases.json (newest first), written by the game repo's tools/publish; [] before the first release. */
async function loadReleases(): Promise<ReleaseEntry[]> {
  const f = Bun.file(join(SRC, "releases.json"));
  return (await f.exists()) ? ((await f.json()) as ReleaseEntry[]) : [];
}

async function loadStrings(loc: Locale): Promise<Strings> {
  return (await Bun.file(join(SRC, "locales", `${loc.code}.json`)).json()) as Strings;
}

/**
 * The title font, EB Garamond SemiBold, already cut to fixed Unicode ranges (README, "Title font"), and its
 * licence. Copied, never cut from the pages' text: the release tool rebuilds the site with new notes and
 * leaves assets/fonts out of its commit, so the files must not depend on what the pages say.
 */
function copyFonts(): void {
  for (const f of readdirSync(join(SRC, "fonts"))) {
    if (f.endsWith(".woff2")) cpSync(join(SRC, "fonts", f), out(`assets/fonts/${f}`));
    // Text copied with LF line ends whatever the checkout holds, so every clone builds the same bytes.
    if (f.startsWith("LICENSE")) write(`assets/fonts/${f}`, readFileSync(join(SRC, "fonts", f), "utf-8").replace(/\r\n/g, "\n"));
  }
}

/** A home page picture: src/assets/home/<id>.<language code>.webp when that capture exists, else <id>.webp. */
function shotOf(loc: Locale): (id: string) => string {
  return (id) => {
    const own = `home/${id}.${loc.code}.webp`;
    return asset(existsSync(join(SRC, "assets", own)) ? own : `home/${id}.webp`);
  };
}

/** The press kit zip: logo, icon, key art and screenshots, stored (PNGs do not compress) with a fixed date. */
function buildZip(): number {
  const files: Zippable = {};
  const mtime = new Date("2026-10-15T12:00:00Z");
  const add = (rel: string) => {
    files[`dawnbringer-presskit/${rel}`] = [new Uint8Array(readFileSync(join(SRC, "presskit", rel))), { level: 0, mtime }];
  };
  for (const f of Object.values(PRESS_FILES)) add(f);
  for (const f of readdirSync(join(SRC, "presskit", "screenshots")).sort()) add(`screenshots/${f}`);
  const zip = zipSync(files);
  write(`presskit/${ZIP_NAME}`, zip);
  return zip.length;
}

function sitemap(pages: Page[]): string {
  const groups = ["", "presskit/", "changelog/"].map((p) => LOCALES.map((l) => l.dir + p));
  // 404.html and the duel pages (noindex, empty without a code) stay out of the sitemap.
  const urls = pages.filter((p) => p.path !== "404.html" && !p.path.endsWith("duelo/")).map((p) => {
    const group = groups.find((g) => g.includes(p.path));
    const alts = group
      ? group.map((g, i) => `<xhtml:link rel="alternate" hreflang="${LOCALES[i]!.code}" href="${SITE + g}"/>`).join("") +
        `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE + group[0]}"/>`
      : "";
    return `<url><loc>${SITE + p.path}</loc>${alts}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

/** site.js with every locale's code and "read in this language" link text baked in. */
async function buildScript(strings: Map<string, Strings>): Promise<string> {
  const langs = LOCALES.map((l) => {
    return { code: l.code, go: strings.get(l.code)!.suggest.go };
  });
  const js = await Bun.file(join(SRC, "site.js")).text();
  return js.replace("/*LANGS*/[]", JSON.stringify(langs));
}

async function main(): Promise<void> {
  const t0 = performance.now();
  clean();
  const strings = new Map<string, Strings>();
  for (const l of LOCALES) strings.set(l.code, await loadStrings(l));
  const releases = await loadReleases();
  const demo = demoOf(releases);

  cpSync(join(SRC, "assets"), out("assets"), { recursive: true });
  cpSync(join(SRC, "site.css"), out("assets/site.css"));
  for (const f of ["home.js", "puppet.js", "scene.js"]) cpSync(join(SRC, f), out(`assets/${f}`));
  write("assets/site.js", await buildScript(strings));
  const privacyMd = await Bun.file(join(SRC, "privacy.md")).text();
  copyFonts();
  cpSync(join(SRC, "presskit"), out("presskit/files"), { recursive: true });
  const zipBytes = buildZip();

  const pages: Page[] = [];
  for (const loc of LOCALES) {
    const t = strings.get(loc.code)!;
    const mb = (bytes: number) => {
      const digits = bytes < 1e8 ? 1 : 0;
      return new Intl.NumberFormat(loc.code, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(bytes / 1e6) + " MB";
    };
    const c: Ctx = { loc, t, zipSize: mb(zipBytes), mb, shot: shotOf(loc), changelog: releases.length > 0, demo };
    pages.push(homePage(c), pressPage(c), duelPage(c));
    if (releases.length) pages.push(changelogPage(c, releases));
    if (BETA) pages.push(betaPage(c, BETA));
    if (demo) pages.push(downloadPage(c, demo));
  }
  const en: Ctx = { loc: LOCALES[0]!, t: strings.get("en")!, zipSize: "", mb: String, shot: shotOf(LOCALES[0]!), changelog: releases.length > 0, demo };
  // A Windows checkout may hold the file with CRLF line ends.
  const md = privacyMd.replace(/\r\n/g, "\n");
  // English, then Portuguese, then (optional) short parts in the other languages, split at "---" lines.
  const [enMd, ptMd, ...otherMd] = md.split(/\n---\n/);
  if (!enMd || !ptMd) throw new Error("src/privacy.md must hold the English and Portuguese texts separated by a --- line");
  pages.push(privacyPage(en, await marked.parse(enMd), await marked.parse(ptMd), await marked.parse(otherMd.join("\n"))), notFoundPage(en));

  for (const p of pages) write(p.path.endsWith(".html") ? p.path : `${p.path}index.html`, p.html);
  write("sitemap.xml", sitemap(pages));
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
  write("site.webmanifest", JSON.stringify({
    name: "Dawnbringer", short_name: "Dawnbringer", start_url: BASE, scope: BASE, display: "browser",
    background_color: "#0B0710", theme_color: "#0B0710",
    icons: [192, 512].map((s) => ({ src: `${BASE}assets/icons/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
  }, null, 2) + "\n");
  write(".nojekyll", "");

  const size = (p: string): number => statSync(p).isDirectory() ? readdirSync(p).reduce((n, f) => n + size(join(p, f)), 0) : statSync(p).size;
  console.log(`built ${pages.length} pages, assets ${(size(out("assets")) / 1e6).toFixed(2)} MB, press kit zip ${(zipBytes / 1e6).toFixed(2)} MB in ${Math.round(performance.now() - t0)} ms`);
  if (!existsSync(out("index.html"))) throw new Error("no index.html written");
  // Every language page translated (tools/i18n_check.ts): the build fails on English left in one.
  const check = Bun.spawnSync(["bun", join(import.meta.dir, "i18n_check.ts")], { stdout: "inherit", stderr: "inherit" });
  if (check.exitCode !== 0) throw new Error("i18n check failed: a language page shows English text (tools/i18n_check.ts)");
}

await main();
