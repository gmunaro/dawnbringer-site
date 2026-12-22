// The fight the home page plays (src/fight.json, written by tools/art/fight.py from the recordings): who fights,
// with what, and what each clip shows and when. Every number the page says about it comes from here, so a new
// recording changes the JSON and the files in src/assets/fight, never the templates, the script or the 14 locales.
import data from "../src/fight.json";

/** One side of the fight: `health` is what it brings, `max` its full bar; `items` are the game's item ids, named in the locales (fight.items). */
export interface Fighter { health: number; max: number; attack: number; items: string[] }

/** What a clip shows from `second` on: the round and each side's health. */
export type Beat = [second: number, round: number, hunter: number, landlord: number];

/** One clip, assets/fight/<name>.mp4 (and <name>-tall for windows that stand): when its outcome is clear, and its beats. */
export interface Scene { verdict: number; beats: Beat[] }

export interface Fight {
  gold: { purse: number; tithe: number; bounty: number };
  /** The hunter in the gear that loses and in the gear that wins: one item apart. */
  hunter: { loss: Fighter; win: Fighter };
  landlord: Fighter;
  scenes: { loss: Scene; win: Scene };
}

export const FIGHT = data as unknown as Fight;

/** The numbers and item ids the texts use, read off the beats. Throws when the data cannot tell the story the page tells. */
export function facts(f: Fight) {
  const last = f.scenes.loss.beats.at(-1), won = f.scenes.win.beats.at(-1);
  if (!last || last[2] !== 0) throw new Error("fight.json: the last beat of scenes.loss must leave the hunter at 0 health");
  if (!won || won[3] !== 0 || won[2] <= 0) throw new Error("fight.json: the last beat of scenes.win must leave the Landlord at 0 health and the hunter alive");
  const [out, ...moreOut] = f.hunter.loss.items.filter((i) => !f.hunter.win.items.includes(i));
  const [into, ...moreIn] = f.hunter.win.items.filter((i) => !f.hunter.loss.items.includes(i));
  if (!out || !into || moreOut.length || moreIn.length) throw new Error("fight.json: hunter.loss and hunter.win must differ by exactly one item");
  if (f.hunter.loss.max !== f.hunter.win.max) throw new Error("fight.json: hunter.loss and hunter.win must have the same max, the full bar the page draws");
  const { purse, tithe } = f.gold;
  return { purse, tithe, rest: purse - tithe, round: last[1], foeLeft: last[3], winLeft: won[2], outId: out, inId: into };
}
