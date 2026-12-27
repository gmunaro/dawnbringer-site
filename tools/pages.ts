// HTML of every page but the home (tools/home.ts), as plain template strings over the shared parts
// (tools/parts.ts): the demo download, the Android guide, the press kit, the changelog, the duel code,
// the privacy policy and the 404.
import { BASE, BETA, CONTACT, HELD_SHOTS, LOCALES, SHOTS, SITE, SOCIALS } from "./config.ts";
import { asset, dateOf, donate, esc, fill, footer, frame, getBlock, head, howTo, hrefOf, androidHref, pathOf, qrButton, sourceLinks, SYSTEMS, topBar, type Ctx, type Demo, type Page, type ReleaseEntry } from "./parts.ts";
import { qrSvg, qrUrl } from "./qr.ts";

const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;

/** The visitor's own system starts open; runs as the page is parsed, before that part is painted. */
const OPEN_MINE = `<script>document.querySelectorAll("details[data-os]").forEach(function(d){d.open=document.documentElement.classList.contains("is-"+d.dataset.os)})</script>`;

/**
 * The desktop demo. First screen: the visitor's own file in gold and the other systems beside it (on a
 * phone, sending the page to the computer first); then how to open it, what it holds, and the phones.
 */
export function downloadPage(c: Ctx, demo: Demo): Page {
  const { t, loc } = c;
  const files = SYSTEMS.map((s) => {
    const f = demo.files[s.key];
    return `<li class="file-${s.os}"><a class="btn" href="${esc(f.url)}" data-os="${s.os}" download><b>${s.name}</b><small>${c.mb(f.bytes)} ${s.type}</small></a></li>`;
  }).join("\n");
  const how = SYSTEMS.map((s) => `<details data-os="${s.os}"><summary>${fill(t.demo.openOn, { os: s.name })}</summary>${howTo(t, s.os).map((p) => `<p>${esc(p)}</p>`).join("")}</details>`).join("\n");
  const droid = androidHref(loc);
  const main = `<section class="first" id="download">
<div class="first-text">
<h1>${esc(t.demo.title)}</h1>
<p class="lead">${esc(t.play.note)}</p>
${getBlock(c, { all: true })}
<ul class="files">
${files}
</ul>
<p class="fine">${fill(t.demo.version, { version: demo.version })} ${dateOf(loc, demo.date)}${demo.checksums ? ` · <a href="${esc(demo.checksums)}">${esc(t.demo.checksums)}</a>` : ""}</p>
</div>
<div class="crop c-duel"><img src="${asset("fight/standoff.webp")}" width="1280" height="720" alt="${esc(t.fight.alt)}"></div>
</section>
<section class="wrap opens">
${how}
${OPEN_MINE}
</section>
<section class="wrap two">
<div>
<h2>${esc(t.demo.includesTitle)}</h2>
<p>${esc(t.demo.intro)}</p>
</div>
<ul class="list">
${t.demo.includes.map((x) => `<li>${esc(x)}</li>`).join("\n")}
</ul>
</section>
<section class="wrap two">
<h2>${esc(t.demo.phonesTitle)}</h2>
<div>
${droid ? `<p>${esc(t.demo.android)}</p>\n<p class="with-qr"><a class="btn" href="${esc(droid)}"><b>${esc(t.demo.androidLink)}</b></a>${qrButton(t, droid, t.demo.androidLink)}</p>` : ""}
<p>${esc(t.demo.ios)}</p>
</div>
</section>`;
  return frame(c, "download/", { title: t.meta.downloadTitle, description: t.meta.downloadDescription, main });
}

/** A real screenshot of one step of the Android guide; the button to press is outlined in green in the picture. */
type Shot = { step: number; file: string; w: number; h: number; caption: string };

/**
 * Playing on Android. First screen: the free demo in its three steps, each with its button (and, on a
 * computer, the QR that opens this page on the phone). Then the pictures of Google's pages, the full
 * game's own closed test, where the price screen is explained before it appears, and the help.
 */
export function betaPage(c: Ctx, beta: NonNullable<typeof BETA>): Page {
  const { t } = c, b = t.beta;
  // Google's pages open in a new tab: the guide has to stay at hand for the next step.
  const out = (cls: string, href: string, label: string) =>
    `<p class="with-qr"><a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener"><b>${esc(label)}</b></a>${qrButton(t, href, label)}</p>`;
  const shot = (s: Shot) =>
    `<figure><a href="${asset(`img/${s.file}`)}"><img src="${asset(`img/${s.file}`)}" width="${s.w}" height="${s.h}" loading="lazy" decoding="async" alt="${esc(s.caption)}"></a><figcaption><b>${s.step}</b><span>${esc(s.caption)}</span></figcaption></figure>`;
  const step = (title: string, text: string, href: string, label: string, cls: string, tag = "h2") =>
    `<li><${tag}>${esc(title)}</${tag}><p>${esc(text)}</p>${out(cls, href, label)}</li>`;
  const main = `<section class="wrap guide" id="beta">
<div class="guide-head">
<div>
<h1>${esc(t.play.android)}</h1>
<p class="lead">${esc(b.intro)}</p>
<p class="must">${esc(b.sameAccount)}</p>
</div>
<div class="here-qr">${qrSvg(qrUrl(hrefOf(c.loc, "beta/"), SITE))}<span>${esc(t.qr.scan)}</span></div>
</div>
<ol class="steps3">
${step(b.step1Title, b.do1, beta.group, b.step1Link, "cta")}
${step(b.step2Title, b.do2, beta.demoTest, b.demoTestLink, "cta")}
${step(b.do3Title, b.do3, beta.demoInstall, b.demoInstallLink, "cta")}
</ol>
<p class="fine">${esc(b.newTab)}</p>
</section>
<section class="wrap">
<h2>${esc(b.screensTitle)}</h2>
<p class="measure">${esc(b.buttonsNote)}</p>
<div class="shots tests">
${[
  { step: 1, file: "beta-1-group.webp", w: 1100, h: 324, caption: b.shotGroup },
  { step: 1, file: "beta-2-join.webp", w: 735, h: 720, caption: b.shotJoin },
  { step: 2, file: "beta-3-optin.webp", w: 1100, h: 408, caption: b.shotOptin },
  { step: 2, file: "beta-4-tester.webp", w: 1100, h: 471, caption: b.shotTester },
].map(shot).join("\n")}
</div>
</section>
<section class="full" id="full">
<div class="wrap">
<div class="full-head">
<div>
<h2>${esc(b.fullTitle)}</h2>
<p class="lead">${esc(b.fullText)}</p>
<p>${esc(b.note)}</p>
</div>
<div class="pay-note">
<h3>${esc(b.paymentNoticeTitle)}</h3>
<p>${esc(b.paymentNoticeText)} ${mail}</p>
</div>
</div>
<ol class="steps3 steps4">
${step(b.step1Title, b.do1, beta.group, b.step1Link, "btn", "h3")}
${step(b.step2Title, b.step2, beta.test, b.step2Link, "cta", "h3")}
${step(b.step3Title, b.step3, beta.install, b.step3Link, "cta", "h3")}
<li><h3>${esc(b.step4Title)}</h3><p>${esc(b.step4)}</p></li>
</ol>
<div class="shots">
${[
  { step: 3, file: "beta-5-store.webp", w: 720, h: 647, caption: b.shotStore },
  { step: 4, file: "beta-test-card.png", w: 1080, h: 1408, caption: b.testCardCaption },
].map(shot).join("\n")}
</div>
</div>
</section>
<section class="wrap two">
<h2>${esc(b.helpTitle)}</h2>
<div class="opens">
<p>${esc(b.accountHelp)}</p>
<details><summary>${esc(b.unavailableTitle)}</summary><p>${esc(b.unavailableHelp)} ${mail}</p></details>
<details><summary>${esc(b.paymentTitle)}</summary><p>${esc(b.paymentHelp)} ${mail}</p></details>
</div>
</section>`;
  return frame(c, "beta/", { title: t.meta.betaTitle, description: t.meta.betaDescription, main });
}

/**
 * The page a duel link opens: the game shares /duelo/#DB1.<code> and src/site.js reads the code from the
 * fragment, shows it with a copy button, or explains that the link has no code. Without a code the page
 * has nothing to say, so it is noindex and left out of the sitemap.
 */
export function duelPage(c: Ctx): Page {
  const d = c.t.duel;
  const main = `<section class="wrap prose" aria-labelledby="duel-title">
<h1 id="duel-title">${esc(d.title)}</h1>
<noscript><p>${esc(d.needsJs)}</p></noscript>
<div id="duel-ok" hidden>
<p class="lead">${esc(d.lead)}</p>
<textarea id="duel-code" class="duel-code" readonly rows="6" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${esc(d.title)}"></textarea>
<p class="duel-actions"><button type="button" id="duel-copy" class="btn" data-copied="${esc(d.copied)}" data-failed="${esc(d.copyFailed)}"><b>${esc(d.copy)}</b></button> <span id="duel-status" role="status"></span></p>
<p>${esc(d.steps)}</p>
</div>
<div id="duel-bad" hidden>
<h2>${esc(d.noCodeTitle)}</h2>
<p>${esc(d.noCode)}</p>
<p>${esc(d.howTo)}</p>
</div>
<div class="also">
<h2>${esc(d.noGame)}</h2>
${getBlock(c)}
</div>
</section>`;
  return frame(c, "duelo/", { title: c.t.meta.duelTitle, description: c.t.meta.duelDescription, main, noindex: true });
}

/** Files of the press kit, in src/presskit and served from presskit/files/. */
export const PRESS_FILES = {
  logo: "dawnbringer-logo.png",
  icon: "dawnbringer-icon-512.png",
  keyart: "dawnbringer-keyart-1920x1080.png",
  keyartNoLogo: "dawnbringer-keyart-1920x1080-nologo.png",
} as const;
export const ZIP_NAME = "dawnbringer-presskit.zip";

/** The press kit: the zip, the facts, the description, then the pictures and the clip, one file each. */
export function pressPage(c: Ctx): Page {
  const { t, loc } = c;
  const files = `${BASE}presskit/files/`;
  const source = sourceLinks(t), give = donate(c);
  const row = (k: string, v: string) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`;
  const facts = [
    row(t.press.developer, esc(t.press.developerValue)),
    row(t.press.release, esc(t.press.releaseValue)),
    row(t.press.platforms, esc(t.press.platformsValue)),
    row(t.press.price, esc(t.press.priceValue)),
    row(t.press.languages, esc(t.press.languagesValue)),
    ...(source ? [row(t.press.source, source)] : []),
    row(t.press.engine, "Godot 4.5"),
    row(t.press.website, `<a href="${SITE + loc.dir}">${SITE.replace("https://", "")}</a>`),
    row(t.press.contact, mail),
    ...(SOCIALS.length ? [row(t.press.social, SOCIALS.map((s) => `<a href="${s.url}" rel="me noopener">${esc(s.name)}</a>`).join(" · "))] : []),
  ].join("\n");
  const dl = (key: keyof typeof PRESS_FILES, label: string) => `<li><a href="${files}${PRESS_FILES[key]}" download>${esc(label)}</a></li>`;
  const thumbs = SHOTS.map((id, i) => {
    if (HELD_SHOTS.includes(id)) return "";
    const s = t.screens.items[id];
    return `<li><a href="${files}screenshots/${String(i + 1).padStart(2, "0")}_${id}.png" title="${esc(s.caption)}" download><img src="${asset(`shots/${id}.webp`)}" width="640" height="360" loading="lazy" decoding="async" alt="${esc(s.alt)}"></a></li>`;
  }).filter(Boolean).join("\n");
  const main = `<section class="first">
<div class="first-text">
<h1>${esc(t.press.title)}</h1>
<p class="lead">${esc(t.press.intro)}</p>
<p class="solo"><a class="btn" href="${BASE}presskit/${ZIP_NAME}" download><b>${fill(t.press.zip, { size: c.zipSize })}</b></a></p>
</div>
<div class="crop c-art"><img src="${asset("img/hero-2x.webp")}" width="1280" height="720" alt="${esc(t.meta.ogAlt)}"></div>
</section>
<section class="wrap two">
<h2>${esc(t.press.factsTitle)}</h2>
<table class="facts"><tbody>
${facts}
</tbody></table>
</section>
<section class="wrap two">
<h2>${esc(t.press.descriptionTitle)}</h2>
<div>
${t.press.description.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n")}
</div>
</section>
${source ? `<section class="wrap two">
<h2>${esc(t.press.sourceTitle)}</h2>
<div>
<p>${esc(t.press.sourceText)}</p>
<p>${source}</p>${give ? `
${give}` : ""}
</div>
</section>
` : ""}<section class="wrap two">
<h2>${esc(t.features.title)}</h2>
<ul class="list">
${t.features.items.map((f) => `<li>${esc(f)}</li>`).join("\n")}
</ul>
</section>
<section class="wrap">
<h2>${esc(t.press.mediaTitle)}</h2>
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
<h3>${esc(t.press.clipTitle)}</h3>
<video class="clip" controls muted loop playsinline preload="none" width="1280" height="720" poster="${asset("video/clip-poster.webp")}" aria-label="${esc(t.press.clipAlt)}">
<source src="${asset("video/clip.webm")}" type="video/webm">
<source src="${asset("video/clip.mp4")}" type="video/mp4">
${esc(t.press.clipFallback)}
</video>
</section>
<section class="wrap two">
<h2>${esc(t.press.creditsTitle)}</h2>
<ul class="list">
${t.press.credits.map((x) => `<li>${esc(x)}</li>`).join("\n")}
</ul>
</section>
<section class="wrap two">
<h2>${esc(t.press.contactTitle)}</h2>
<p>${esc(t.press.contactText)} ${mail}</p>
</section>`;
  return frame(c, "presskit/", { title: t.meta.pressTitle, description: t.meta.pressDescription, main });
}

/** System names of the platform keys in releases.json ("-demo" stripped first). */
const SYSTEM: Record<string, string> = { android: "Android", ios: "iOS", windows: "Windows", macos: "macOS", linux: "Linux" };

/** Every release with its notes in the page's language (English when a language has none), then the way to play. */
export function changelogPage(c: Ctx, releases: ReleaseEntry[]): Page {
  const { t, loc } = c;
  const items = releases.map((r) => {
    const text = r.notes[loc.code.replace("-", "_")] ?? r.notes.en ?? "";
    const lines = text.split("\n").map((l) => l.replace(/^\s*[-*]\s*/, "").trim()).filter(Boolean);
    // Label full platforms and "-demo" platforms separately so desktop demos are never shown as full builds.
    const systems = [...new Set(Object.keys(r.platforms).map((k) => {
      const demo = k.endsWith("-demo");
      const os = SYSTEM[k.replace(/-demo$/, "")] ?? k;
      return demo ? t.changelog.demoSuffix.replace("{os}", os) : os;
    }))].join("\u00a0· ");
    return `<article class="release" id="v${esc(r.version)}">
<header><h2><a href="#v${esc(r.version)}">${esc(r.version)}</a></h2>
<p>${dateOf(loc, r.date)}</p>
<p>${esc(systems)}</p></header>
<ul class="list">
${lines.map((l) => `<li>${esc(l)}</li>`).join("\n")}
</ul>
</article>`;
  }).join("\n");
  const main = `<div class="wrap changelog">
<h1>${esc(t.changelog.title)}</h1>
<p class="lead">${esc(t.changelog.description)}</p>
${items}
</div>
<section><div class="yes"><h2>${esc(t.last.title)}</h2><p>${esc(t.play.note)}</p>${getBlock(c)}</div></section>`;
  return frame(c, "changelog/", { title: `${t.changelog.title} · Dawnbringer`, description: t.changelog.description, main });
}

/**
 * The privacy policy (src/privacy.md: English, Portuguese, then short parts in the other languages, split
 * at "---" lines), at the URL the Google Play listing points to: privacy.html.
 */
export function privacyPage(c: Ctx, enHtml: string, ptHtml: string, otherHtml = ""): Page {
  const html = `${head({ loc: c.loc, title: "Dawnbringer · Privacy Policy / Política de Privacidade", description: "Privacy policy of the game Dawnbringer. Política de privacidade do jogo Dawnbringer.", path: "privacy.html" })}
<body data-page="privacy">
${topBar(c, null)}
<main id="main" class="wrap prose">
<article>
${enHtml}
</article>
<hr>
<article lang="pt-BR">
${ptHtml}
</article>${otherHtml.trim() ? `\n<hr>\n<article>\n${otherHtml}\n</article>` : ""}
</main>
${footer(c, null)}
</body>
</html>
`;
  return { path: "privacy.html", html };
}

/** GitHub Pages serves 404.html for any missing path; links are absolute, so it works at any depth. */
export function notFoundPage(c: Ctx): Page {
  const { t } = c;
  const html = `${head({ loc: c.loc, title: `${t.meta.notFoundTitle} · Dawnbringer`, description: t.notFound.text, path: "404.html", noindex: true })}
<body data-page="404">
${topBar(c, null)}
<main id="main">
<section class="first">
<div class="first-text">
<h1>${esc(t.meta.notFoundTitle)}</h1>
<p class="lead">${esc(t.notFound.text)}</p>
<p class="solo"><a class="btn" href="${BASE}"><b>${esc(t.notFound.back)}</b></a></p>
<ul class="langs">${LOCALES.map((l) => `<li><a href="${BASE + pathOf(l, "")}" hreflang="${l.code}" lang="${l.code}">${esc(l.name)}</a></li>`).join("")}</ul>
</div>
<div class="crop c-lost"><img src="${asset("lands/hanging-wood-night.webp")}" width="1920" height="1080" alt=""></div>
</section>
</main>
${footer(c, null)}
</body>
</html>
`;
  return { path: "404.html", html };
}
