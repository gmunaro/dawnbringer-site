// What moves on the home page (tools/home.ts): the opening's living painting, the weather and the Landlords of
// each scene, the fight, the row of lands and the hunter that comes back. Only what is on the screen moves, the
// .halt buttons hold all of it, and with reduced motion each scene is drawn once and stays still.
import { puppet } from "./puppet.js";

const $ = (s, from = document) => from.querySelector(s);
const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const saving = navigator.connection?.saveData === true;
const light = innerWidth <= 760; // phones get the half-size sheets
const here = (p) => new URL(p, import.meta.url).href;

let held = false; // the visitor paused the page
const still = () => held || calm.matches;

// ---- Weather. Every speck's place is a function of its number and the time, so nothing is stored.
const WEATHER = {
  dust: { n: 60, colour: "236,206,150", r: [1, 2.6], vx: [-16, -5], vy: [4, 14], a: 0.55 },
  motes: { n: 46, colour: "255,214,130", r: [1, 2.8], vx: [-5, 5], vy: [-14, -4], a: 0.6 },
  ember: { n: 80, colour: "255,140,60", r: [1, 3], vx: [-10, 22], vy: [-70, -22], a: 0.8 },
  rain: { n: 130, colour: "170,180,240", r: [0.8, 1.4], vx: [-70, -60], vy: [620, 860], a: 0.26, streak: 22 },
  mist: { n: 14, colour: "120,160,160", r: [90, 200], vx: [-12, -4], vy: [-1, 1], a: 0.07 },
};
const chance = (i) => { const x = Math.sin(i * 91.17) * 43758.5453; return x - Math.floor(x); };
const between = ([a, b], f) => a + (b - a) * f;
const wrap = (x, n) => ((x % n) + n) % n;
const specks = {};
/** A soft round spot of a colour, painted once and stamped for every speck. */
function speck(colour) {
  if (specks[colour]) return specks[colour];
  const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), g = c.getContext("2d");
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `rgb(${colour})`);
  fade.addColorStop(1, `rgba(${colour},0)`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return (specks[colour] = c);
}
/** Sizes a canvas to its box and returns its context, cleared, in CSS pixels. */
function clear(canvas, most) {
  const d = Math.min(devicePixelRatio || 1, most), W = canvas.clientWidth, H = canvas.clientHeight, g = canvas.getContext("2d");
  if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, W, H);
  return { g, W, H };
}
function weather(canvas, kind, t) {
  const k = WEATHER[kind], { g, W, H } = clear(canvas, 1.5), spot = speck(k.colour);
  g.strokeStyle = `rgb(${k.colour})`;
  for (let i = 0; i < (W < 760 ? k.n / 2 : k.n); i++) {
    const r = between(k.r, chance(i)), M = r + 30;
    const x = wrap(chance(i + 200) * W + between(k.vx, chance(i + 400)) * t + (k.streak ? 0 : 12 * Math.sin(t * 0.6 + i)), W + 2 * M) - M;
    const y = wrap(chance(i + 600) * H + between(k.vy, chance(i + 800)) * t, H + 2 * M) - M;
    g.globalAlpha = k.a * (0.45 + 0.55 * chance(i + 900)) * (k.streak || kind === "mist" ? 1 : 0.6 + 0.4 * Math.sin(t * 1.7 + i * 2.3));
    if (k.streak) { g.lineWidth = r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - k.streak); g.stroke(); }
    else g.drawImage(spot, x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  }
}

// ---- The hunter that comes back: its walk (src/assets/risen.webp, 16 frames in rows of 8) and the coins that
// fall from the purse on its belt. PURSE is where, in parts of a frame, as in tools/art/make.py.
const PURSE = [0.6, 0.62], GROUND = 0.94;
async function risen(canvas) {
  const load = async (src) => { const im = new Image(); im.src = here(src); await im.decode(); return im; };
  const [walk, coin] = await Promise.all([load(light ? "risen_m.webp" : "risen.webp"), load("items/coin.webp")]);
  const w = walk.width / 8, h = walk.height / 2;
  return {
    draw(ms) {
      const { g, W, H } = clear(canvas, 2), t = ms / 1000, frame = Math.floor(t * 11) % 16;
      const high = H, wide = high * (w / h), left = (W - wide) / 2;
      g.drawImage(walk, (frame % 8) * w, Math.floor(frame / 8) * h, w, h, left, 0, wide, high);
      // Each coin drops, bounces twice, lies there a while and is gone before its turn comes again.
      const x0 = left + PURSE[0] * wide, y0 = PURSE[1] * high, floor = GROUND * high, size = high * 0.034, COINS = 9, EVERY = 0.55;
      for (let i = 0; i < COINS; i++) {
        const life = COINS * EVERY, age = wrap(t - i * EVERY, life), turn = Math.floor((t - i * EVERY) / life) * COINS + i;
        const fall = Math.sqrt((2 * (floor - y0)) / (high * 1.5)), hop = [fall, 0.34, 0.18];
        let left_ = age, y = floor, spin = 1;
        if (left_ < hop[0]) { y = y0 + 0.75 * high * left_ * left_; spin = Math.abs(Math.cos(left_ * 13 + turn)); }
        else {
          left_ -= hop[0];
          for (const d of hop.slice(1)) {
            if (left_ < d) { y = floor - 4 * (d * d * high * 0.19) * (left_ / d) * (1 - left_ / d); spin = 0.35 + 0.3 * Math.abs(Math.cos(left_ * 17 + turn)); left_ = -1; break; }
            left_ -= d;
          }
          if (left_ >= 0) spin = 0.34;
        }
        const roll = Math.min(age, fall + 0.52), x = x0 + (chance(turn + 31) - 0.42) * wide * 0.42 * roll;
        const rest = y === floor ? (chance(turn + 7) - 0.3) * high * 0.02 : 0;
        g.globalAlpha = Math.min(1, age * 14, (life - age) * 2.5);
        g.drawImage(coin, x - size / 2, y + rest - (size * spin) / 2, size, size * spin);
      }
      g.globalAlpha = 1;
    },
  };
}

// ---- The scenes: each .act has a canvas for its weather and, some, a canvas for who stands there.
// `part` is how much of it is on the screen.
const acts = $$(".act").map((el) => ({ el, part: 0, who: null, asked: null, sky: $(".sky", el) }));
let clock = 0, before = 0; // the page's own time, which stops while it is held
function paint(act) {
  if (!act.el.classList.contains("filmed")) act.who?.draw(clock);
  if (act.sky) weather(act.sky, act.el.dataset.weather, clock / 1000 + 20);
}
/** Shows who stands in a scene. The Landlords of the lands walk in, once a quarter of their scene is in sight. */
function enter(act) {
  const c = $(".body", act.el), walks = act.el.id !== "fight" && act.who?.play && !still();
  if (!act.who || c.classList.contains("on") || (walks && act.part < 0.25)) return;
  if (walks) act.who.play("entrance");
  paint(act);
  c.classList.add("on");
}
/** Loads who stands in a scene, once. */
function wake(act) {
  const c = $(".body", act.el);
  act.asked ??= !c ? Promise.resolve() : (c.dataset.landlord ? puppet(c, here(`landlords/${c.dataset.landlord}`), light) : risen(c)).then((who) => {
    act.who = who;
    enter(act);
  }).catch(() => { act.asked = null; }); // the scene stays without it; the next time it is seen it tries again
}
function tick(ms) {
  running = !still() && acts.some((a) => a.part);
  if (!running) return;
  clock += Math.min(100, ms - before);
  before = ms;
  for (const act of acts) if (act.part) paint(act);
  requestAnimationFrame(tick);
}
let running = false;
function run() {
  if (still() || running) return;
  running = true;
  before = performance.now();
  requestAnimationFrame(tick);
}
const byEl = new Map(acts.map((a) => [a.el, a]));
const watch = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const act = byEl.get(e.target);
    act.part = e.intersectionRatio; // 0 for the next land, which only touches the edge of the screen
    if (!act.part) continue;
    enter(act);
    paint(act);
  }
  run();
}, { threshold: [0, 0.01, 0.25] });
for (const a of acts) watch.observe(a.el);
addEventListener("resize", () => { for (const a of acts) if (a.part) paint(a); });

// Who stands in a scene loads a little before it is reached, and the next land's before the swipe. None of it
// starts until the opening's painting has loaded or the visitor scrolls, whichever comes first.
const near = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.intersectionRatio) continue;
    wake(byEl.get(e.target));
    const next = e.target.closest(".rail") && byEl.get(e.target.nextElementSibling);
    if (next) wake(next);
  }
}, { rootMargin: "300px 0px", threshold: [0, 0.01] });
const load = () => { for (const a of acts) near.observe(a.el); };
if (scrollY > 0) load(); else addEventListener("scroll", load, { once: true, passive: true });

// ---- The opening (src/scene.js), once its still picture and the name are on the screen; the still stays until
// the painting is ready, and for good with reduced motion or data saving.
const art = $("#scene");
let opening = null, asked = false, openSeen = true;
async function open() {
  await Promise.allSettled($$("#open img").map((im) => im.decode()));
  if (asked || calm.matches || saving) return load();
  asked = true;
  try {
    const { scene } = await import(here("scene.js"));
    opening = await scene(art, { light: innerWidth <= 480 });
    if (opening) art.classList.add("on");
    art.addEventListener("webglcontextlost", () => art.classList.remove("on")); // the still picture again
  } catch { /* the still picture stays */ }
  load();
  sync();
}

/** The buttons and links a person can see and reach inside `el`. */
const inSight = (el) => $$("button, a[href]", el).filter((b) => b.getClientRects().length && getComputedStyle(b).visibility === "visible");

// ---- The pause buttons, one in each scene, all of them for the whole page.
const halts = $$(".halt");
function sync() {
  opening?.go(!still() && openSeen);
  for (const b of halts) {
    if (calm.matches && b === document.activeElement) inSight(b.parentElement).find((x) => x !== b)?.focus({ preventScroll: true });
    b.hidden = calm.matches;
    b.classList.toggle("is-paused", held);
    b.setAttribute("aria-label", held ? b.dataset.play : b.dataset.pause);
  }
  if (held) film.pause();
  else if (name && !told && filmSeen) film.play().catch(() => {});
  for (const a of acts) enter(a);
  run();
}
for (const b of halts) b.addEventListener("click", () => { held = !held; sync(); });
calm.addEventListener("change", () => { open(); if (calm.matches && name && !told) skip(); sync(); });

// ---- The fight (src/fight.json). A choice sets data-state on the section, whose texts and buttons CSS then
// shows, and plays the recording while the bars follow its beats: [second, round, hunter's health, Landlord's].
// With reduced motion or data saving a choice goes straight to the outcome's last picture.
const fight = $("#fight"), film = $("#film"), end = $("#end"), round = $("#round"), status = $("#fight-status");
const { max, scenes } = JSON.parse($("#fight-data").textContent);
const stands = matchMedia("(max-width: 760px) and (min-height: 521px), (max-aspect-ratio: 1/1)");
const src = (kind) => here(`fight/${name}${stands.matches ? "-tall" : ""}.${kind}`);
let name = "", told = false, filmSeen = true;

function show(t) {
  const { beats } = scenes[name];
  const [, n, ...health] = beats.findLast((b) => b[0] <= t + 0.02) ?? beats[0];
  round.textContent = round.dataset.text.replace("{n}", n);
  $$(".bar", fight).forEach((bar, i) => {
    $("b", bar).textContent = `${health[i]} / ${max[i]}`;
    bar.style.setProperty("--v", health[i] / max[i]);
  });
}
/** Changes the state; when the focused button leaves with the old one, focus goes to the first one shown in the new state. */
function state(next) {
  const had = fight.contains(document.activeElement) && document.activeElement.closest("[data-on]");
  fight.dataset.state = next;
  if (had && !had.matches(`[data-on~="${next}"]`)) $$(`[data-on~="${next}"]`, fight).flatMap(inSight)[0]?.focus({ preventScroll: true });
}
function tell() {
  told = true;
  end.src = src("webp"); // its last picture, for when the next clip takes its place
  end.hidden = film.classList.contains("on"); // the clip itself rises to the words; two of them would show double
  fight.classList.add("filmed"); // whoever stood there is in the picture now
  show(Infinity);
  state(name);
  status.textContent = $(`.say[data-on="${name}"] h2`).textContent;
  if (name === "loss" && !saving) document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: here(`fight/win${stands.matches ? "-tall" : ""}.mp4`) }));
}
/** The outcome without the clip: its last picture and its numbers. */
function skip() {
  film.pause();
  film.classList.remove("on");
  tell();
}
let following = 0;
function follow() {
  cancelAnimationFrame(following);
  if (told || !name) return;
  show(film.currentTime);
  if (film.currentTime >= scenes[name].verdict) return tell();
  if (!film.paused) following = requestAnimationFrame(follow);
}
function choose(next) {
  status.textContent = "";
  if (next === "paid") {
    name = "";
    film.pause();
    film.classList.remove("on");
    end.hidden = true;
    fight.classList.remove("filmed");
    paint(byEl.get(fight));
    state("paid");
    status.textContent = $('.say[data-on="paid"] h2').textContent;
    return;
  }
  if (told) { end.hidden = false; end.offsetWidth; } // laid out where the clip stands, so it moves from there
  name = next;
  told = false;
  if (held) { held = false; sync(); }
  if (calm.matches || saving) return skip();
  // The Landlord strikes while the clip loads; after a fight, that one's last picture waits instead.
  film.classList.remove("on");
  if (end.hidden) byEl.get(fight).who?.play("attack");
  show(0);
  state("run");
  film.src = src("mp4");
  film.play().catch(() => { if (name === next && !told && !held && filmSeen) skip(); });
}
film.addEventListener("playing", () => { film.classList.add("on"); fight.classList.add("filmed"); follow(); });
film.addEventListener("ended", () => { if (!told && name) tell(); });
film.addEventListener("error", () => { if (!told && name) skip(); });
fight.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]")?.dataset.go;
  if (go) go === "skip" ? skip() : choose(go);
});
// Nothing plays off the screen.
new IntersectionObserver(([e]) => {
  filmSeen = e.isIntersecting;
  if (!name || told) return;
  if (!filmSeen) film.pause(); else if (!held) film.play().catch(() => {});
}).observe(fight);
new IntersectionObserver(([e]) => { openSeen = e.isIntersecting; opening?.go(!still() && openSeen); }).observe(art);

// ---- The lands: a row that scrolls sideways by itself; the names under it go to each one.
const rail = $(".rail"), places = $$(".places button");
const mark = () => {
  const at = Math.round(Math.abs(rail.scrollLeft) / rail.clientWidth);
  places.forEach((b, i) => (i === at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
};
places.forEach((b, i) => b.addEventListener("click", () => rail.scrollTo({ left: i * rail.clientWidth, behavior: calm.matches ? "auto" : "smooth" })));
rail.addEventListener("scroll", mark, { passive: true });
mark();

sync();
open();
document.documentElement.classList.add("live"); // without it src/site.js shows the page for no script
