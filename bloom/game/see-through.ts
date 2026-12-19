/**
 * Out of sight behind something: a building, a stall, a tall piece of furniture standing in front of
 * her. Whatever hides her face and most of the rest of her, or the whole of her head (the edge of a
 * roof she's standing under), is drawn see-through for as long as it does (game.ts), so she's never
 * lost behind anything, anywhere. This is the working out of whether she's hidden: by the solid
 * part of the thing's picture, not the frame around it, so a lamp post, an arch she walks under or
 * the gap between a stall's counter and its awning hides nothing; and only by what covers her face,
 * so a counter, a hedge or a wall she can see over stays as it is.
 */

import { solidAt, type Solid } from "../engine/solid";

/** Something standing in the world: where its foot is, and its picture (its size, and where in it the foot is; drawn larger or smaller by `scale`). */
export type Stood = { x: number; y: number; ax: number; ay: number; w: number; h: number; scale?: number };

/**
 * Where she is: her feet on the ground (what she's drawn in front of, and behind, goes by those), and
 * how far up from there the whole of her is drawn, up on a pony or on her bicycle.
 */
export type Her = { x: number; y: number; up?: number };

/** How high her face is above her feet, as she stands (the middle of it), and her shoulders, and her middle. */
const FACE = 47;
const SHOULDERS = 36;
const MIDDLE = 24;

/**
 * Where she's looked for behind something, from her feet: three spots across her face, three across
 * her shoulders, three across her middle. (Not her legs: nothing that only hides those hides her.)
 */
export const HER_SPOTS: readonly (readonly [number, number])[] = [
  [-5, -FACE],
  [0, -FACE],
  [5, -FACE],
  [-7, -SHOULDERS],
  [0, -SHOULDERS],
  [7, -SHOULDERS],
  [-6, -MIDDLE],
  [0, -MIDDLE],
  [6, -MIDDLE],
];

/**
 * How far either side of the middle of her face is looked at as well: just past the sides of her
 * head, to tell something wider than her head over it (the edge of a roof, a beam, a board) from a
 * lantern or a finial that's only over her face.
 */
const BESIDE = 14;

/**
 * Could it be hiding her: standing in front of her, the frame of its picture over her face? (The
 * quick look, for everything in view every frame; `hiddenBy` is the careful one, for the few that
 * pass.)
 */
export function mayHide(t: Stood, her: Her): boolean {
  // (Everything standing is drawn back to front, by its foot: what's level with her, or behind, is drawn before her.)
  if (!(t.y > her.y)) return false;
  const k = t.scale ?? 1;
  const left = t.x - t.ax * k;
  const top = t.y - t.ay * k;
  const face = her.y - (her.up ?? 0) - FACE;
  return her.x + 5 > left && her.x - 5 < left + t.w * k && face > top && face < top + t.h * k;
}

/**
 * How much of her is behind the solid part of its picture: how many of the three spots across her
 * face, and of all nine; and how many of the two just either side of her head.
 */
export function hiddenBy(m: Solid, t: Stood, her: Her): { face: number; all: number; beside: number } {
  const k = t.scale ?? 1;
  const feet = her.y - (her.up ?? 0);
  const solid = (dx: number, dy: number) => solidAt(m, (her.x + dx - t.x) / k + t.ax, (feet + dy - t.y) / k + t.ay);
  let face = 0;
  let all = 0;
  for (let i = 0; i < HER_SPOTS.length; i++) {
    const [dx, dy] = HER_SPOTS[i]!;
    if (!solid(dx, dy)) continue;
    all++;
    if (i < 3) face++;
  }
  const beside = (solid(-BESIDE, -FACE) ? 1 : 0) + (solid(BESIDE, -FACE) ? 1 : 0);
  return { face, all, beside };
}

/**
 * Out of sight behind it, so that it's drawn see-through: most of her face, and two thirds of all
 * that's looked at; or the whole of her head, behind something wider than it is (under the edge of
 * a roof, the rest of her showing between its posts). A lamp post with its lantern just over her
 * face hides five of the nine and neither side of her head, and stays as it is: there's the rest of
 * her either side of its post. Once it is see-through it stays so until a good deal more of her
 * shows than it took (so that nothing flickers as she walks along just at its edge).
 */
export function outOfSight(h: { face: number; all: number; beside?: number }, was = false): boolean {
  if (was) return h.face >= 1 && h.all >= 3;
  return h.face >= 2 && (h.all >= 6 || (h.face >= 3 && (h.beside ?? 0) >= 2));
}

/** How see-through something's drawn while she's out of sight behind it (a building that says for itself how much keeps its own: Structure.fade). */
export const SEE_THROUGH = 0.45;

/** How fast something goes see-through, and comes back: all the way in about a fifth of a second. */
const EASE = 3;

/** A step of going see-through or coming back: from how it's drawn now toward how it's to be, `dt` seconds on (at once, with motion kept still). */
export function easeAlpha(now: number, to: number, dt: number, still = false): number {
  if (still) return to;
  const step = EASE * Math.max(0, dt);
  return now < to ? Math.min(to, now + step) : Math.max(to, now - step);
}
