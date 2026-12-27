// What every page shares: the escaping and link helpers, <head>, the top bar, the footer, the page frame,
// the QR button and the "get the game" buttons. Every text comes from a locale's JSON (but the Pix
// line's, in donate) and goes through esc(); every link starts with BASE so the site also works under a sub-path.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ANDROID_PLAY, BASE, BETA, CONTACT, LOCALES, PATREON, PIX, SITE, SOCIALS, SOURCE, STUDIO, type Locale } from "./config.ts";
import type en from "../src/locales/en.json";
import { qrSvg, qrUrl } from "./qr.ts";

/** The shape of a locale file (en.json is the reference; tools/check.ts checks the others). */
export type Strings = typeof en;

/** One built page: where it goes, relative to the site root ("" + "index.html" is the home). */
export interface Page {
  /** Path under the site root, e.g. "pt-br/presskit/". "" is the English home. */
  path: string;
  html: string;
}

/** What a page in one language needs besides its strings. */
export interface Ctx {
  loc: Locale;
  t: Strings;
  /** Press kit zip size, already formatted for the locale ("1.4 MB"). */
  zipSize: string;
  /** A size in bytes formatted for the locale ("379 MB"). */
  mb: (bytes: number) => string;
  /** True when src/releases.json lists a release: the changelog page exists and the footer links it. */
  changelog?: boolean;
  /** The demo downloads (the newest release in src/releases.json that has them); null drops the demo section. */
  demo?: Demo | null;
}

/** One release in src/releases.json, newest first (written by the game repo's tools/publish). */
export interface ReleaseEntry {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  min_supported: string;
  /** Short notes per game language code (pt_BR, zh_CN...): the site code with "_" for "-". */
  notes: Record<string, string>;
  /** Per platform key (android, windows-demo...): the store or download page and, for the files
   * this site hosts, the GitHub Release asset and its size in bytes. */
  platforms: Record<string, { url: string; market?: string; file?: string; bytes?: number }>;
  /** The release's SHA256SUMS.txt asset, when it has desktop files. */
  checksums?: string;
}

/** The desktop systems the demo runs on, by the class the page's first script gives <html> (is-win...). */
export const SYSTEMS = [
  { os: "win", key: "windows", name: "Windows", type: ".zip" },
  { os: "mac", key: "macos", name: "macOS", type: ".zip" },
  { os: "linux", key: "linux", name: "Linux", type: ".tar.gz" },
] as const;
type SystemKey = (typeof SYSTEMS)[number]["key"];

/** The desktop demo of one release: a file per system with its size, and the checksums file. */
export interface Demo {
  version: string;
  date: string;
  files: Record<SystemKey, { url: string; bytes: number }>;
  checksums?: string;
}

/** The demo downloads of the newest release that has all three systems, or null when none has. */
export function demoOf(releases: ReleaseEntry[]): Demo | null {
  const file = (r: ReleaseEntry, os: SystemKey) => {
    const p = r.platforms[`${os}-demo`];
    return p?.file && p.bytes ? { url: p.file, bytes: p.bytes } : null;
  };
  for (const r of releases) {
    const windows = file(r, "windows"), macos = file(r, "macos"), linux = file(r, "linux");
    if (windows && macos && linux) return { version: r.version, date: r.date, files: { windows, macos, linux }, checksums: r.checksums };
  }
  return null;
}

/** A localized page of the site: the home, the press kit, the changelog, the Android guide, the demo or the duel code. */
export type PageId = "" | "presskit/" | "changelog/" | "beta/" | "download/" | "duelo/";

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A locale text with its {placeholders} filled, escaped. An unknown placeholder fails the build. */
export function fill(s: string, values: Record<string, string | number>): string {
  return esc(s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = values[k];
    if (v === undefined) throw new Error(`no value for {${k}} in "${s}"`);
    return String(v);
  }));
}

export const asset = (p: string) => `${BASE}assets/${p}`;
export const pathOf = (loc: Locale, page: PageId) => `${loc.dir}${page}`;
export const hrefOf = (loc: Locale, page: PageId) => BASE + pathOf(loc, page);
export const alternates = (page: PageId) => LOCALES.map((l) => ({ loc: l, path: pathOf(l, page) }));

/** A release date in the page's language ("December 8, 2026"), inside <time>. */
export function dateOf(loc: Locale, date: string): string {
  const text = new Intl.DateTimeFormat(loc.code, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  return `<time datetime="${esc(date)}">${esc(text)}</time>`;
}

/** Runs before the first paint: names the visitor's system on <html>, so CSS shows the right button
 * from the start. Without it, or on a system it does not know, the page shows the links for all. */
const DEVICE = `<script>(function(d,n){var u=n.userAgent,o=/Android/.test(u)?"droid":/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&n.maxTouchPoints>1?"ios":/CrOS/.test(u)?"":/Windows/.test(u)?"win":/Macintosh/.test(u)?"mac":/Linux/.test(u)?"linux":"";d.className="js"+(o?" known is-"+o+(/droid|ios/.test(o)?" is-phone":" is-pc"):"")})(document.documentElement,navigator)</script>`;

/** The stylesheet inside the page, for the home pages: most visitors start there, and it saves the wait
 * for a second file before the first paint. The other pages link the file, which the browser keeps. */
const CSS_INLINE = `<style>${readFileSync(join(import.meta.dir, "../src/site.css"), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*/g, "\n").replace(/url\(fonts\//g, `url(${asset("fonts/")}`)}</style>`;

/** <head> shared by every page. `alternates` lists the same page in every language (hreflang). */
export function head(o: { loc: Locale; title: string; description: string; path: string; ogAlt?: string; alternates?: { loc: Locale; path: string }[]; noindex?: boolean }): string {
  const url = SITE + o.path;
  const alt = (o.alternates ?? []).map((a) => `<link rel="alternate" hreflang="${a.loc.code}" href="${SITE + a.path}">\n`).join("");
  const xDefault = o.alternates?.[0] ? `<link rel="alternate" hreflang="x-default" href="${SITE + o.alternates[0].path}">\n` : "";
  const fonts = o.loc.script === "cjk" ? [] : o.loc.script === "cyrillic" ? ["latin", "cyrillic"] : ["latin"];
  return `<!doctype html>
<html lang="${o.loc.code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
${o.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${alt}${xDefault}<meta name="theme-color" content="#0B0710">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dawnbringer">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${o.loc.og}">
<meta property="og:image" content="${SITE}assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${o.ogAlt ? `<meta property="og:image:alt" content="${esc(o.ogAlt)}">\n` : ""}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="${asset("icons/icon-32.png")}">
<link rel="icon" type="image/png" sizes="192x192" href="${asset("icons/icon-192.png")}">
<link rel="apple-touch-icon" href="${asset("icons/apple-touch-icon.png")}">
<link rel="manifest" href="${BASE}site.webmanifest">
${DEVICE}
${fonts.map((f) => `<link rel="preload" href="${asset(`fonts/eb-garamond-${f}.woff2`)}" as="font" type="font/woff2" crossorigin>\n`).join("")}${o.path === o.loc.dir ? CSS_INLINE : `<link rel="stylesheet" href="${asset("site.css")}">`}
<script src="${asset("site.js")}" defer></script>
</head>`;
}

/**
 * Top bar: the logo, which leads home, and the language menu (`langs` false drops it, on the pages that
 * exist once). src/site.js fills #suggest with a link to the page in the visitor's language. The pages
 * other than the home also carry the way to the demo; the home, whose opening holds the big logo and the
 * buttons, lays the bar over it with links to the Discord and the press kit.
 */
export function topBar(c: Ctx, page: PageId | null): string {
  const { t, loc } = c;
  const get = page !== "" && page !== "download/" && c.demo ? `<a class="top-get" href="${hrefOf(loc, "download/")}">${esc(t.play.demo)}</a>` : "";
  const langs = page === null ? "" : `<a class="suggest" id="suggest" hidden></a>
<details class="lang">
<summary><span class="sr">${esc(t.nav.language)}: </span>${esc(loc.name.replace(/ \(.*\)$/, ""))}</summary>
<ul>${LOCALES.map((l) => `<li><a href="${hrefOf(l, page)}" hreflang="${l.code}" lang="${l.code}" data-lang="${l.code}"${l.code === loc.code ? ' aria-current="true"' : ""}>${esc(l.name)}</a></li>`).join("")}</ul>
</details>`;
  const discord = page === "" && SOCIALS.find((s) => s.name === "Discord");
  const links = page === "" ? `${discord ? `<a class="top-link" href="${discord.url}" rel="me noopener">Discord</a>` : ""}<a class="top-link wide" href="${hrefOf(loc, "presskit/")}">${esc(t.nav.press)}</a>` : "";
  return `<a class="skip" href="#main">${esc(t.nav.skip)}</a>
<header class="top">
${page === "" ? "" : `<a class="brand" href="${hrefOf(loc, "")}"><img src="${asset("img/logo.webp")}" width="640" height="180" alt="Dawnbringer"></a>
`}${get}${links}${langs}
</header>`;
}

/** The game's social accounts (config SOCIALS) as list items. */
export const socialItems = () => SOCIALS.map((s) => `<li><a href="${s.url}" rel="me noopener">${esc(s.name)}</a></li>`).join("");

/** The footer of every page: the other pages, the accounts, the contact and the studio. The home leaves the bug line out. */
export function footer(c: Ctx, page: PageId | null): string {
  const { t, loc } = c;
  const link = (p: PageId, label: string) => `<li><a href="${hrefOf(loc, p)}"${page === p ? ' aria-current="page"' : ""}>${esc(label)}</a></li>`;
  return `<footer class="foot">
<ul>${c.demo ? link("download/", t.nav.demo) : ""}${BETA ? link("beta/", "Android") : ""}${link("presskit/", t.nav.press)}${c.changelog ? link("changelog/", t.footer.changelog) : ""}<li><a href="${BASE}privacy.html">${esc(t.footer.privacy)}</a></li></ul>
<ul>${socialItems()}</ul>
<p>${page === "" ? "" : `${esc(t.footer.bugs)} `}<a href="mailto:${CONTACT}">${CONTACT}</a></p>
<p>${esc(t.footer.madeBy).replace("{studio}", `<a href="${STUDIO.url}" rel="me noopener">${STUDIO.name}</a>`)} ©\u00a02026 gmunaro.</p>
</footer>`;
}

/** The page frame: head, top bar, main and footer. `main` is the inside of <main>. */
export function frame(c: Ctx, page: PageId, o: { title: string; description: string; main: string; noindex?: boolean }): Page {
  const path = pathOf(c.loc, page);
  return {
    path,
    html: `${head({ loc: c.loc, title: o.title, description: o.description, path, ogAlt: c.t.meta.ogAlt, alternates: o.noindex ? undefined : alternates(page), noindex: o.noindex })}
<body data-page="${page}">
${topBar(c, page)}
<main id="main">
${o.main}
</main>
${footer(c, page)}
</body>
</html>
`,
  };
}

/** A small QR glyph (three finder squares and a few modules) for the QR button. */
const QR_ICON = `<svg class="qr-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="M3 3h8v8H3zm2 2v4h4V5zm1 1h2v2H6zm7-3h8v8h-8zm2 2v4h4V5zm1 1h2v2h-2zM3 13h8v8H3zm2 2v4h4v-4zm1 1h2v2H6zm7-3h2v2h-2zm4 0h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2zm-6 2h2v2h-2zm4 0h2v2h-2zm2 2h2v2h-2zm-4 0h2v2h-2z"/></svg>`;

/**
 * The QR button placed after a link that leads to a phone (desktop only, src/site.css): hovering,
 * focusing or clicking it opens the link's QR, tagged for the Pulse counter (tools/qr.ts).
 * `label` is the link's text, for the button's accessible name.
 */
export function qrButton(t: Strings, href: string, label: string): string {
  return `<span class="qr"><button type="button" class="qr-btn" aria-expanded="false" aria-label="${esc(`${t.qr.show}: ${label}`)}">${QR_ICON}</button>`
    + `<span class="qr-pop">${qrSvg(qrUrl(href, SITE))}<span class="qr-cap">${esc(t.qr.scan)}</span></span></span>`;
}

/** Where "Play free on Android" leads (config ANDROID_PLAY), or null while there is nothing to play there. */
export function androidHref(loc: Locale): string | null {
  if (/^https:/.test(ANDROID_PLAY)) return ANDROID_PLAY;
  return BETA ? BASE + loc.dir + ANDROID_PLAY : null;
}

/**
 * Links to the game's public code and its usage rights, or "" while there is none (SOURCE in tools/config.ts).
 * No rel="license": it would put this page's own text and pictures under terms that cover only the code.
 */
export function sourceLinks(t: Strings): string {
  if (!SOURCE) return "";
  return `<a href="${esc(SOURCE.repo)}" rel="noopener">${esc(t.source.see)}</a> · <a href="${esc(SOURCE.rights)}" rel="noopener">${esc(t.source.rights)}</a>`;
}

/**
 * Copies the Pix key: the clipboard, then the old way, and if both fail the key stays selected. The status is emptied
 * first, so a second click is announced too. The button shows only where this runs.
 */
const PIX_COPY = `<script>(function(b){var k=document.getElementById("pix-key"),s=document.getElementById("pix-status");b.hidden=false;b.addEventListener("click",function(){var say=function(m){setTimeout(function(){s.textContent=m},60)},yes=function(){say(b.dataset.copied)},no=function(){var ok=false;getSelection().selectAllChildren(k);try{ok=document.execCommand("copy")}catch(e){}ok?yes():say(b.dataset.failed)};s.textContent="";try{navigator.clipboard.writeText(k.textContent).then(yes,no)}catch(e){no()}})})(document.getElementById("pix-copy"))</script>`;

/**
 * How to donate, for beside sourceLinks: the Pix key with its copy button, then Patreon; "" when there is nothing to
 * show. The Pix texts are here, not in the locales, because only the page in Portuguese has them. `cls` is the paragraphs' class.
 */
export function donate({ t, loc }: Ctx, cls = ""): string {
  if (!SOURCE) return "";
  const p = cls ? `<p class="${cls}">` : "<p>";
  const pix = loc.code === PIX.locale ? `${p}Para apoiar agora, doe por Pix. É uma doação e não inclui o jogo. Chave: <b id="pix-key">${esc(PIX.key)}</b> <button type="button" id="pix-copy" class="btn" style="display:inline-flex;min-height:44px;padding:6px 16px" data-copied="Chave copiada." data-failed="Não deu para copiar. A chave está selecionada." hidden><b>Copiar chave</b></button> <span id="pix-status" role="status"></span></p>${PIX_COPY}` : "";
  const patreon = PATREON ? `${p}${esc(t.source.patreonText)} <a href="${esc(PATREON)}" rel="noopener">${esc(t.source.patreon)}</a></p>` : "";
  return [pix, patreon].filter(Boolean).join("\n");
}

/**
 * The buttons that get the game, the only gold on the site. All of them are in the page and CSS shows the
 * ones for the visitor's system (the .on-* classes, src/site.css): the demo's file on Windows, macOS and
 * Linux, the Android steps on Android, "send it to yourself" on phones. An unknown system, or no script,
 * gets a link per kind of device. After a click on a file, src/site.js opens the .how text of that system.
 * On the download page (`all`), which lists every file itself, the links to that page stay out.
 */
export function getBlock(c: Ctx, o: { all?: boolean } = {}): string {
  const { t, loc, demo } = c;
  const big = (b: string, small: string) => `<b>${esc(b)}</b><small>${esc(small)}</small>`;
  const files = demo ? SYSTEMS.map((s) => `<a class="cta on-${s.os}" href="${esc(demo.files[s.key].url)}" data-os="${s.os}" download>${big(t.play.demo, `${s.name} · ${c.mb(demo.files[s.key].bytes)}`)}</a>`).join("\n") : "";
  const droid = androidHref(loc);
  const pages = demo && !o.all ? `\n<a class="cta on-any" href="${hrefOf(loc, "download/")}">${big(t.play.demo, t.play.systems)}</a>\n${SYSTEMS.map((s) => `<a class="second on-${s.os}" href="${hrefOf(loc, "download/")}">${[...SYSTEMS.filter((o) => o !== s).map((o) => o.name), ...(droid ? ["Android"] : [])].join(", ")}</a>`).join("")}` : "";
  const android = droid ? `\n<a class="cta on-droid on-any" href="${esc(droid)}">${big(t.play.android, t.play.androidSub)}</a>\n<p class="steps on-droid on-any">${esc(t.play.androidSteps)}</p>` : "";
  const send = (cls: string) => `<button class="${cls}" type="button" data-send="${esc(hrefOf(loc, "download/"))}" data-title="${esc(t.meta.downloadTitle)}" data-copied="${esc(t.play.copied)}">${big(t.play.send, t.play.sendSub)}</button>`;
  // On the download page the phone's first need is the file on the computer; everywhere else, playing right there.
  const phone = demo ? (o.all ? [send("cta on-phone"), android.replace('"cta on-droid', '"btn on-droid')] : [android, `\n${send("cta on-ios")}\n${send("btn on-droid")}`]).join("") : android;
  const how = demo ? `\n<div class="hows" role="status">${SYSTEMS.map((s) => `<p class="how" data-os="${s.os}" hidden>${esc(howTo(t, s.os).join(" "))}</p>`).join("")}</div>` : "";
  return `<div class="get">
${files}${pages}${phone}
${demo ? `<p class="ios on-ios">${esc(t.demo.ios)}</p>` : ""}${o.all ? "" : how}
</div>`;
}

/** How to open the demo on a system, as paragraphs. */
export function howTo(t: Strings, os: (typeof SYSTEMS)[number]["os"]): string[] {
  return os === "win" ? [t.demo.windowsNote] : os === "mac" ? [t.demo.macosNote, t.demo.macosOpen] : [t.demo.linuxNote];
}
