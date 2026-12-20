/*
 * What's kept between visits: who you are, where you are, what you carry, and every flag the
 * story has set. Kept in the browser's own storage (and simply not kept, where that's refused).
 */
import type { Look } from "../bloom/art/character";
import type { Arm, Colors } from "./art/garb";
import type { BeastRec } from "./pack";

export type Save = {
  v: 3;
  /** The optional Castle Black start has its own slot. Existing tales keep their key. */
  slot?: "wall";
  name: string;
  look: Look;
  place: string;
  /** Where you stand, in world units, and which way you face. */
  x: number;
  y: number;
  facing: 0 | 1 | 2 | 3;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  gold: number;
  /** What's in your hand, and whether you carry a shield. */
  arm: Arm;
  shield: boolean;
  /** Your house's colors (on your cloak, surcoat and shield). */
  colors: Colors;
  house: string;
  /** Your beasts, living and fallen. */
  beasts: BeastRec[];
  sigils: string[];
  items: Record<string, number>;
  flags: Record<string, number | string | boolean>;
  /** Standing with each house (-100..100). */
  standing: Record<string, number>;
  /** Places you've seen. */
  seen: string[];
  /** Minutes played. */
  played: number;
  /** Days on the road (a day passes with each long ride, and each night slept). */
  day: number;
};

const KEY = "throne-bound-save-v3";

export function newSave(name: string, look: Look): Save {
  return {
    v: 3,
    name,
    look,
    place: "chamber",
    x: 0,
    y: 0,
    facing: 0,
    hp: 30,
    maxHp: 30,
    level: 1,
    xp: 0,
    gold: 3000,
    arm: "dagger",
    shield: false,
    colors: { field: "#e9e6df", charge: "#6f757d", sigil: "wolf" },
    house: "stark",
    beasts: [],
    sigils: [],
    items: { bandage: 3 },
    flags: {},
    standing: { stark: 70, tully: 30, arryn: 30, lannister: -40, bolton: -40 },
    seen: [],
    played: 0,
    day: 1,
  };
}

function key(slot?: Save["slot"]) {
  return slot === "wall" ? KEY + "-wall" : KEY;
}

export function loadSave(slot?: Save["slot"]): Save | null {
  try {
    const raw = localStorage.getItem(key(slot));
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    return s && s.v === 3 && s.slot === slot ? s : null;
  } catch {
    return null;
  }
}

export function storeSave(s: Save) {
  try {
    localStorage.setItem(key(s.slot), JSON.stringify(s));
  } catch {
    // (Nowhere to keep it here: the game goes on, and simply starts afresh next time.)
  }
}

export function clearSave(slot?: Save["slot"]) {
  try {
    localStorage.removeItem(key(slot));
  } catch {
    // (As above.)
  }
}

export const flag = (s: Save, k: string) => Boolean(s.flags[k]);
