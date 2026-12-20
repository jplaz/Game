/*
 * What every place in the realm is built from: putting things down on tiles, castle walls and
 * gates and towers in a house's own stone, a lord's hall (tall, for a phone held upright: the
 * door at the bottom, the long walk up to the seat), caves lit by lamps, and the road out of a
 * place, which is the map (travel.ts) rather than another stretch of ground.
 */
import { terrainBuilder, tiles, type AreaSounds, type Floor, type Interior, type Terrain, type TerrainBuilder, type WallFinish } from "../../bloom/content/areas/types";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { P } from "../../bloom/art/palette";
import { between, hash, pick, rng } from "../../bloom/engine/core";
import { blob, ellipse, leaf, petal, shadow, wash } from "../../bloom/engine/paint";
import { homeRug, type RugStyle } from "../../bloom/art/rugs";
import { lamp } from "../../bloom/art/furnish";
import { scenerySprite } from "../../bloom/art/scenery";
import type { Colors } from "../art/garb";
import {
  BRAZIER,
  BRAZIER_FIRE,
  CHANDELIER,
  HEARTH_FIRE,
  HIGH_SEAT,
  KING_STATUE,
  SCONCE,
  SCONCE_FIRE,
  bannerPole,
  castleWindow,
  dais,
  greatHearth,
  wallBanner,
} from "../art/props";
import { IRON_THRONE, keepFront, stoneGate, stoneSide, stoneTower, stoneWall, type Stone } from "../art/realm";
import type { TreeKind } from "../../bloom/content/areas/types";
import type { Ambience, Beast, Person, Piece, Place, Tree } from "../place";

export const T = 44;
export { tiles };
export type { Stone };

// ---------------------------------------------------------------------------------------------
// Putting things down

/** Something standing at a tile (its foot just below the middle of the tile). */
export function put(id: string, sprite: SpriteDef, tx: number, ty: number, o: Partial<Piece> & { block?: readonly (readonly [number, number])[] } = {}): Piece {
  const { block, ...rest } = o;
  return { id, sprite, x: (tx + 0.5) * T, y: (ty + 0.85) * T, tiles: block ?? [[Math.floor(tx), Math.floor(ty)]], ...rest };
}
/** At an exact spot in the world, in tiles (big buildings: their footprint is in the ground). */
export function stand(id: string, sprite: SpriteDef, x: number, y: number, o: Partial<Piece> = {}): Piece {
  return { id, sprite, x: x * T, y: y * T, tiles: [], ...o };
}
export const brazier = (id: string, tx: number, ty: number, look = "An iron brazier, banked high with coals."): Piece =>
  put(id, BRAZIER, tx, ty, { fire: { dx: BRAZIER_FIRE.dx, dy: BRAZIER_FIRE.dy, w: 18, h: 24 }, look });
export const sconce = (id: string, tx: number, ty = 2, dy = 44): Piece => ({ id, sprite: SCONCE, x: tx * T, y: ty * T + dy, tiles: [], wall: true, fire: { dx: SCONCE_FIRE.dx, dy: SCONCE_FIRE.dy, w: 9, h: 14 } });
export const banner = (id: string, c: Colors, tx: number, ty: number, look?: string, seed = 1): Piece => put(id, bannerPole(c, seed), tx, ty, look ? { look } : {});
/** A lamp on a ledge or a table: a small warm light. */
export const lampAt = (id: string, tx: number, ty: number, o: Partial<Piece> = {}): Piece =>
  put(id, lamp(`tb-lamp-${id}`, { style: "oil", lit: true }), tx, ty, { lights: [{ dx: 0, dy: -30, r: 120, color: [255, 210, 150], strength: 0.8, glow: 0.5 }], ...o });
export const rock = (id: string, tx: number, ty: number, seed = 1): Piece => put(id, scenerySprite("rock", seed), tx, ty);

/** A run of wall `x0`..`x1` (tiles) standing with its foot on row `foot`. */
export const wallRun = (id: string, stone: Stone, x0: number, x1: number, foot: number, seed = 1, tall = 150): Piece =>
  stand(id, stoneWall(stone, x1 - x0, seed, tall), (x0 + x1) / 2, foot);
/** A side wall, `n` tiles of it, its foot on row `foot`, along the column at `x`. */
export const sideRun = (id: string, stone: Stone, x: number, n: number, foot: number, seed = 1): Piece => stand(id, stoneSide(stone, n, seed), x + 0.5, foot);
export const towerAt = (id: string, stone: Stone, kind: "cone" | "crenel" | "broken" | "dome", x: number, foot: number, o: { seed?: number; tall?: number; door?: boolean } & Partial<Piece> = {}): Piece => {
  const { seed = 1, tall = 300, door = false, ...rest } = o;
  return stand(id, stoneTower(stone, kind, seed, tall, door), x, foot, rest);
};

// ---------------------------------------------------------------------------------------------
// A castle's court: walls round three sides, a keep at the back, a gate at the front

export type Court = {
  b: TerrainBuilder;
  pieces: Piece[];
  /** The keep's door (where you come out of the hall). */
  keepDoor: readonly [number, number];
  /** Just inside the gate (where you ride in off the road). */
  gate: readonly [number, number];
};

/**
 * Lay out a court `cols` by `rows`: the back wall along row 4 with the keep in the middle of it
 * (its door at `keepX`), towers at the corners, side walls, and the front wall along the bottom
 * with the gatehouse at `gateX` (the road out). `fill` is the ground everywhere else.
 */
export function court(o: {
  id: string;
  stone: Stone;
  cols: number;
  rows: number;
  fill?: Terrain;
  keepX?: number;
  gateX?: number;
  keepName: string;
  /** Whose banners hang on the keep and over the gate (the stone's own house, unless you say). */
  colors?: Colors;
  /** The exit its door is (into the hall); none, and the keep is only to look at. */
  keepEnter?: string;
  keepLook?: string;
  seed?: number;
  tall?: number;
  /** A front wall with the gate in it (not for a harbour, which opens onto its quay). */
  front?: boolean;
  /** How far down the side walls come (a harbour's stop short of the quay). */
  sideTo?: number;
  corners?: "cone" | "crenel" | "dome";
}): Court {
  const { stone, cols: C, rows: R, fill = ".", seed = 1, tall = 150 } = o;
  const sideTo = o.sideTo ?? R;
  const kx = o.keepX ?? C / 2;
  const gx = o.gateX ?? C / 2;
  const b = terrainBuilder(C, R, fill);
  const p: Piece[] = [];
  // Behind the back wall, and the walls down both sides.
  b.rect(0, 0, C, 4, "C");
  b.rect(0, 0, 1, sideTo, "C");
  b.rect(C - 1, 0, 1, sideTo, "C");
  // The keep's footprint, in the middle of the back wall.
  b.rect(kx - 5, 4, 10, 8, "C");
  const lights = [{ dx: -110, dy: -220, r: 60, strength: 0.45 }, { dx: 110, dy: -220, r: 60, strength: 0.45 }];
  p.push(stand(`${o.id}-keep`, keepFront(stone, seed, o.colors), kx, 12, o.keepEnter ? { name: o.keepName, enter: o.keepEnter, lights } : { name: o.keepName, lights, tiles: [[kx - 1, 11], [kx, 11]], look: o.keepLook ?? "The keep's doors are shut, and stay shut." }));
  p.push(wallRun(`${o.id}-wall-nw`, stone, 0, kx - 5, 4, seed + 1, tall));
  p.push(wallRun(`${o.id}-wall-ne`, stone, kx + 5, C, 4, seed + 2, tall));
  p.push(sideRun(`${o.id}-wall-w`, stone, 0, sideTo - 5, sideTo, seed + 3));
  p.push(sideRun(`${o.id}-wall-e`, stone, C - 1, sideTo - 5, sideTo, seed + 4));
  if (o.front !== false) {
    // The front wall, and the gatehouse in it (the road out).
    b.rect(0, R - 2, C, 2, "C");
    b.rect(gx - 1, R - 2, 2, 2, "p");
    p.push(wallRun(`${o.id}-wall-sw`, stone, 0, gx - 2, R, seed + 5, 66));
    p.push(wallRun(`${o.id}-wall-se`, stone, gx + 2, C, R, seed + 6, 66));
    p.push(stand(`${o.id}-gate`, stoneGate(stone, o.colors), gx, R + 0.05, { name: "the gate", enter: "road" }));
  }
  if (o.corners) {
    b.rect(1, 4, 2, 2, "C");
    b.rect(C - 3, 4, 2, 2, "C");
    p.push(towerAt(`${o.id}-tower-w`, stone, o.corners, 2, 6, { seed: seed + 7, tall: 280 }));
    p.push(towerAt(`${o.id}-tower-e`, stone, o.corners, C - 2, 6, { seed: seed + 8, tall: 280 }));
  }
  return { b, pieces: p, keepDoor: [kx - 1, 12], gate: [gx - 1, R - 3] };
}

/** The keep's door into the hall and the gate out to the road, as a court's ways out. */
export function courtWays(id: string, c: Court, hall: string | null, cols: number) {
  const [kx, ky] = c.keepDoor;
  const [gx, gy] = c.gate;
  const road = { id: "road", to: "@road", tiles: [[gx, gy + 2], [gx + 1, gy + 2], [gx, gy + 1], [gx + 1, gy + 1]] as [number, number][], name: "the road", arrive: "road" };
  return {
    exits: hall ? [{ id: `${id}-in`, to: hall, tiles: [[kx, ky], [kx + 1, ky]] as [number, number][], name: "the keep", arrive: "door", door: true }, road] : [road],
    arrivals: {
      fromHall: { tx: kx, ty: ky + 1, facing: 0 as const },
      gate: { tx: gx + 1, ty: gy - 1, facing: 1 as const },
    },
    cols,
  };
}

// ---------------------------------------------------------------------------------------------
// A lord's hall

export type HallOpts = {
  id: string;
  name: string;
  region: string;
  salt: number;
  /** Where its door lets out (the court), and where you arrive there. */
  out: { to: string; arrive: string; name?: string };
  colors: Colors;
  floor: Floor;
  wall: WallFinish;
  finish?: Partial<Interior>;
  /** The seat at the top of the hall (default the high seat). */
  seat?: "high" | "throne" | "none";
  hearth?: boolean;
  /** A rug, or two, up the middle of the hall. */
  rug?: RugStyle | null;
  /** What stands down both sides. */
  aisle?: "braziers" | "statues" | "both" | "none";
  chandeliers?: boolean;
  window?: number;
  mood?: Ambience["mood"];
  sounds?: AreaSounds;
  looks?: { seat?: string; banner?: string; hearth?: string };
  people: Person[];
  beasts?: Beast[];
  pieces?: Piece[];
  /** Arrivals besides the door. */
  arrivals?: Place["arrivals"];
};

/** The hall's size: tall, so a phone held upright sees it whole from side to side. */
export const HALL_COLS = 14;
export const HALL_ROWS = 18;

/**
 * A lord's hall: stone walls, the back wall three rows high, a dais and the seat at the top
 * middle (x 7, row 3), the house's banners either side of it, windows and sconces, and the
 * door in the middle of the bottom wall. The lord is wherever `people` puts them; the seat is
 * at tiles (6,3) and (7,3), and the space before it is row 5 down.
 */
export function lordsHall(o: HallOpts): Place {
  const C = HALL_COLS;
  const R = HALL_ROWS;
  const b = terrainBuilder(C, R, "x");
  b.rect(0, 0, C, 3, "W");
  b.rect(0, 0, 1, R, "W");
  b.rect(C - 1, 0, 1, R, "W");
  b.rect(0, R - 1, C, 1, "W");
  b.set(6, R - 1, "g");
  b.set(7, R - 1, "g");
  const seat = o.seat ?? "high";
  const p: Piece[] = [];
  // (The Iron Throne stands a step further out from the wall: it is very tall, and its points should show.)
  if (seat !== "none") p.push({ id: "dais", sprite: dais(seat === "throne" ? 7 : 5), x: 7 * T, y: (seat === "throne" ? 5.5 : 4.4) * T, tiles: [], flat: true });
  if (seat === "high") p.push({ id: "seat", sprite: HIGH_SEAT, x: 7 * T, y: 3.9 * T, tiles: [[6, 3], [7, 3]], look: o.looks?.seat ?? "The lord's seat, on its dais." });
  if (seat === "throne") p.push({ id: "seat", sprite: IRON_THRONE, x: 7 * T, y: 5.5 * T, tiles: tiles(5, 4, 4, 2), look: o.looks?.seat ?? "The Iron Throne." });
  const bannerLook = o.looks?.banner;
  p.push({ id: "banner-l", sprite: wallBanner(o.colors, 140), x: 4.3 * T, y: 3 * T - 2, tiles: [], wall: true, ...(bannerLook ? { look: bannerLook } : {}) });
  p.push({ id: "banner-r", sprite: wallBanner(o.colors, 140), x: 9.7 * T, y: 3 * T - 2, tiles: [], wall: true, ...(bannerLook ? { look: bannerLook } : {}) });
  p.push(sconce("sc-l", 5.6));
  p.push(sconce("sc-r", 8.4));
  p.push({ id: "window-l", sprite: castleWindow(o.window ?? 1), x: 2.2 * T, y: 3 * T - 6, tiles: [], wall: true });
  if (o.hearth) p.push({ id: "hearth", sprite: greatHearth(130), x: 11.6 * T, y: 3 * T + 2, tiles: [[11, 3], [12, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 46, h: 34 }, look: o.looks?.hearth ?? "A fire like a forge, for a hall this size." });
  else p.push({ id: "window-r", sprite: castleWindow((o.window ?? 1) + 1), x: 11.8 * T, y: 3 * T - 6, tiles: [], wall: true });
  const aisle = o.aisle ?? "braziers";
  const rows = [7, 11, 15];
  rows.forEach((ry, i) => {
    const statue = aisle === "statues" || (aisle === "both" && i % 2 === 1);
    if (aisle === "none") return;
    for (const [side, tx] of [["l", 2], ["r", 11]] as const) {
      if (statue) p.push(put(`statue-${side}${i}`, KING_STATUE, tx, ry - 0.3, { look: "A knight in stone, sword point-down, someone's great-grandfather." }));
      else p.push(brazier(`brz-${side}${i}`, tx, ry));
    }
  });
  if (o.rug !== null) {
    const style = o.rug ?? "persian";
    p.push({ id: "rug-1", sprite: homeRug(style), x: 7 * T, y: 8.2 * T, tiles: [], flat: true });
    p.push({ id: "rug-2", sprite: homeRug(style), x: 7 * T, y: 12.4 * T, tiles: [], flat: true });
  }
  if (o.chandeliers !== false) {
    p.push({ id: "chand-1", sprite: CHANDELIER, x: 4.5 * T, y: 9 * T, tiles: [], over: true, lights: [{ dx: 0, dy: -20, r: 170, strength: 0.7, glow: 0.6 }] });
    p.push({ id: "chand-2", sprite: CHANDELIER, x: 9.5 * T, y: 13 * T, tiles: [], over: true, lights: [{ dx: 0, dy: -20, r: 170, strength: 0.7, glow: 0.6 }] });
  }
  p.push(...(o.pieces ?? []));
  return {
    id: o.id,
    name: o.name,
    region: o.region,
    theme: "inside",
    salt: o.salt,
    cols: C,
    rows: R,
    terrain: b.t,
    waters: [],
    interior: { floor: o.floor, wall: o.wall, ...o.finish },
    outside: "indoors",
    ambience: { mood: o.mood ?? "hall" },
    sounds: o.sounds ?? { fire: 0.6 },
    arrivals: { door: { tx: 7, ty: R - 2, facing: 1 }, ...o.arrivals },
    exits: [{ id: `${o.id}-out`, to: o.out.to, tiles: [[6, R - 1], [7, R - 1]], name: o.out.name ?? "the doors", arrive: o.out.arrive }],
    pieces: p,
    people: o.people,
    beasts: o.beasts ?? [],
  };
}

// ---------------------------------------------------------------------------------------------
// A cave (a working, a roost, a robbers' hole): rock all round, lamps, the way out at the bottom

export function cave(o: {
  id: string;
  name: string;
  region: string;
  salt: number;
  cols?: number;
  rows?: number;
  out: { to: string; arrive: string; name?: string };
  people: Person[];
  pieces: Piece[];
  beasts?: Beast[];
  floor?: Floor;
  mood?: Ambience["mood"];
  arrivals?: Place["arrivals"];
}): Place {
  const C = o.cols ?? 13;
  const R = o.rows ?? 17;
  const b = terrainBuilder(C, R, "x");
  b.rect(0, 0, C, 3, "W");
  b.rect(0, 0, 1, R, "W");
  b.rect(C - 1, 0, 1, R, "W");
  b.rect(0, R - 1, C, 1, "W");
  const mid = Math.floor(C / 2);
  b.set(mid, R - 1, "g");
  // Boulders along the walls, so the room reads as a hollow in the rock.
  const p: Piece[] = [];
  const stones: [number, number][] = [[1, 4], [C - 2, 5], [1, 9], [C - 2, 11], [1, 14], [C - 2, 15], [2, R - 2], [C - 3, R - 2]];
  stones.forEach(([x, y], i) => p.push(rock(`boulder-${i}`, x, y, i + o.salt)));
  p.push(...o.pieces);
  return {
    id: o.id,
    name: o.name,
    region: o.region,
    theme: "inside",
    salt: o.salt,
    cols: C,
    rows: R,
    terrain: b.t,
    waters: [],
    interior: { floor: o.floor ?? "slate", wall: "stone" },
    outside: "indoors",
    ambience: { mood: o.mood ?? "crypt" },
    sounds: { wind: 0.25, water: 0.15 },
    arrivals: { mouth: { tx: mid, ty: R - 2, facing: 1 }, ...o.arrivals },
    exits: [{ id: `${o.id}-out`, to: o.out.to, tiles: [[mid, R - 1]], name: o.out.name ?? "the way out", arrive: o.out.arrive }],
    pieces: p,
    people: o.people,
    beasts: o.beasts ?? [],
  };
}

// ---------------------------------------------------------------------------------------------
// A wood grown thick

/**
 * Trees scattered (seeded, so the same every time) over a place's open ground: never on a path
 * or just below one (where the crown would hide it), nor near a way in or out, anyone standing
 * about, or anything built; and never two in each other's branches.
 */
export function thicken(p: Place, o: { kinds: readonly TreeKind[]; seed: number; density: number; spacing?: number; on?: readonly Terrain[] }): Place {
  const C = p.cols;
  const R = p.rows;
  const at = (x: number, y: number): Terrain => (x < 0 || y < 0 || x >= C || y >= R ? "T" : p.terrain[y * C + x]!);
  const on = new Set<Terrain>(o.on ?? ["."]);
  const busy = new Set<string>();
  const mark = (x: number, y: number, r: number) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) busy.add(`${Math.floor(x) + dx},${Math.floor(y) + dy}`);
  };
  for (const a of Object.values(p.arrivals)) mark(a.tx, a.ty, 2);
  for (const e of p.exits) for (const [x, y] of e.tiles) mark(x, y, 2);
  for (const q of p.people ?? []) mark(q.at[0], q.at[1], 2);
  for (const q of p.beasts ?? []) mark(q.at[0], q.at[1], 2 + Math.ceil(q.roam ?? 0));
  for (const q of p.pieces) for (const [x, y] of q.tiles) mark(x, y, 1);
  for (const t of p.triggers ?? []) for (const [x, y] of t.tiles) mark(x, y, 1);
  const trees: Tree[] = [...(p.trees ?? [])];
  const spacing = o.spacing ?? 2;
  const hides = (x: number, y: number) => {
    for (let dy = -1; dy <= 3; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const t = at(x + dx, y - dy);
        if (t === "d" || t === "p" || t === "w" || t === "=" || t === "x") return true;
      }
    return false;
  };
  const open: [number, number][] = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (on.has(at(x, y)) && !busy.has(`${x},${y}`) && !hides(x, y)) open.push([x, y]);
  // (A small seeded shuffle: mulberry32.)
  let a = o.seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = open.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [open[i], open[j]] = [open[j]!, open[i]!];
  }
  const want = Math.round(open.length * o.density);
  let n = 0;
  for (const [x, y] of open) {
    if (n >= want) break;
    if (trees.some((t) => Math.max(Math.abs(t.tx - x), Math.abs(t.ty - y)) < spacing)) continue;
    trees.push({ id: `${p.id}-thick-${n}`, kind: o.kinds[Math.floor(rnd() * o.kinds.length)]!, tx: x, ty: y });
    n++;
  }
  return { ...p, trees };
}

// ---------------------------------------------------------------------------------------------
// Roses (and Dorne's flowers): one bush to a bed tile, so the beds are full and nobody walks through them.

export const BLOOMS = {
  red: ["#b8323a", "#cf474d", "#9c2530"],
  pink: ["#e48ba0", "#f2adbd", "#d0728a"],
  white: ["#f6f1e7", "#fffaf0", "#e8dfcf"],
  gold: ["#eac35a", "#f4d980", "#d8a83c"],
  flame: ["#e8823a", "#d9542e", "#f2a35a"],
} as const;
export type Bloom = keyof typeof BLOOMS;
export const BLOOM_LOOK: Record<Bloom, string> = {
  red: "Red roses, heavy-headed and smelling of summer. There is no summer in the North that smells like this.",
  pink: "Pink roses, the color of the inside of a shell. A bee is working its way through them very methodically.",
  white: "White roses. Not one brown petal among them. Somebody here deadheads them every morning.",
  gold: "Golden roses, the Tyrell rose itself. They look like they were hammered out of the sun.",
  flame: "Dornish flowers, orange and scarlet, the colors of the Martell sun. They like the heat. They are the only ones.",
};

export function roseBush(seed: number, bloom: Bloom): SpriteDef {
  const v = seed % 4;
  return {
    key: `tb-rosebush-${bloom}-${v}`,
    w: 56,
    h: 54,
    ax: 28,
    ay: 47,
    draw: (ctx) => {
      const r = rng(hash(v, bloom.length, 4177));
      shadow(ctx, 28, 47, 21, 5, 0.26);
      wash(ctx, blob(r, 28, 31, 21, 16, 0.12, 11), P.leafDeep, { alpha: 0.98, edge: 0.3, soft: 1.2, light: 0.45, grainAmt: 0.25, box: [5, 13, 46, 38] });
      for (let i = 0; i < 52; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 18;
        const x = 28 + Math.cos(a) * d;
        const y = 31 + Math.sin(a) * d * 0.78;
        wash(ctx, leaf(x, y, 3.4, 1.5, r() * 6.28), y < 29 && x < 30 ? pick(r, ["#7da866", "#8db674"]) : pick(r, [P.leafDark, "#456b40", P.leafDeep]), { alpha: 0.85, edge: 0.2, soft: 0, grainAmt: 0 });
      }
      const cols = BLOOMS[bloom];
      for (let i = 0; i < 9; i++) {
        const fx = 28 + between(r, -16, 16);
        const fy = between(r, 17, 39);
        const c = pick(r, cols);
        const s = between(r, 2.6, 3.6);
        for (let k = 0; k < 6; k++) wash(ctx, petal(fx, fy, s, s * 0.72, (k / 6) * Math.PI * 2 + r() * 0.4, 0.3), c, { alpha: 0.97, edge: 0.4, soft: 0 });
        wash(ctx, ellipse(fx, fy, s * 0.42, s * 0.38), c, { alpha: 1, edge: 0.8, soft: 0 });
      }
    },
  };
}

/** A bush on every tile of a bed (whose ground is already dug, "s"). */
export function roseBed(id: string, x: number, y: number, w: number, h: number, bloom: Bloom): Piece[] {
  const out: Piece[] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push(put(`${id}-${i}-${j}`, roseBush(x * 7 + i * 3 + j * 5 + y, bloom), x + i, y + j - 0.08, { tiles: [[x + i, y + j]], look: BLOOM_LOOK[bloom] }));
  return out;
}

/** A bed of roses: the ground dug, and a bush on every tile of it. */
export function roses(b: TerrainBuilder, id: string, x: number, y: number, w: number, h: number, bloom: Bloom): Piece[] {
  b.rect(x, y, w, h, "s");
  return roseBed(id, x, y, w, h, bloom);
}
