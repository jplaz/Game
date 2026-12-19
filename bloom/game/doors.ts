/*
 * Going in at a door, and coming out of one: which door on the map is the way into a building
 * (the building's own, or the door painted just where the way in is), where she stands to open
 * it (in front of it, not up against the wall), and how it goes: the door swings open, she steps
 * through it and is gone; coming out, she steps out of it, and it swings shut behind her.
 */
import type { Tile } from "../engine/core";
import type { DoorShape, SpriteDef } from "../engine/sprites";
import { TILE, type Exit } from "../content/areas/types";

/** A building on the map, as far as its door goes. */
export type Building = { id: string; x: number; y: number; sprite: SpriteDef; enter?: string };

/** A door on the map: whose it is, its shape, where its picture's top-left is, the middle of its threshold, and the building's foot. */
export type DoorHere = { id: string; door: DoorShape; x0: number; y0: number; sill: [number, number]; foot: number };

export function placeDoor(b: Building): DoorHere | null {
  const d = b.sprite.door;
  if (!d) return null;
  const x0 = b.x - b.sprite.ax;
  const y0 = b.y - b.sprite.ay;
  // (On a crooked house the door leans over with the wall, but its foot's where it's painted.)
  return { id: b.id, door: d, x0, y0, sill: [x0 + d.x + d.w / 2, y0 + d.y + d.h], foot: b.y };
}

/**
 * The door that's the way in, for a way out of here into a building: the building's own (the one
 * that says it's the way in there), or else a door painted just where the way in is (across the
 * way in's squares, its threshold along their foot).
 */
export function doorFor(e: Exit, buildings: readonly Building[]): DoorHere | null {
  const own = buildings.find((b) => b.enter === e.id && b.sprite.door);
  if (own) return placeDoor(own);
  const xs = e.tiles.map(([x]) => x);
  const ys = e.tiles.map(([, y]) => y);
  const left = Math.min(...xs) * TILE - TILE / 2;
  const right = (Math.max(...xs) + 1) * TILE + TILE / 2;
  const top = Math.min(...ys) * TILE;
  const bottom = (Math.max(...ys) + 1) * TILE + TILE / 2;
  const mid = ((Math.min(...xs) + Math.max(...xs) + 1) * TILE) / 2;
  let best: DoorHere | null = null;
  for (const b of buildings) {
    const d = placeDoor(b);
    if (!d) continue;
    const [sx, sy] = d.sill;
    if (sx < left || sx > right || sy < top || sy > bottom) continue;
    if (!best || Math.abs(sx - mid) < Math.abs(best.sill[0] - mid)) best = d;
  }
  return best;
}

/**
 * Where she stands to go in at a door: on the square in front of it (the first one where she's in
 * front of the building, not behind its wall), as near under the middle of the door as she can.
 * Null if there's nowhere there to stand.
 */
export function frontOf(d: DoorHere, walkable: (x: number, y: number) => boolean): Tile | null {
  const row = Math.floor(Math.max(d.sill[1], d.foot) / TILE - 0.5) + 1;
  const col = Math.floor(d.sill[0] / TILE);
  const side = d.sill[0] - (col * TILE + TILE / 2) < 0 ? -1 : 1;
  const tries: Tile[] = [
    [col, row],
    [col + side, row],
    [col - side, row],
    [col, row + 1],
  ];
  return tries.find(([x, y]) => walkable(x, y)) ?? null;
}

/** The way in to a building, from among the ways out of here: one to `to`, its door nearest (x, y). */
export function wayOutTo(exits: readonly Exit[], to: string, buildings: readonly Building[], x: number, y: number): DoorHere | null {
  let best: DoorHere | null = null;
  let bestD = Infinity;
  for (const e of exits) {
    if (e.to !== to) continue;
    const d = doorFor(e, buildings);
    if (!d) continue;
    const dist = Math.hypot(d.sill[0] - x, d.sill[1] - y);
    if (dist < bestD) {
      best = d;
      bestD = dist;
    }
  }
  return best;
}

/** How it goes, in seconds. */
export const DOOR_TIMES = {
  /** The door swinging open. */
  open: 0.32,
  /** She starts to step through as it's most of the way open. */
  stepAt: 0.2,
  /** Coming out: she steps out a moment after the view's back. */
  outAt: 0.12,
  /** The door, open as she left it, stays so at least this long behind her... */
  hold: 0.5,
  /** ...and swings shut over this long. */
  close: 0.42,
} as const;

/** How long her steps through a door take, `dist` from where she stands to just inside it: about her walking pace. */
export const stepTime = (dist: number) => Math.min(0.8, Math.max(0.3, dist / 100));
/** Going in, from the moment she's at the door to the moment she's through it (and on her way to the next place). */
export const goingIn = (step: number) => DOOR_TIMES.stepAt + step;
/** Coming out: how long the door stays open behind her (till she's out of it, at least). */
const holdFor = (step: number) => Math.max(DOOR_TIMES.hold, DOOR_TIMES.outAt + step);
/** Coming out, from the moment she's back to the door being shut behind her. */
export const comingOut = (step: number) => holdFor(step) + DOOR_TIMES.close;

const clamp01 = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);
const easeOut = (k: number) => 1 - (1 - k) * (1 - k);
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const smooth = (k: number) => k * k * (3 - 2 * k);

/** How far open a door is, `t` seconds after she began to open it. */
export const openGoingIn = (t: number) => easeOut(clamp01(t / DOOR_TIMES.open));
/** How far open a door is, `t` seconds after she came out of it (open as she left it, then shut behind her). */
export const openComingOut = (t: number, step: number) => 1 - easeInOut(clamp01((t - holdFor(step)) / DOOR_TIMES.close));
/** A door that was `from` of the way open, swinging shut: how far open, `t` seconds on. */
export const openShutting = (from: number, t: number) => from * (1 - easeInOut(clamp01(t / DOOR_TIMES.close)));

/** Her steps in at a door, `t` seconds after she began to open it: how far along (0 where she stood, 1 just inside) and how much of her is seen. */
export function stepsIn(t: number, step: number): { k: number; alpha: number } {
  const k = clamp01((t - DOOR_TIMES.stepAt) / step);
  return { k: easeInOut(k), alpha: 1 - smooth(clamp01((k - 0.3) / 0.7)) };
}

/** Her steps out of a door, `t` seconds after she came out: how far along (0 just inside, 1 where she arrives) and how much of her is seen. */
export function stepsOut(t: number, step: number): { k: number; alpha: number } {
  const k = clamp01((t - DOOR_TIMES.outAt) / step);
  return { k: easeOut(k), alpha: smooth(clamp01(k / 0.55)) };
}

/** How far inside the threshold she goes before she's gone (and comes from, coming out). */
export const INSIDE = 9;
