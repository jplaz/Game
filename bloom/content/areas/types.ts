/*
 * What a place is made of, as the painters see it: its ground (a letter for each tile), how
 * that ground is painted and lit (its theme), its water, and how a room is finished inside.
 *
 * Trimmed from Bloom's Secret Garden (content/areas/types.ts) to what the painters need; the
 * game's own idea of a place (who's there, the doors, the story) is in throne/world/area.ts.
 */
import type { Tile } from "../../engine/core";

export const TILE = 44;

export type AreaId = string;

/** How an area's ground is painted and lit. */
export type Theme = "garden" | "meadow" | "woodland" | "glass" | "moon" | "italian" | "sanctuary" | "harbour" | "japanese" | "moor" | "mill" | "inside";

/**
 * Terrain codes:
 *  .  grass               m  flowery meadow     l  long grass        p  path (cobbles, gravel, flagstones)
 *  d  earth trail         x  floor (tiles)      s  flower bed        v  vegetable / vine rows
 *  b  raised planter      w  water              =  bridge, stepping stones
 *  H  hedge               W  wall               R  rocks             T  thicket (dense trees)
 *  C  building            F  fountain           g  gateway           t  tree trunk
 *  n  sand (the beach)
 *  u  dug ground
 */
export type Terrain = "." | "m" | "l" | "p" | "d" | "x" | "s" | "v" | "b" | "w" | "=" | "H" | "W" | "R" | "T" | "C" | "F" | "g" | "t" | "n" | "u";

const WALK = new Set<Terrain>([".", "m", "l", "p", "d", "x", "s", "v", "=", "g", "n", "u"]);
export const walkableTerrain = (t: Terrain) => WALK.has(t);

export type TreeKind = "apple" | "oak" | "willow" | "birch" | "beech" | "ancient" | "cypress" | "olive" | "lemon" | "hawthorn" | "pine" | "maple" | "redmaple" | "cloudpine" | "alder";
export type TreeDef = { id: string; kind: TreeKind; tx: number; ty: number };

export type Light = { dx: number; dy: number; r: number; color?: string; flicker?: boolean };

export type FountainStyle = "cottage" | "italian" | "moon" | "glass" | "walled";

export type Water =
  | {
      kind: "pond";
      id: string;
      /** Centre and radii in tiles. */
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      seed: number;
      reflect?: "willow" | "sky" | "moon" | "trees" | "glass";
      lily?: readonly (readonly [number, number, number])[];
      noFishing?: string;
      /** A made pool: cut square with rounded corners, with a rim of cut stone all round it. */
      formal?: boolean;
    }
  | {
      kind: "stream";
      id: string;
      /** The line it follows, in tiles. */
      pts: readonly (readonly [number, number])[];
      /** Width in tiles. */
      width: number;
      seed: number;
      /** Dug straight, with stone coping along both edges, still green water and square ends. */
      canal?: boolean;
    }
  | {
      /** The sea: every water tile ("w") of the area from row `y0` down (and on past the edge). */
      kind: "sea";
      id: string;
      y0: number;
      seed: number;
      casts: readonly (readonly [number, number])[];
    };

export type ButterflySpecies = "white" | "brimstone" | "blue" | "peacock" | "orangetip" | "painted" | "copper" | "swallowtail" | "moon" | "monarch";

/** Floors: Victorian tiles, terracotta, flagstones, chequers; and boards: honey, pale pine, whitewashed, wide and dark, or parquet; a wool carpet, slate, herringbone brick, little tiles, rush matting, straw, sand. */
export type Floor = "encaustic" | "terracotta" | "flag" | "boards" | "chequer" | "pine" | "whitewash" | "darkboards" | "parquet" | "carpet" | "slate" | "brickfloor" | "mosaic" | "rush" | "straw" | "sandy";

/** What a wall's finished with, indoors. */
export type WallFinish = "plaster" | "paper" | "logs" | "stone" | "boards" | "shiplap" | "brick" | "tiles" | "timber" | "limewash" | "glass";
/** Wallpaper patterns. */
export type PaperPattern = "stripe" | "sprig" | "trellis" | "dots" | "damask" | "check" | "fern" | "stars" | "shells" | "rosebud";
/** What runs along the foot of a wall: panelling, beadboard, tiles, just a rail, or nothing. */
export type Dado = "panel" | "beadboard" | "tiles" | "rail" | "none";

/** How a room, or part of one, is finished. */
export type Finish = {
  floor?: Floor;
  plaster?: readonly string[];
  panel?: string;
  stripe?: string;
  wall?: WallFinish;
  paper?: { pattern: PaperPattern; ink: string };
  dado?: Dado;
  carpet?: string;
  checks?: string;
  beam?: string;
};

/** A room finished its own way; `rooms`: walls inside it show their faces; `zones`: parts finished differently. */
export type Interior = Finish & {
  rooms?: boolean;
  zones?: { map: readonly string[]; finish: Readonly<Record<string, Finish>> };
  inner?: readonly number[];
  ways?: readonly number[];
  tops?: readonly number[];
};

/** A way out of an area: walk onto one of its tiles (or in at its door) to go. */
export type Exit = {
  id: string;
  to: AreaId;
  tiles: readonly Tile[];
  /** "the Great Hall doors" */
  name: string;
  /** Where one arrives in the other area (one of its arrivals). */
  arrive: string;
  /** The door of a building standing out in the open: walked up to from the front, and in. */
  door?: boolean;
};

/** Where one arrives in an area, and which way one's facing (0 toward us, 1 away, 2 left, 3 right). */
export type Arrival = { tx: number; ty: number; facing: 0 | 1 | 2 | 3 };

/** The sounds of a place (how much of each, 0..1). */
export type AreaSounds = { birds?: number; water?: number; crickets?: number; wind?: number; fire?: number; waterfall?: number; owl?: number };

/** What's beyond an area's edges. */
export type Outside = "woods" | "meadow" | "night" | "glass" | "hills" | "cliffs" | "sea" | "bamboo" | "moor" | "indoors";

/** How high walls put up inside a house stand, in tiles. */
export const WALL_HIGH = 2;

/** What the ground painters read of a place. */
export type AreaDef = {
  id: AreaId;
  name: string;
  theme: Theme;
  /** Mixed into the painting's randomness so places don't look alike. */
  salt: number;
  cols: number;
  rows: number;
  terrain: readonly Terrain[];
  waters: readonly Water[];
  /** Earth trails drawn as smooth curves (their tiles are "d"). */
  trails?: readonly { pts: readonly (readonly [number, number])[]; width: number; shell?: boolean }[];
  seaFrom?: { left: number; right: number };
  interior?: Interior;
  /** Always deep winter here: snow lying, and falling. */
  wintry?: boolean;
  /** Always high summer here. */
  summery?: boolean;
};

// ---------------------------------------------------------------------------
// Building maps

export type TerrainBuilder = {
  t: Terrain[];
  set: (x: number, y: number, v: Terrain) => void;
  get: (x: number, y: number) => Terrain;
  rect: (x: number, y: number, w: number, h: number, v: Terrain) => void;
  oval: (cx: number, cy: number, rx: number, ry: number, v: Terrain) => void;
  /** Every tile whose centre is within `width / 2` of the line (tiles). */
  stroke: (pts: readonly (readonly [number, number])[], width: number, v: Terrain) => void;
};

export function terrainBuilder(cols: number, rows: number, fill: Terrain = "."): TerrainBuilder {
  const t: Terrain[] = Array.from({ length: cols * rows }, () => fill);
  const set = (x: number, y: number, v: Terrain) => {
    if (x >= 0 && y >= 0 && x < cols && y < rows) t[y * cols + x] = v;
  };
  const get = (x: number, y: number): Terrain => (x < 0 || y < 0 || x >= cols || y >= rows ? "H" : t[y * cols + x]!);
  const rect = (x: number, y: number, w: number, h: number, v: Terrain) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, v);
  };
  const oval = (cx: number, cy: number, rx: number, ry: number, v: Terrain) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) set(i, j, v);
  };
  const stroke = (pts: readonly (readonly [number, number])[], width: number, v: Terrain) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (distToLine(pts, i + 0.5, j + 0.5) <= width / 2) set(i, j, v);
  };
  return { t, set, get, rect, oval, stroke };
}

/** Distance from a point to a polyline (same units as the points). */
export function distToLine(pts: readonly (readonly [number, number])[], x: number, y: number): number {
  let best = Infinity;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1]!;
    const [bx, by] = pts[k]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(x - (ax + u * dx), y - (ay + u * dy)));
  }
  return best;
}

export const tiles = (x: number, y: number, w: number, h: number): Tile[] => {
  const out: Tile[] = [];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push([i, j]);
  return out;
};

export const terrainAt = (a: Pick<AreaDef, "cols" | "rows" | "terrain">, x: number, y: number): Terrain => (x < 0 || y < 0 || x >= a.cols || y >= a.rows ? "H" : a.terrain[y * a.cols + x]!);
export const isWalkable = (a: Pick<AreaDef, "cols" | "rows" | "terrain">, x: number, y: number) => walkableTerrain(terrainAt(a, x, y));

/** The pond, stream or sea at this point (in tiles, fractional), if any. */
export function waterAt(def: Pick<AreaDef, "waters" | "cols" | "rows" | "terrain">, x: number, y: number): Water | null {
  for (const w of def.waters) {
    if (w.kind === "sea") {
      if (Math.floor(y) >= w.y0 && terrainAt(def, Math.floor(x), Math.floor(y)) === "w") return w;
      continue;
    }
    if (w.kind === "pond") {
      const dx = (x - w.cx) / (w.rx + 0.6);
      const dy = (y - w.cy) / (w.ry + 0.6);
      if (dx * dx + dy * dy <= 1) return w;
      continue;
    }
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, ay] = w.pts[i - 1]!;
      const [bx, by] = w.pts[i]!;
      const len2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len2));
      if (Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) <= w.width / 2 + 0.7) return w;
    }
  }
  return null;
}
