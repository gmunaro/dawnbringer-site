// The home page: the opening, a living painting with the name, the pitch and the way in; then the Landlord,
// whom the visitor pays or fights in recordings of the game (src/fight.json, src/assets/fight).
import { SOCIALS } from "./config.ts";
import { facts, FIGHT, type Fighter, type Focus, type SceneName } from "./fight.ts";
import { asset, dateOf, esc, fill, frame, getBlock, hrefOf, type Ctx, type Page, type Strings } from "./parts.ts";

/** An item's name and, for the items the sheets explain, what it does; a missing one fails the build. */
function item(t: Strings, id: string): { name: string; does?: string } {
  const items: Record<string, { name: string; does?: string } | undefined> = t.fight.items;
  const it = items[id];
  if (!it) throw new Error(`locales: fight.items.${id} is missing (src/fight.json uses it)`);
  return it;
}

/** What a side carries: the item to notice with what it does, then the names of the others in one line. */
function itemList(t: Strings, ids: string[], main: string, cls = ""): string {
  const { name, does } = item(t, main), rest = ids.filter((id) => id !== main).map((id) => item(t, id).name);
  if (!does) throw new Error(`locales: fight.items.${main}.does is missing (the fight turns on that item)`);
  return `<ul class="gear${cls}"><li><b>${esc(name)}</b> <span>${esc(does)}</span></li>${rest.length ? `<li class="rest">${esc(rest.join(" · "))}</li>` : ""}</ul>`;
}

/** The recordings' numbers for src/site.js, which plays them and keeps the sheets in step. */
const script = () => `<script type="application/json" id="fight-data">${JSON.stringify({
  max: { loss: FIGHT.hunter.loss.max, win: FIGHT.hunter.win.max, landlord: FIGHT.landlord.max },
  attack: { loss: FIGHT.hunter.loss.attack, win: FIGHT.hunter.win.attack },
  scenes: Object.fromEntries((Object.keys(FIGHT.scenes) as SceneName[]).map((n) => [n, { ...FIGHT.scenes[n], src: asset(`fight/${n}.mp4`), still: asset(`fight/${n}.webp`) }])),
  standoff: asset("fight/standoff.mp4"),
})}</script>`;

/**
 * The first screen. Its states (ask, run, loss, win, paid) are all in the page: src/site.js sets
 * data-state on the section and CSS shows the texts and buttons whose data-on names it. They share one
 * grid cell, so the tallest one sets the height and nothing moves when the state changes.
 */
function fightSection(c: Ctx): string {
  const { t } = c, f = t.fight, n = facts(FIGHT);
  const names = { in: item(t, n.inId).name, out: item(t, n.outId).name, inDoes: item(t, n.inId).does ?? "" };
  const v = { ...n, ...names };
  const say = (on: string, title: string, text: string, tag = "p") => `<div class="say" data-on="${on}"><${tag} class="big">${fill(title, v)}</${tag}><p>${fill(text, v)}</p></div>`;
  const button = (cls: string, go: string, name: string, sub = "", values: Record<string, string | number> = v) =>
    `<button type="button" class="${cls}" data-go="${go}"><b>${fill(name, values)}</b>${sub ? `<small>${fill(sub, values)}</small>` : ""}</button>`;
  const fork = (on: string, ...buttons: string[]) => `<div class="fork${buttons.length === 1 ? " solo" : ""}" data-on="${on}">${buttons.join("")}</div>`;
  const crop = (p: string, [x, y, w, h]: Focus) => `--${p}x:${x};--${p}y:${y};--${p}w:${w};--${p}h:${h}`;
  const bar = (who: Fighter) => `<p class="hp" style="--v:${(who.health / who.max).toFixed(3)}"><i></i><i></i><span>${esc(f.health)} <span class="of"><b class="now">${who.health}</b>${who.health < who.max ? `/${who.max}` : ""}</span><span class="atk-in">${esc(f.attack)} <b class="hits">${who.attack}</b></span></span></p>`;
  const attack = (who: Fighter) => `<p class="atk">${esc(f.attack)} <b class="hits">${who.attack}</b></p>`;
  const gold = (amount: number, on: string) => `<span data-on="${on}">${fill(f.gold, { n: amount })}</span>`;
  return `<section class="decide" id="fight" data-state="ask" data-gear="loss">
<div class="tell">
<p class="genre">${esc(f.genre)}</p>
<div class="says">
${say("ask", f.title, f.text, "h2")}
${say("run", f.runTitle, f.runText)}
${say("loss", f.lossTitle, f.lossText)}
${say("win", f.winTitle, f.winText)}
${say("paid", f.paidTitle, f.paidText)}
</div>
</div>
<div class="play">
<div class="stage">
<div class="film" style="${crop("n", FIGHT.focus.narrow)};${crop("w", FIGHT.focus.wide)}">
<img src="${asset("fight/standoff.webp")}" width="1280" height="720" fetchpriority="high" alt="${esc(f.alt)}">
<video id="idle" muted loop playsinline preload="none" width="1280" height="720" aria-hidden="true"></video>
<video id="act" muted playsinline preload="none" width="1280" height="720" aria-label="${esc(f.clip)}"></video>
</div>
<p class="round" id="round" data-text="${esc(f.round)}" aria-hidden="true" hidden></p>
<button class="pause is-paused" id="pause" type="button" data-play="${esc(f.playVideo)}" data-pause="${esc(f.pauseVideo)}" aria-label="${esc(f.playVideo)}"></button>
</div>
<div class="sheets">
<section class="sheet" id="hunter">
<h2>${esc(f.you)}</h2>
<p class="who states">${gold(n.purse, "ask run")}${gold(0, "loss")}${gold(n.total, "win")}${gold(n.rest, "paid")}</p>
${bar(FIGHT.hunter.loss)}
${attack(FIGHT.hunter.loss)}
<div class="gears">${itemList(t, FIGHT.hunter.loss.items, n.outId, " gear-loss")}${itemList(t, FIGHT.hunter.win.items, n.inId, " gear-win")}</div>
</section>
<section class="sheet foe" id="landlord">
<h2>${esc(f.landlordTerm)}</h2>
<p class="who">${esc(f.landlordIs)}</p>
${bar(FIGHT.landlord)}
${attack(FIGHT.landlord)}
<div class="gears">${itemList(t, FIGHT.landlord.items, FIGHT.landlord.items[0]!)}</div>
</section>
</div>
<div class="forks">
${fork("ask", button("pay", "paid", f.pay, f.paySub), button("go", "loss", f.fight, f.fightSub))}
${fork("run", button("pay", "skip", f.skip))}
${fork("loss", button("pay", "paid", f.payInstead, f.paySub), button("go", "win", f.change, f.changeSub))}
${fork("win", button("pay", "loss", f.again, f.changeSub, { in: names.out, out: names.in }))}
${fork("paid", button("go", "loss", f.fightInstead, f.fightSub))}
<p class="nojs">${fill(f.noJs, v)}</p>
</div>
<p class="sr" id="fight-status" role="status"></p>
</div>
${script()}
</section>`;
}

/** A 1280x720 picture of the game cut to the part that matters; the cut (`c-<id>`) is in src/site.css. */
const picture = (c: Ctx, id: string, alt: string) =>
  `<div class="crop c-${id}"><img src="${c.shot(id)}" width="1280" height="720" loading="lazy" decoding="async" alt="${esc(alt)}"></div>`;

/**
 * The first screen: the game's title painting with the name, what the game is and the button that gets it.
 * The painting is a picture (a framing per window shape) and src/scene.js lays the moving one over it once
 * the page is ready. The pause button stops everything that moves on its own in the page.
 */
function openSection(c: Ctx): string {
  const { t } = c, o = t.open;
  return `<section class="open" id="open">
<picture class="art"><source media="(max-width: 760px), (max-aspect-ratio: 1/1)" srcset="${asset("scene/still-tall.webp")}"><source media="(max-height: 520px)" srcset="${asset("scene/still-low.webp")}"><img src="${asset("scene/still.webp")}" width="1440" height="900" alt="${esc(o.alt)}" fetchpriority="high"></picture>
<canvas id="scene" data-src="${asset("scene.js")}" aria-hidden="true"></canvas>
<div class="over">
<h1><img src="${asset("img/logo-large.webp")}" width="1268" height="352" alt="Dawnbringer"></h1>
<p class="kind">${esc(o.kind)}</p>
<div class="base">
<p class="pitch"><span>${esc(o.choose)}</span> <span>${esc(o.death)}</span></p>
${getBlock(c)}
</div>
</div>
<button class="halt" type="button" data-pause="${esc(o.pause)}" data-play="${esc(o.resume)}" aria-label="${esc(o.pause)}" hidden></button>
</section>`;
}

/** The home page: the opening, the fight, the warning, home or onward, the hunter that comes back, and the last call. */
export function homePage(c: Ctx): Page {
  const { t, loc } = c;
  const discord = SOCIALS.find((s) => s.name === "Discord");
  const version = c.demo ? `<p class="version">${fill(t.demo.version, { version: c.demo.version })} ${dateOf(loc, c.demo.date)}${c.changelog ? ` · <a href="${hrefOf(loc, "changelog/")}">${esc(t.changelog.more)}</a>` : ""}</p>` : "";
  const main = `${openSection(c)}
${fightSection(c)}
<section class="ask">
${picture(c, "card", t.warn.alt)}
<div class="text"><h2>${esc(t.warn.title)}</h2><p>${esc(t.warn.text)}</p></div>
</section>
<section class="road">
<h2>${esc(t.road.title)}</h2>
<div class="ways">
<div class="way home">${picture(c, "camp", t.road.homeAlt)}<h3>${esc(t.road.home)}</h3><p>${esc(t.road.homeText)}</p></div>
<div class="way on">${picture(c, "night", t.road.onAlt)}<h3>${esc(t.road.on)}</h3><p>${esc(t.road.onText)}</p></div>
</div>
</section>
<section class="ask flip">
${picture(c, "risen", t.risen.alt)}
<div class="text"><h2 id="risen" data-lost="${esc(t.risen.titleLost)}">${esc(t.risen.title)}</h2><p>${esc(t.risen.text)}</p></div>
</section>
<section class="last">
<div class="yes">
<h2>${esc(t.last.title)}</h2>
<p class="note">${esc(t.play.note)}</p>
${getBlock(c)}
${version}
</div>
${discord ? `<div class="no"><h2>${esc(t.last.notToday)}</h2><a class="btn" href="${discord.url}" rel="me noopener"><b>${esc(t.last.discord)}</b></a></div>` : ""}
</section>`;
  return frame(c, "", { title: t.meta.title, description: t.meta.description, main });
}
