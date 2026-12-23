// Plays one of the game's Landlords on a <canvas>: its rig (parts, pivots, animations) as tools/art/make.py
// packs it, one sheet of parts and one JSON. The canvas is a square of VIEW rig units with the feet at FEET.
const VIEW = 760, FEET = [380, 700];
const BLEND = 0.25; // seconds from one animation's pose to the next one's
const ease = {
  linear: (f) => f,
  in: (f) => f ** 3,
  out: (f) => 1 - (1 - f) ** 3,
  back: (f) => 1 + 2.70158 * (f - 1) ** 3 + 1.70158 * (f - 1) ** 2,
  anticipate: (f) => 2.70158 * f ** 3 - 1.70158 * f * f,
};
const smooth = (f) => f * f * (3 - 2 * f);
const mix = (a, b, f) => a + (b - a) * f;

/** The [x, y, rotation, scale x, scale y] of a part at second `t` of its track. */
function pose(track, t) {
  if (!track?.length) return [0, 0, 0, 1, 1];
  let i = 0;
  while (i < track.length - 1 && track[i + 1].t <= t) i++;
  const a = track[i], b = track[i + 1] ?? a;
  const f = a === b ? 0 : (ease[b.e] ?? smooth)(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  const flat = (k) => [...(k.p ?? [0, 0]), k.r ?? 0, ...(k.s ?? [1, 1])];
  const to = flat(b);
  return flat(a).map((x, k) => mix(x, to[k], f));
}

/**
 * Loads `base`.json and its sheet (`base`_m.webp when `light`) and returns:
 * draw(ms) paints the canvas at a clock's time; play(name) starts "entrance" or "attack", which fall back to "idle".
 */
export async function puppet(canvas, base, light) {
  const sheet = new Image();
  sheet.src = base + (light ? "_m.webp" : ".webp");
  const [rig] = await Promise.all([fetch(base + ".json").then((r) => r.json()), sheet.decode()]);
  const g = canvas.getContext("2d");
  const parts = Object.fromEntries(rig.parts.map((p) => [p.id, p]));
  const drawn = rig.parts.filter((p) => p.src).sort((a, b) => a.z - b.z);
  const k = light ? 0.5 : 1;
  let name = "idle", start = null, t = 0;
  let last = {}, from = null; // the poses just painted, and the ones a new animation leaves from

  const place = (id, tracks, done) => {
    if (!parts[id]) id = "";
    if (done[id]) return done[id];
    const p = parts[id];
    const parent = p ? place(p.parent === "@" ? "" : p.parent, tracks, done) : undefined;
    const pivot = p?.pivot ?? rig.feet, origin = p ? parts[p.parent]?.pivot ?? rig.feet : [0, 0];
    let q = pose(tracks[id || "root"], t);
    if (from?.[id]) q = q.map((x, i) => mix(from[id][i], x, smooth(Math.min(1, t / BLEND))));
    last[id] = q;
    return (done[id] = new DOMMatrix(parent).translate(pivot[0] - origin[0] + q[0], pivot[1] - origin[1] + q[1]).rotate(q[2]).scale(q[3], q[4]));
  };

  const play = (next) => {
    from = last;
    name = next;
    start = null;
  };
  return {
    play,
    draw(ms) {
      start ??= ms;
      t = (ms - start) / 1000;
      const { length, loop } = rig.anims[name];
      if (t >= length && !loop) { play("idle"); start = ms; t = 0; }
      else if (t >= length) { start += Math.floor(t / length) * length * 1000; t %= length; from = null; }
      const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
      if (canvas.width !== size) canvas.width = canvas.height = size;
      const e = size / VIEW, done = {};
      last = {};
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, size, size);
      g.imageSmoothingQuality = "high";
      const root = new DOMMatrix([e, 0, 0, e, (FEET[0] - rig.feet[0]) * e, (FEET[1] - rig.feet[1]) * e]);
      for (const p of drawn) {
        g.setTransform(root.multiply(place(p.id, rig.anims[name].tracks, done)));
        const [x, y, w, h] = p.src;
        g.drawImage(sheet, x * k, y * k, w * k, h * k, p.box[0] - p.pivot[0], p.box[1] - p.pivot[1], w / rig.e, h / rig.e);
      }
    },
  };
}
