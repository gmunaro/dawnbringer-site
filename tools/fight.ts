// The fight the home page plays (src/fight.json): who fights, with what, what each recording shows and
// when. Every number the page says about it comes from here, so a new recording changes the JSON and
// the files in src/assets/fight, never the templates, the script or the 14 locales.
import data from "../src/fight.json";

/** One side of the fight as its sheet shows it: `health` is what it brings to the fight, `max` its full bar; `items` are the game's item ids, named in the locales (fight.items). */
export interface Fighter { health: number; max: number; attack: number; items: string[] }

/** What a recording shows from `second` on: the round, each side's health and, once an item changes it, the hunter's attack. */
export type Beat = [second: number, round: number, hunter: number, landlord: number, attack?: number];

/** One recording, assets/fight/<name>.mp4: where it starts, when its outcome is clear and its beats. */
export interface Scene { from: number; verdict: number; beats: Beat[] }

/** The part of the 1280x720 picture that has to stay in view: x, y, width, height. */
export type Focus = [x: number, y: number, w: number, h: number];

export type SceneName = "loss" | "win" | "paid";

export interface Fight {
  /** True while the clips or the numbers are placeholders; tools/check.ts fails on it. */
  provisorio: boolean;
  gold: { purse: number; tithe: number; bounty: number };
  /** Below and above the desktop breakpoint of src/site.css. */
  focus: { narrow: Focus; wide: Focus };
  /** The hunter in the gear that loses and in the gear that wins: one item apart. */
  hunter: { loss: Fighter; win: Fighter };
  landlord: Fighter;
  scenes: Record<SceneName, Scene>;
}

export const FIGHT = data as unknown as Fight;

/** The numbers and item ids the texts use, read off the beats. Throws when the data cannot tell the story the page tells. */
export function facts(f: Fight) {
  const last = f.scenes.loss.beats.at(-1), won = f.scenes.win.beats.at(-1);
  if (!last || last[2] !== 0) throw new Error("fight.json: the last beat of scenes.loss must leave the hunter at 0 health");
  if (!won || won[3] !== 0 || won[2] <= 0) throw new Error("fight.json: the last beat of scenes.win must leave the Landlord at 0 health and the hunter alive");
  for (const w of [f.hunter.loss, f.hunter.win, f.landlord]) if (!(w.max >= w.health)) throw new Error("fight.json: every fighter needs `max`, the full health bar, at or above `health`");
  const [out, ...moreOut] = f.hunter.loss.items.filter((i) => !f.hunter.win.items.includes(i));
  const [into, ...moreIn] = f.hunter.win.items.filter((i) => !f.hunter.loss.items.includes(i));
  if (!out || !into || moreOut.length || moreIn.length) throw new Error("fight.json: hunter.loss and hunter.win must differ by exactly one item");
  const { purse, tithe, bounty } = f.gold;
  return {
    purse, tithe, bounty, rest: purse - tithe, total: purse + bounty,
    round: last[1], foeLeft: last[3], winLeft: won[2],
    outId: out, inId: into,
  };
}
