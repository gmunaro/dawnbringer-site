// HTML of every page, as plain template strings. Every text comes from a locale's JSON and is
// escaped with esc(); every link starts with BASE so the site also works under a sub-path.
import { BASE, BETA, CONTACT, LOCALES, SHOTS, SITE, SOCIALS, STUDIO, WHY, type Locale, type PixelFont } from "./config.ts";
import type en from "../src/locales/en.json";
import { qrSvg, qrUrl } from "./qr.ts";

/** A small QR glyph (three finder squares and a few modules) for the QR button. */
const QR_ICON = `<svg class="qr-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="M3 3h8v8H3zm2 2v4h4V5zm1 1h2v2H6zm7-3h8v8h-8zm2 2v4h4V5zm1 1h2v2h-2zM3 13h8v8H3zm2 2v4h4v-4zm1 1h2v2H6zm7-3h2v2h-2zm4 0h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2zm-6 2h2v2h-2zm4 0h2v2h-2zm2 2h2v2h-2zm-4 0h2v2h-2z"/></svg>`;

/**
 * The QR button placed after a link that leads to a phone (desktop only, src/site.css): hovering,
 * focusing or clicking it grows it into the link's QR, tagged for the Pulse counter (tools/qr.ts).
 * `label` is the link's text, for the button's accessible name.
 */
function qrButton(t: Strings, href: string, label: string): string {
  return `<span class="qr"><button type="button" class="qr-btn" aria-expanded="false" aria-label="${esc(`${t.qr.show}: ${label}`)}">${QR_ICON}</button>`
    + `<span class="qr-pop">${qrSvg(qrUrl(href, SITE))}<span class="qr-cap">${esc(t.qr.scan)}</span></span></span>`;
}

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
  /** A size in bytes formatted for the locale ("139.5 MB"). */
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

type DemoOs = "windows" | "macos" | "linux";

/** The desktop demo of one release: a file per system with its size, and the checksums file. */
export interface Demo {
  version: string;
  files: Record<DemoOs, { url: string; bytes: number }>;
  checksums?: string;
}

/** The demo downloads of the newest release that has all three systems, or null when none has. */
export function demoOf(releases: ReleaseEntry[]): Demo | null {
  const file = (r: ReleaseEntry, os: DemoOs) => {
    const p = r.platforms[`${os}-demo`];
    return p?.file && p.bytes ? { url: p.file, bytes: p.bytes } : null;
  };
  for (const r of releases) {
    const windows = file(r, "windows"), macos = file(r, "macos"), linux = file(r, "linux");
    if (windows && macos && linux) return { version: r.version, files: { windows, macos, linux }, checksums: r.checksums };
  }
  return null;
}

/** A localized page of the site: the home, the press kit, the changelog, the Android closed test, the demo or the duel code. */
type PageId = "" | "presskit/" | "changelog/" | "beta/" | "download/" | "duelo/";

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const asset = (p: string) => `${BASE}assets/${p}`;
const pathOf = (loc: Locale, page: PageId) => `${loc.dir}${page}`;

/** The heading font file of each pixel font family (tools/build.ts writes them). */
const FONT_FILE: Record<PixelFont, string> = {
  latin: "kenney-pixel.woff2", ja: "fusion-ja.woff2", ko: "fusion-ko.woff2", zh_hans: "fusion-zh_hans.woff2", zh_tw: "fusion-zh_tw.woff2",
};

/** <head> shared by every page. `alternates` lists the same page in every language (hreflang). */
function head(o: { lang: string; title: string; description: string; path: string; ogLocale: string; font?: PixelFont; alternates?: { loc: Locale; path: string }[]; noindex?: boolean }): string {
  const url = SITE + o.path;
  const alt = (o.alternates ?? [])
    .map((a) => `<link rel="alternate" hreflang="${a.loc.code}" href="${SITE + a.path}">`)
    .join("\n");
  const xDefault = o.alternates?.[0] ? `\n<link rel="alternate" hreflang="x-default" href="${SITE + o.alternates[0].path}">` : "";
  return `<!doctype html>
<html lang="${o.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
${o.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${alt}${xDefault}
<meta name="theme-color" content="#0B0710">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dawnbringer">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${o.ogLocale}">
<meta property="og:image" content="${SITE}assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${asset("icons/favicon.ico")}" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="${asset("icons/icon-32.png")}">
<link rel="apple-touch-icon" href="${asset("icons/apple-touch-icon.png")}">
<link rel="manifest" href="${BASE}site.webmanifest">
<link rel="preload" href="${asset(`fonts/${FONT_FILE[o.font ?? "latin"]}`)}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${asset("fonts/jacquarda-logo.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset("site.css")}">
<script src="${asset("site.js")}" defer></script>
</head>`;
}

/** The og:image:alt is per language, so it goes after head() in each page. */
const ogAlt = (t: Strings) => `<meta property="og:image:alt" content="${esc(t.meta.ogAlt)}">`;

/** Top bar: logo link, page links (home link on subpages, desktop demo, Android test, press kit), language switcher. */
function topBar(c: Ctx, page: PageId): string {
  const { t, loc } = c;
  const home = BASE + pathOf(loc, "");
  const link = (p: PageId, label: string) =>
    `<li><a href="${BASE + pathOf(loc, p)}"${page === p ? ' aria-current="page"' : ""}>${esc(label)}</a></li>`;
  const sections = (page === "" ? "" : `<li><a href="${home}">${esc(t.nav.home)}</a></li>`)
    + (c.demo ? link("download/", t.nav.demo) : "") + (BETA ? link("beta/", t.nav.beta) : "");
  const press = `<li><a href="${BASE + pathOf(loc, "presskit/")}"${page === "presskit/" ? ' aria-current="page"' : ""}>${esc(t.nav.press)}</a></li>`;
  const langs = LOCALES.map((l) => {
    const cur = l.code === loc.code ? ' aria-current="true"' : "";
    return `<li><a href="${BASE + pathOf(l, page)}" hreflang="${l.code}" lang="${l.code}" data-lang="${l.code}"${cur}>${esc(l.name)}</a></li>`;
  }).join("");
  return `<a class="skip" href="#main">${esc(t.nav.skip)}</a>
<header class="top">
<a class="brand" href="${home}"><img src="${asset("img/logo.png")}" width="128" height="36" alt="Dawnbringer"></a>
<nav class="sections"><ul>${sections}${press}</ul></nav>
<details class="lang">
<summary><span class="sr">${esc(t.nav.language)}: </span>${esc(loc.name)}</summary>
<ul>${langs}</ul>
</details>
</header>
<div class="suggest" id="suggest" hidden></div>`;
}

/** The footer of every page; the home page shows the social links in its own block, so not here. */
function footer(c: Ctx, page?: PageId): string {
  const { t, loc } = c;
  return `<footer class="foot">
<ul>
<li><a href="${BASE}privacy.html">${esc(t.footer.privacy)}</a></li>
<li><a href="${BASE + pathOf(loc, "presskit/")}">${esc(t.nav.press)}</a></li>
${c.changelog ? `<li><a href="${BASE + pathOf(loc, "changelog/")}">${esc(t.footer.changelog)}</a></li>` : ""}
</ul>
<p>${esc(t.footer.bugs)} <a href="mailto:${CONTACT}">${CONTACT}</a></p>
${page === "" ? "" : socialList()}
<p>${esc(t.footer.madeBy).replace("{studio}", `<a href="${STUDIO.url}" rel="me noopener">${STUDIO.name}</a>`)} © 2026 gmunaro.</p>
</footer>`;
}

/** The game's social accounts (config SOCIALS) as a list of links; "" while there is none. */
function socialList(): string {
  if (!SOCIALS.length) return "";
  return `<ul class="socials">\n${SOCIALS.map((s) => `<li><a href="${s.url}" rel="me noopener">${esc(s.name)}</a></li>`).join("\n")}\n</ul>`;
}

/** A real screenshot of one beta step; the button to press is outlined in green in the picture. */
type Shot = { file: string; w: number; h: number; caption: string };

/** The closed beta in four steps (join the group, opt in, install, pay with the test card), each with
 * the screenshots of the screens the player sees and, where there is one, the link that opens it. The
 * payment notice sits inside step 4, where it matters, not above the steps. */
function betaSection(t: Strings, beta: NonNullable<typeof BETA>): string {
  const b = t.beta;
  const shot = (s: Shot) =>
    `<figure><a href="${asset(`img/${s.file}`)}"><img src="${asset(`img/${s.file}`)}" width="${s.w}" height="${s.h}" loading="lazy" alt="${esc(s.caption)}"></a><figcaption>${esc(s.caption)}</figcaption></figure>`;
  const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;
  const step = (n: number, title: string, text: string, shots: Shot[], link?: { label: string; url: string }, extra = "") =>
    `<li class="panel beta-step"><h2><span class="beta-n">${n}</span> ${esc(title)}</h2><p>${esc(text)}</p>`
    + (link ? `<p class="qr-row"><a class="btn" href="${esc(link.url)}" rel="noopener">${esc(link.label)}</a>${qrButton(t, link.url, link.label)}</p>` : "")
    + extra
    + `<div class="beta-shots">${shots.map(shot).join("")}</div></li>`;
  return `<section id="beta" class="wrap" aria-labelledby="beta-title">
<h1 id="beta-title">${esc(b.title)}</h1>
<p class="lead">${esc(b.intro)}</p>
<p>${esc(b.buttonsNote)}</p>
<ol class="beta-steps">
${step(1, b.step1Title, b.step1, [
  { file: "beta-1-group.webp", w: 1100, h: 324, caption: b.shotGroup },
  { file: "beta-2-join.webp", w: 735, h: 720, caption: b.shotJoin },
], { label: b.step1Link, url: beta.group })}
${step(2, b.step2Title, b.step2, [
  { file: "beta-3-optin.webp", w: 1100, h: 408, caption: b.shotOptin },
  { file: "beta-4-tester.webp", w: 1100, h: 471, caption: b.shotTester },
], { label: b.step2Link, url: beta.test })}
${step(3, b.step3Title, b.step3, [{ file: "beta-5-store.webp", w: 720, h: 647, caption: b.shotStore }], { label: b.step3Link, url: beta.install })}
${step(4, b.step4Title, b.step4, [{ file: "beta-test-card.png", w: 1080, h: 1408, caption: b.testCardCaption }], undefined, `
<aside class="panel beta-payment" aria-label="${esc(b.paymentTitle)}">
<p><strong>${esc(b.paymentNoticeTitle)}</strong></p>
<p>${esc(b.paymentNoticeText)} ${mail}</p>
</aside>`)}
</ol>
<div class="panel beta-demo">
<h2>${esc(b.demoTitle)}</h2>
<p>${esc(b.demoText)}</p>
<p class="qr-row"><a class="btn" href="${esc(beta.demoTest)}" rel="noopener">${esc(b.demoTestLink)}</a>${qrButton(t, beta.demoTest, b.demoTestLink)} <a class="btn" href="${esc(beta.demoInstall)}" rel="noopener">${esc(b.demoInstallLink)}</a>${qrButton(t, beta.demoInstall, b.demoInstallLink)}</p>
</div>
<p>${esc(b.note)}</p>
<div class="beta-help">
<h2>${esc(b.helpTitle)}</h2>
<p>${esc(b.accountHelp)}</p>
<details><summary>${esc(b.paymentTitle)}</summary><p>${esc(t.beta.paymentHelp)} ${mail}</p></details>
<details><summary>${esc(t.beta.unavailableTitle)}</summary><p>${esc(t.beta.unavailableHelp)} ${mail}</p></details>
</div>
</section>`;
}

/** The desktop demo: what it holds, a download per system (with its size) and how to open each. */
function demoSection(c: Ctx, demo: Demo): string {
  const { t } = c;
  const card = (os: DemoOs, name: string, notes: string[], type: string) => {
    const f = demo.files[os];
    return `<li class="card"><h3>${esc(name)}</h3>${notes.map((n) => `<p>${esc(n)}</p>`).join("")}<a class="btn" href="${esc(f.url)}" download>${esc(t.demo.download.replace("{size}", c.mb(f.bytes)))}<small>${type}</small></a></li>`;
  };
  const betaHref = BASE + pathOf(c.loc, "beta/");
  const androidLink = BETA ? ` <a href="${betaHref}">${esc(t.demo.androidLink)}</a>${qrButton(t, betaHref, t.demo.androidLink)}` : "";
  return `<section id="download" class="wrap" aria-labelledby="demo-title">
<h1 id="demo-title">${esc(t.demo.title)}</h1>
<p class="lead">${esc(t.demo.intro)} ${esc(t.demo.version.replace("{version}", demo.version))}</p>
<h2>${esc(t.demo.includesTitle)}</h2>
<ul class="features panel demo-includes">
${t.demo.includes.map((x) => `<li>${esc(x)}</li>`).join("\n")}
</ul>
<ul class="cards platforms demo-downloads">
${card("windows", t.demo.windows, [t.demo.windowsNote], ".zip")}
${card("macos", t.demo.macos, [t.demo.macosNote, t.demo.macosOpen], ".zip")}
${card("linux", t.demo.linux, [t.demo.linuxNote], ".tar.gz")}
</ul>
${demo.checksums ? `<p class="demo-sums"><a href="${esc(demo.checksums)}">${esc(t.demo.checksums)}</a></p>\n` : ""}<p>${esc(t.demo.android)}${androidLink}</p>
<p>${esc(t.demo.ios)}</p>
</section>`;
}

const alternates = (page: PageId) => LOCALES.map((l) => ({ loc: l, path: pathOf(l, page) }));

/** The page frame shared by the home, beta and download pages: head, top bar, main, footer. */
function frame(c: Ctx, page: PageId, title: string, description: string, main: string, noindex = false): Page {
  const { t, loc } = c;
  const path = pathOf(loc, page);
  const html = `${head({ lang: loc.code, title, description, path, ogLocale: loc.og, font: loc.font, alternates: noindex ? undefined : alternates(page), noindex })}
${ogAlt(t)}
<body data-page="${page}">
${topBar(c, page)}
<main id="main">
${main}
</main>
${footer(c, page)}
</body>
</html>
`;
  return { path, html };
}

/** The home page, six blocks: what the game is (pitch, buttons, clip), how a run works (4 cards),
 * what makes it different (WHY), what 0.8 adds (with changelog link), press and community, footer. */
export function homePage(c: Ctx): Page {
  const { t, loc } = c;
  const steps = t.loop.steps.map((s) => `<li class="card"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("\n");
  const why = WHY.map(({ id, img }) => {
    const s = t.why.items[id];
    return `<li class="why-item"><img src="${asset(img)}" width="640" height="360" loading="lazy" decoding="async" alt="${esc(s.alt)}"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`;
  }).join("\n");
  const buttons = [
    c.demo ? `<li id="download"><a class="btn store" href="${BASE + pathOf(loc, "download/")}">${esc(t.hero.demo)}<small>${esc(t.hero.demoSub)}</small></a></li>` : "",
    BETA ? `<li id="beta"><a class="btn store" href="${BASE + pathOf(loc, "beta/")}">${esc(t.hero.play)}<small>${esc(t.hero.playSub)}</small></a>${qrButton(t, BASE + pathOf(loc, "beta/"), t.hero.play)}</li>` : "",
  ].join("");
  const main = `<section class="hero">
<picture class="hero-art">
<source media="(min-width: 1280px)" srcset="${asset("img/hero-3x.webp")}" width="1920" height="1080">
<source media="(min-width: 720px)" srcset="${asset("img/hero-2x.webp")}" width="1280" height="720">
<img src="${asset("img/hero-narrow.webp")}" width="864" height="640" alt="${esc(t.hero.artAlt)}" fetchpriority="high">
</picture>
<div class="hero-text">
<h1 class="logo"><img src="${asset("img/logo.png")}" width="1280" height="360" alt="Dawnbringer"></h1>
<p class="pitch">${esc(t.hero.pitch)}</p>
<ul class="stores">${buttons}</ul>
</div>
</section>
<section class="clip wrap" aria-labelledby="clip-title">
<h2 id="clip-title" class="sr">${esc(t.hero.clipTitle)}</h2>
<div class="panel video">
<video controls muted loop playsinline preload="none" width="1280" height="720" poster="${asset("video/clip-poster.webp")}" aria-label="${esc(t.hero.clipAlt)}">
<source src="${asset("video/clip.webm")}" type="video/webm">
<source src="${asset("video/clip.mp4")}" type="video/mp4">
${esc(t.hero.clipFallback)}
</video>
</div>
<p class="state-note">${esc(t.hero.stateNote)}</p>
</section>
<section id="loop" class="wrap" aria-labelledby="loop-title">
<h2 id="loop-title">${esc(t.loop.title)}</h2>
<ol class="cards">
${steps}
</ol>
</section>
<section id="why" class="wrap" aria-labelledby="why-title">
<h2 id="why-title">${esc(t.why.title)}</h2>
<ul class="why">
${why}
</ul>
</section>
<section id="new" class="wrap" aria-labelledby="new-title">
<h2 id="new-title">${esc(t.whatsnew.title)}</h2>
<ul class="features panel">
${t.whatsnew.items.map((x) => `<li>${esc(x)}</li>`).join("\n")}
</ul>
${c.changelog ? `<p><a href="${BASE + pathOf(loc, "changelog/")}">${esc(t.whatsnew.more)}</a></p>` : ""}
</section>
<section id="community" class="wrap" aria-labelledby="community-title">
<h2 id="community-title">${esc(t.community.title)}</h2>
<p><a class="btn" href="${BASE + pathOf(loc, "presskit/")}">${esc(t.nav.press)}</a> ${esc(t.community.press)}</p>
<p>${esc(t.community.follow)}:</p>
${socialList()}
</section>`;
  return frame(c, "", t.meta.title, t.meta.description, main);
}

/** The closed test on Google Play: its own page, the four steps and the help (betaSection). */
export function betaPage(c: Ctx): Page {
  return frame(c, "beta/", c.t.meta.betaTitle, c.t.meta.betaDescription, BETA ? betaSection(c.t, BETA) : "");
}

/** The desktop demo: its own page with a download per system (demoSection). */
export function downloadPage(c: Ctx): Page {
  return frame(c, "download/", c.t.meta.downloadTitle, c.t.meta.downloadDescription, c.demo ? demoSection(c, c.demo) : "");
}

/**
 * The page a duel link opens: the game shares /duelo/#DB1.<code> and src/site.js reads the code from the
 * fragment, shows it with a copy button, or explains that the link has no code. Without a code the page
 * has nothing to say, so it is noindex and left out of the sitemap.
 */
export function duelPage(c: Ctx): Page {
  const d = c.t.duel;
  // The game: the desktop demo page when there is one, else the closed test page, else the home page.
  const get = BASE + pathOf(c.loc, c.demo ? "download/" : BETA ? "beta/" : "");
  const main = `<section class="wrap prose duel" aria-labelledby="duel-title">
<h1 id="duel-title">${esc(d.title)}</h1>
<noscript><p>${esc(d.needsJs)}</p></noscript>
<div id="duel-ok" hidden>
<p class="lead">${esc(d.lead)}</p>
<textarea id="duel-code" class="duel-code" readonly rows="6" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${esc(d.title)}"></textarea>
<p class="duel-actions"><button type="button" id="duel-copy" class="btn" data-copied="${esc(d.copied)}" data-failed="${esc(d.copyFailed)}">${esc(d.copy)}</button> <span id="duel-status" role="status"></span></p>
<p>${esc(d.steps)}</p>
</div>
<div id="duel-bad" hidden>
<h2>${esc(d.noCodeTitle)}</h2>
<p>${esc(d.noCode)}</p>
<p>${esc(d.howTo)}</p>
</div>
<p>${esc(d.noGame)} <a href="${get}">${esc(d.get)}</a></p>
</section>`;
  return frame(c, "duelo/", c.t.meta.duelTitle, c.t.meta.duelDescription, main, true);
}

/** Files of the press kit, in src/presskit and served from presskit/files/. */
export const PRESS_FILES = {
  logo: "dawnbringer-logo.png",
  icon: "dawnbringer-icon-512.png",
  keyart: "dawnbringer-keyart-1920x1080.png",
  keyartNoLogo: "dawnbringer-keyart-1920x1080-nologo.png",
} as const;
export const ZIP_NAME = "dawnbringer-presskit.zip";

export function pressPage(c: Ctx): Page {
  const { t, loc } = c;
  const path = pathOf(loc, "presskit/");
  const files = `${BASE}presskit/files/`;
  const row = (k: string, v: string) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`;
  const facts = [
    row(t.press.developer, esc(t.press.developerValue)),
    row(t.press.release, esc(t.press.releaseValue)),
    row(t.press.platforms, esc(t.press.platformsValue)),
    row(t.press.price, esc(t.press.priceValue)),
    row(t.press.languages, esc(t.press.languagesValue)),
    row(t.press.engine, "Godot 4.5"),
    row(t.press.website, `<a href="${SITE + path.replace("presskit/", "")}">${SITE.replace("https://", "")}</a>`),
    row(t.press.contact, `<a href="mailto:${CONTACT}">${CONTACT}</a>`),
    ...(SOCIALS.length ? [row(t.press.social, SOCIALS.map((s) => `<a href="${s.url}" rel="me noopener">${esc(s.name)}</a>`).join(" · "))] : []),
  ].join("\n");
  const dl = (key: keyof typeof PRESS_FILES, label: string) => `<li><a href="${files}${PRESS_FILES[key]}" download>${esc(label)}</a></li>`;
  const thumbs = SHOTS.map((id, i) => {
    const s = t.screens.items[id];
    return `<li><a href="${files}screenshots/${String(i + 1).padStart(2, "0")}_${id}.png" title="${esc(s.caption)}" download><img src="${asset(`shots/${id}.webp`)}" width="320" height="180" loading="lazy" decoding="async" alt="${esc(s.alt)}"></a></li>`;
  }).join("\n");
  const html = `${head({ lang: loc.code, title: t.meta.pressTitle, description: t.meta.pressDescription, path, ogLocale: loc.og, font: loc.font, alternates: alternates("presskit/") })}
${ogAlt(t)}
<body data-page="presskit/">
${topBar(c, "presskit/")}
<main id="main" class="press">
<div class="wrap">
<h1>${esc(t.press.title)}</h1>
<p class="lead">${esc(t.press.intro)}</p>
<p><a class="btn" href="${BASE}presskit/${ZIP_NAME}" download>${esc(t.press.zip.replace("{size}", c.zipSize))}</a></p>
</div>
<section class="wrap" aria-labelledby="facts">
<h2 id="facts">${esc(t.press.factsTitle)}</h2>
<table class="facts panel"><tbody>
${facts}
</tbody></table>
</section>
<section class="wrap" aria-labelledby="desc">
<h2 id="desc">${esc(t.press.descriptionTitle)}</h2>
${t.press.description.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n")}
<h3>${esc(t.features.title)}</h3>
<ul class="features panel">
${t.features.items.map((f) => `<li>${esc(f)}</li>`).join("\n")}
</ul>
</section>
<section class="wrap" aria-labelledby="media">
<h2 id="media">${esc(t.press.mediaTitle)}</h2>
<ul class="downloads">
${dl("logo", t.press.logo)}
${dl("icon", t.press.icon)}
${dl("keyart", t.press.keyart)}
${dl("keyartNoLogo", t.press.keyartNoLogo)}
</ul>
<p>${esc(t.press.screensNote)}</p>
<ul class="thumbs">
${thumbs}
</ul>
</section>
<section class="wrap" aria-labelledby="credits">
<h2 id="credits">${esc(t.press.creditsTitle)}</h2>
<ul>
${t.press.credits.map((x) => `<li>${esc(x)}</li>`).join("\n")}
</ul>
</section>
<section class="wrap" aria-labelledby="contact">
<h2 id="contact">${esc(t.press.contactTitle)}</h2>
<p>${esc(t.press.contactText)} <a href="mailto:${CONTACT}">${CONTACT}</a></p>
</section>
</main>
${footer(c)}
</body>
</html>
`;
  return { path, html };
}

/** System names of the platform keys in releases.json ("-demo" stripped first). */
const SYSTEM: Record<string, string> = { android: "Android", ios: "iOS", windows: "Windows", macos: "macOS", linux: "Linux" };

/** Every release with its notes in the page's language (English when a language has none). */
export function changelogPage(c: Ctx, releases: ReleaseEntry[]): Page {
  const { t, loc } = c;
  const path = pathOf(loc, "changelog/");
  const date = new Intl.DateTimeFormat(loc.code, { dateStyle: "long", timeZone: "UTC" });
  const items = releases.map((r) => {
    const text = r.notes[loc.code.replace("-", "_")] ?? r.notes.en ?? "";
    const lines = text.split("\n").map((l) => l.replace(/^\s*[-*]\s*/, "").trim()).filter(Boolean);
    // Label full platforms and "-demo" platforms separately so desktop demos are never shown as full builds.
    const systems = [...new Set(Object.keys(r.platforms).map((k) => {
      const demo = k.endsWith("-demo");
      const os = SYSTEM[k.replace(/-demo$/, "")] ?? k;
      return demo ? t.changelog.demoSuffix.replace("{os}", os) : os;
    }))].join(" · ");
    return `<article class="panel release" id="v${esc(r.version)}">
<h2>Dawnbringer ${esc(r.version)}</h2>
<p><time datetime="${esc(r.date)}">${esc(date.format(new Date(`${r.date}T00:00:00Z`)))}</time> · ${esc(systems)}</p>
<ul>
${lines.map((l) => `<li>${esc(l)}</li>`).join("\n")}
</ul>
</article>`;
  }).join("\n");
  const html = `${head({ lang: loc.code, title: `${t.changelog.title} · Dawnbringer`, description: t.changelog.description, path, ogLocale: loc.og, font: loc.font, alternates: alternates("changelog/") })}
${ogAlt(t)}
<body data-page="changelog/">
${topBar(c, "changelog/")}
<main id="main" class="wrap prose changelog">
<h1>${esc(t.changelog.title)}</h1>
<p class="lead">${esc(t.changelog.description)}</p>
${items}
</main>
${footer(c)}
</body>
</html>
`;
  return { path, html };
}

/**
 * The privacy policy (src/privacy.md: English, Portuguese, then short parts in the other languages, split
 * at "---" lines), at the URL the Google Play listing points to: privacy.html.
 */
export function privacyPage(c: Ctx, enHtml: string, ptHtml: string, otherHtml = ""): Page {
  const { t } = c;
  const html = `${head({ lang: "en", title: "Dawnbringer · Privacy Policy / Política de Privacidade", description: "Privacy policy of the game Dawnbringer. Política de privacidade do jogo Dawnbringer.", path: "privacy.html", ogLocale: "en_US" })}
<body data-page="privacy">
<a class="skip" href="#main">${esc(t.nav.skip)}</a>
<header class="top"><a class="brand" href="${BASE}"><img src="${asset("img/logo.png")}" width="128" height="36" alt="Dawnbringer"></a></header>
<main id="main" class="wrap prose">
<article>
${enHtml}
</article>
<hr>
<article lang="pt-BR">
${ptHtml}
</article>${otherHtml.trim() ? `\n<hr>\n<article>\n${otherHtml}\n</article>` : ""}
</main>
${footer(c)}
</body>
</html>
`;
  return { path: "privacy.html", html };
}

/** GitHub Pages serves 404.html for any missing path; links are absolute, so it works at any depth. */
export function notFoundPage(c: Ctx): Page {
  const { t } = c;
  const html = `${head({ lang: "en", title: `${t.meta.notFoundTitle} · Dawnbringer`, description: t.notFound.text, path: "404.html", ogLocale: "en_US", noindex: true })}
<body data-page="404">
<a class="skip" href="#main">${esc(t.nav.skip)}</a>
<header class="top"><a class="brand" href="${BASE}"><img src="${asset("img/logo.png")}" width="128" height="36" alt="Dawnbringer"></a></header>
<main id="main" class="wrap prose">
<h1>${esc(t.meta.notFoundTitle)}</h1>
<p>${esc(t.notFound.text)}</p>
<p><a class="btn" href="${BASE}">${esc(t.notFound.back)}</a></p>
<ul class="langs">${LOCALES.map((l) => `<li><a href="${BASE + l.dir}" hreflang="${l.code}" lang="${l.code}">${esc(l.name)}</a></li>`).join("")}</ul>
</main>
${footer(c)}
</body>
</html>
`;
  return { path: "404.html", html };
}
