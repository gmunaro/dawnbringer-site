// The home page: the opening, a living painting with the name, the pitch and the way in; the Landlord, whom the
// visitor pays or fights in recordings of the game (src/fight.json); the lands and who rules each one
// (src/landlords.json); the dead hunter that comes back; and the last call. src/home.js moves all of it.
import landlords from "../src/landlords.json";
import { SOCIALS, type Locale } from "./config.ts";
import { facts, FIGHT, type Fighter } from "./fight.ts";
import { asset, dateOf, donate, esc, fill, frame, getBlock, hrefOf, sourceLinks, type Ctx, type Page, type Strings } from "./parts.ts";

/** An item's name and what it does; a missing one fails the build. */
function item(t: Strings, id: string): { name: string; does: string } {
  const items: Record<string, { name: string; does: string } | undefined> = t.fight.items;
  const it = items[id];
  if (!it) throw new Error(`locales: fight.items.${id} is missing (src/fight.json uses it)`);
  return it;
}
const icon = (id: string) => `<img src="${asset(`items/${id}.webp`)}" width="192" height="192" alt="" loading="lazy">`;

/** The buttons that hold everything that moves by itself; one per scene, all for the whole page (src/home.js). */
const halt = (t: Strings) => `<button class="halt" type="button" data-pause="${esc(t.open.pause)}" data-play="${esc(t.open.resume)}" aria-label="${esc(t.open.pause)}" hidden></button>`;

/** A backdrop of the game, edge to edge; `x` is the part (in %) a narrow window keeps. */
const land = (name: string, x = 50) => `<img class="land" src="${asset(`lands/${name}.webp`)}" width="1920" height="1080" alt="" loading="lazy" decoding="async"${x === 50 ? "" : ` style="--x:${x}%"`}>`;

/** A Landlord: a canvas for src/puppet.js, and its picture for a page without script. */
const landlord = (id: string, cls = "") => `<canvas class="body${cls}" data-landlord="${id}" aria-hidden="true"></canvas><noscript><img class="body${cls} on" src="${asset(`landlords/${id}-still.webp`)}" alt=""></noscript>`;

/**
 * The first screen: the game's title painting with the name, what the game is and the button that gets it.
 * The painting is a picture (a framing per window shape) and src/scene.js lays the moving one over it once
 * it has loaded.
 */
function openSection(c: Ctx): string {
  const { t } = c, o = t.open;
  return `<section class="open" id="open">
<picture class="art"><source media="(max-width: 760px) and (min-height: 521px), (max-aspect-ratio: 1/1)" srcset="${asset("scene/still-tall.webp")}"><source media="(max-height: 520px)" srcset="${asset("scene/still-low.webp")}"><img src="${asset("scene/still.webp")}" width="1440" height="900" alt="${esc(o.alt)}" fetchpriority="high"></picture>
<canvas id="scene" aria-hidden="true"></canvas>
<div class="over">
<h1><img src="${asset("img/logo-large.webp")}" srcset="${asset("img/logo-medium.webp")} 760w, ${asset("img/logo-large.webp")} 1268w" sizes="(max-width: 760px) 96vw, 54vw" width="1268" height="352" alt="Dawnbringer" fetchpriority="high"></h1>
<p class="kind">${esc(o.kind)}</p>
<div class="base">
<p class="pitch"><span>${esc(o.choose)}</span> <span>${esc(o.death)}</span></p>
${getBlock(c)}
</div>
</div>
${halt(t)}
</section>`;
}

/**
 * The fight. Its states (ask, run, loss, win, paid) are all in the page: src/home.js sets data-state on the
 * section and CSS shows what each data-on names. They share one grid cell, so the tallest one sets the height
 * and nothing moves when the state changes.
 */
function fightSection(c: Ctx): string {
  const { t } = c, f = t.fight, n = facts(FIGHT);
  const out = item(t, n.outId), into = item(t, n.inId), v = { ...n, in: into.name, out: out.name };
  const button = (go: string, name: string, cls = "") => `<button type="button" class="act-btn${cls}" data-go="${go}">${fill(name, v)}</button>`;
  const side = (name: string, who: Fighter) => `<div class="side"><h3>${esc(name)}</h3><p class="stats"><span><b>${who.health}</b> ${esc(f.health)}</span> <span><b>${who.attack}</b> ${esc(f.attack)}</span></p>
<ul class="gear">${who.items.map((i) => `<li>${icon(i)}<span><b>${esc(item(t, i).name)}</b> <small>${esc(item(t, i).does)}</small></span></li>`).join("")}</ul></div>`;
  const bar = (name: string) => `<p class="bar"><span>${esc(name)}</span><b></b><i></i></p>`;
  const data = { max: [FIGHT.hunter.loss.max, FIGHT.landlord.max], scenes: FIGHT.scenes };
  return `<section class="act" id="fight" data-state="ask" data-weather="dust">
<div class="set">${land("dustfall")}${landlord("hollow_king")}<canvas class="sky" aria-hidden="true"></canvas><img id="end" alt="" hidden><video id="film" muted playsinline preload="none" aria-hidden="true"></video><div class="shade"></div></div>
<div class="bars" data-on="run loss win" aria-hidden="true">${bar(f.you)}<p id="round" data-text="${esc(f.round)}"></p>${bar(f.landlordTerm)}</div>
<div class="say" data-on="ask"><h2>${fill(f.title, v)}</h2>
<p class="note">${esc(f.who)}</p>
<div class="sides">${side(f.you, FIGHT.hunter.loss)}${side(f.landlordTerm, FIGHT.landlord)}</div>
<div class="do">${button("loss", f.fight)}${button("paid", f.pay, " quiet")}</div>
<p class="note small">${esc(f.auto)}</p>
<p class="note nojs">${fill(f.noJs, v)}</p></div>
<div class="say low" data-on="run"><div class="do">${button("skip", f.skip, " quiet")}</div></div>
<div class="say low" data-on="loss"><h2>${fill(f.lossTitle, v)}</h2>
<p class="swap"><span>${icon(n.outId)}${esc(out.name)}</span><i aria-hidden="true">→</i><span>${icon(n.inId)}<span><b>${esc(into.name)}</b> <small>${esc(into.does)}</small></span></span></p>
<div class="do">${button("win", f.swap)}${button("paid", f.pay, " quiet")}</div></div>
<div class="say low" data-on="win"><h2><span>${esc(f.oneItem)}</span> <span>${fill(f.winTitle, v)}</span></h2>
${getBlock(c)}</div>
<div class="say" data-on="paid"><h2>${fill(f.paidTitle, v)}</h2><p class="note">${esc(f.paidText)}</p><div class="do">${button("loss", f.fightInstead)}</div></div>
<p class="sr" id="fight-status" role="status"></p>
<script type="application/json" id="fight-data">${JSON.stringify(data)}</script>
${halt(t)}
</section>`;
}

/** The lands, one screen each in a row that scrolls sideways, with who rules it and what they say to the hunter. */
function landsSection(c: Ctx): string {
  const { t, loc } = c, said = (s: Record<string, string>) => {
    const text = s[loc.code satisfies Locale["code"]];
    if (!text) throw new Error(`src/landlords.json: no ${loc.code} text for "${s.en}"`);
    return esc(text);
  };
  const term = esc(t.fight.landlordTerm.replace(/^The /, ""));
  return `<section class="lands" aria-labelledby="lands-title">
<h2 class="sr" id="lands-title">${esc(t.lands.title)}</h2>
<div class="rail" tabindex="0" role="group" aria-labelledby="lands-title">
${landlords.map((l) => `<article class="act" data-weather="${l.weather}"><div class="set">${land(l.land, l.x)}${landlord(l.id, l.big ? " big" : "")}<canvas class="sky" aria-hidden="true"></canvas><div class="shade"></div></div>
<div class="say"><p class="line"><q>${said(l.line)}</q></p><h3>${said(l.name)}</h3><p class="note small">${term} · ${said(l.region)}</p></div></article>`).join("\n")}
</div>
<div class="places">${landlords.map((l) => `<button type="button"><span>${said(l.region)}</span></button>`).join("")}</div>
${halt(t)}
</section>`;
}

/** The home page. */
export function homePage(c: Ctx): Page {
  const { t, loc } = c;
  const discord = SOCIALS.find((s) => s.name === "Discord");
  const version = c.demo ? `<p class="version">${fill(t.demo.version, { version: c.demo.version })} ${dateOf(loc, c.demo.date)}${c.changelog ? ` · <a href="${hrefOf(loc, "changelog/")}">${esc(t.changelog.more)}</a>` : ""}</p>` : "";
  const source = sourceLinks(t), give = donate(c, "note small");
  // Each donation line makes the last scene taller, so its title stays on the dark ground, below the lit gate.
  const taller = give ? ` style="min-height:calc(100svh + ${110 * (give.split("<p ").length - 1)}px)"` : "";
  const main = `${openSection(c)}
${fightSection(c)}
${landsSection(c)}
<section class="act" id="risen" data-weather="mist">
<div class="set">${land("hanging-wood-night")}<canvas class="body" role="img" aria-label="${esc(t.risen.alt)}"></canvas><noscript><img class="body on" src="${asset("risen-still.webp")}" alt="${esc(t.risen.alt)}"></noscript><canvas class="sky" aria-hidden="true"></canvas><div class="shade"></div></div>
<div class="say"><h2>${esc(t.risen.title)}</h2><p class="note">${esc(t.risen.text)}</p></div>
${halt(t)}
</section>
<section class="act" id="last" data-weather="motes"${taller}>
<div class="set">${land("gate-dawn")}<canvas class="sky" aria-hidden="true"></canvas><div class="shade"></div></div>
<div class="say low"><h2>${esc(t.last.title)}</h2>
<p class="note">${esc(t.last.text)}</p>
${getBlock(c)}
${discord ? `<p class="more"><a href="${discord.url}" rel="me noopener">${esc(t.last.discord)}</a></p>` : ""}
${source ? `<p class="note small">${esc(t.source.text)} ${source}</p>\n${give ? `${give}\n` : ""}` : ""}${version}</div>
${halt(t)}
</section>
<script type="module" src="${asset("home.js")}"></script>`;
  return frame(c, "", { title: t.meta.title, description: t.meta.description, main });
}
