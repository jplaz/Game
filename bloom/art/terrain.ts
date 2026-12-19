/*
 * The painted ground of every area: grass with soft mottling and brush strokes, paths
 * (cobbles, gravel, flagstones, earth trails), beds edged with pebbles, floors of tiles,
 * ponds and streams, hedges, walls, rocks and thickets. Each area has its own palette and
 * touches (leaf litter in the wood, long grass in the meadow, terracotta in Italy).
 * Painted in chunks of 8 x 8 tiles, once, and cached. Everything is seeded by tile
 * position, so chunks join seamlessly. Little things gather in patches and drifts (clover,
 * daisies, buttercups, ferns, cotton grass, a meadow's flowers by color), so no two
 * stretches of ground look quite the same.
 */
import { between, hash, mix, pick, rgba, rng, shade } from "../engine/core";
import { blob, curve, ellipse, leaf, line, petal, rect, speckle, wash, type Ctx } from "../engine/paint";
import { TILE, WALL_HIGH, distToLine, terrainAt as at, type AreaDef, type Dado, type Finish, type Floor, type PaperPattern, type Terrain, type Theme, type WallFinish, type Water } from "../content/areas/types";
import { paintHouseFloor, paintJoinedTop, paintRoomWall, paintThreshold } from "./interiors";
import { P } from "./palette";
import { nearWater, paintFrost, paintLitter, paintSnowBank, paintSnowBed, paintSnowGround, paintSnowTile, snowCapSteps } from "./seasons";
import { lookOfMonth, type SeasonLook } from "../game/seasons";
import { paintSand, paintSea, paintSeaShimmer, isSea, type Sea } from "./sea";

export const CHUNK = 8;
export const CHUNK_W = CHUNK * TILE;
/** The ground's soft wash is painted at this many pixels a unit, with this many pixels more all round. */
const WASH = 0.5;
const WASH_PAD = 3;
/**
 * How much more ground (world units) each chunk paints past its own edges, where it meets the next
 * chunk. Neighbors overlap by this much, so the soft edge a picture gets when it's drawn at a
 * fraction of a pixel (Safari on a phone does this) lies over the same ground in the next chunk
 * rather than showing a thin dark line between them.
 */
export const CHUNK_PAD = 2;
/** How long a step of painting a chunk ahead of time goes on before it stops for the frame (ms; see paintChunkSteps). */
const STEP_MS = 1.5;
export const chunkCols = (a: Pick<AreaDef, "cols">) => Math.ceil(a.cols / CHUNK);
export const chunkRows = (a: Pick<AreaDef, "rows">) => Math.ceil(a.rows / CHUNK);

const isGround = (t: Terrain) => t === "." || t === "m" || t === "l" || t === "t" || t === "C" || t === "F";
const isPath = (t: Terrain) => t === "p" || t === "g";
const isBed = (t: Terrain) => t === "s" || t === "v";
const isEdge = (t: Terrain) => t === "H" || t === "W" || t === "R" || t === "T";

type Style = {
  grass: string;
  mottle: readonly string[];
  meadowMottle: readonly string[];
  blades: readonly string[];
  /** Tiny flowers in ordinary grass, and how often. */
  dots: readonly string[];
  dotChance: number;
  meadowFlowers: readonly string[];
  soil: string;
  vegSoil: string;
  pathBed: string;
  stones: readonly string[];
  path: "cobble" | "gravel" | "flag" | "stepping";
  hedge: readonly string[];
  hedgeFlower: string;
  wall: "stone" | "glass" | "stucco" | "plaster" | "bamboo";
  floor: Floor;
  /** Indoors: the plaster, the panelling below it, and a wallpaper stripe (see AreaDef.interior). */
  plaster?: readonly string[];
  panel?: string;
  stripe?: string;
  /** (And in the houses: what the walls are finished with, their wallpaper, what runs along their foot, a carpet's colour; and whether there are rooms, with walls inside the house.) */
  finish?: WallFinish;
  paper?: { pattern: PaperPattern; ink: string };
  dado?: Dado;
  carpet?: string;
  checks?: string;
  beam?: string;
  rooms?: boolean;
  litter?: readonly string[];
  shadeCol: string;
};

const STYLES: Record<Theme, Style> = {
  garden: {
    grass: P.grass,
    mottle: [P.grassLight, P.grassDeep, P.sage, P.moss, "#b9c08c", P.grassLight],
    meadowMottle: [P.grassLight, "#cfd9a6", P.sage],
    blades: [P.grassDeep, P.leaf, P.grassDark, P.grassLight, "#9fb47c"],
    dots: [P.white, P.butter],
    dotChance: 0.35,
    meadowFlowers: [P.white, P.butter, P.blush, P.lilac, P.white, P.forget],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#d8c7a6",
    stones: [P.stone, "#e2d9c8", "#d6c7ad", "#cdc3b4", P.stoneDeep, "#e8dfcf"],
    path: "cobble",
    hedge: [P.hedge, P.hedgeDeep, "#557a50"],
    hedgeFlower: P.blush,
    wall: "stone",
    floor: "flag",
    shadeCol: "48,66,40",
  },
  meadow: {
    grass: "#b4c58f",
    mottle: ["#cbd8a4", "#a3b97f", "#d5d89c", P.sage, "#bccb8f", "#c6d39c"],
    meadowMottle: ["#d3dca6", "#e0d9a0", "#c2d39c"],
    blades: ["#93a86d", "#a5b878", "#7f9a5e", "#c1c98c", "#b0a76a"],
    dots: [P.white, P.butter, P.blush],
    dotChance: 0.55,
    meadowFlowers: [P.white, P.butter, P.blush, P.lilac, "#7e9fd9", P.poppy, P.white, "#f0c86a"],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#cdb894",
    stones: ["#cfc4ae", "#bfb39b", "#d8cdb8"],
    path: "gravel",
    hedge: ["#5f8255", "#4b6c45", "#6c8c5c"],
    hedgeFlower: P.white,
    wall: "stone",
    floor: "flag",
    shadeCol: "52,70,40",
  },
  woodland: {
    grass: "#7f9161",
    mottle: ["#6f8752", "#8c9a64", "#6a7a4c", "#93905f", "#7a9259", "#5f774a"],
    meadowMottle: ["#8fa36a", "#9ead74", "#7f9a62"],
    blades: ["#55703f", "#6b8550", "#4a6238", "#879b62"],
    dots: [P.white, "#c9d8f0"],
    dotChance: 0.18,
    meadowFlowers: [P.white, "#8fa6e0", "#b7a6dc", P.white],
    soil: "#6a4e3a",
    vegSoil: "#6a4e3a",
    pathBed: "#a68a68",
    stones: ["#a99c84", "#968a73", "#b8ab92"],
    path: "gravel",
    hedge: ["#3f5e3a", "#33502f", "#4a6b42"],
    hedgeFlower: P.white,
    wall: "stone",
    floor: "flag",
    litter: ["#b9874f", "#a8743f", "#c9a45e", "#8c6a3e", "#c48e58"],
    shadeCol: "30,44,26",
  },
  glass: {
    grass: "#c9b8a0",
    mottle: ["#d6c6ad", "#bfae96"],
    meadowMottle: ["#d6c6ad"],
    blades: [P.leafDeep, P.leaf],
    dots: [P.white],
    dotChance: 0,
    meadowFlowers: [P.white],
    soil: "#5e4433",
    vegSoil: "#5e4433",
    pathBed: "#d8c7a6",
    stones: [P.stone],
    path: "cobble",
    hedge: ["#4f7a4b", "#3e6339", "#5e8a55"],
    hedgeFlower: P.white,
    wall: "glass",
    floor: "encaustic",
    shadeCol: "60,60,40",
  },
  moon: {
    grass: "#93ad97",
    mottle: ["#a9c1aa", "#7f9c88", "#9fb8a6", "#86a596", "#b3c8b1", "#a9c1aa"],
    meadowMottle: ["#b5cab4", "#c4d2c0", "#a6bfae"],
    blades: ["#6f8f7c", "#86a38e", "#5d7c6c", "#a9c1ac"],
    dots: [P.white, "#e6e9f6"],
    dotChance: 0.4,
    meadowFlowers: [P.white, "#eef0fa", "#dfe6f6", P.white, "#f6f0d8"],
    soil: "#857565",
    vegSoil: "#857565",
    pathBed: "#d6d2c6",
    stones: ["#e4e1d8", "#d3d0c6", "#ebe8e0", "#c9c6bc"],
    path: "flag",
    hedge: ["#4d6e5c", "#3b594b", "#5b7d69"],
    hedgeFlower: P.white,
    wall: "stone",
    floor: "flag",
    shadeCol: "30,40,50",
  },
  italian: {
    grass: "#bcc08b",
    mottle: ["#ccc996", "#aeb57f", "#d6cc95", "#a4b07c", "#c4c48f", "#d0c58e"],
    meadowMottle: ["#d8cf98", "#e2d39a", "#c8c891"],
    blades: ["#9aa36a", "#b0aa6c", "#8c9a60", "#c8bd80"],
    dots: [P.butter, P.white, P.poppy],
    dotChance: 0.3,
    meadowFlowers: [P.poppy, P.butter, P.white, P.lavender, P.poppy, "#e9a35c"],
    soil: "#7a5a40",
    vegSoil: "#8a6a4a",
    pathBed: "#e3d2ad",
    stones: ["#efe3c8", "#e3d3b2", "#d8c6a2"],
    path: "gravel",
    hedge: ["#4e6e3e", "#3f5c33", "#5a7c48"],
    hedgeFlower: P.white,
    wall: "stucco",
    floor: "terracotta",
    shadeCol: "70,60,30",
  },
  sanctuary: {
    grass: "#9dbb86",
    mottle: [P.grassLight, "#8fae79", P.sage, P.moss, "#a9c48e", "#b7cf98"],
    meadowMottle: ["#c3d6a6", "#b2cba0", P.sage],
    blades: [P.grassDeep, P.leaf, P.grassDark, "#9fbf84"],
    dots: [P.white, P.forget, P.butter],
    dotChance: 0.4,
    meadowFlowers: [P.forget, P.white, P.lilac, P.butter, P.blush],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#cdbfa4",
    stones: ["#c9c2b2", "#b7ae9b", "#d6cfbf"],
    path: "flag",
    hedge: ["#4f7449", "#3f6139", "#5f8656"],
    hedgeFlower: P.white,
    wall: "stone",
    floor: "flag",
    shadeCol: "40,60,40",
  },
  // By the sea: salt-bitten turf with sea pinks in it, granite setts, gorse along the top.
  harbour: {
    grass: "#a9b886",
    mottle: ["#bac58f", "#9aab78", "#c6c99a", "#8fa070", "#b3bf8c", "#cfcf9f"],
    meadowMottle: ["#c9cf9c", "#d6d3a2", "#bcc794"],
    blades: ["#8a9c66", "#9fae74", "#7a8c5a", "#b8bd84"],
    dots: ["#e8a6bd", P.white, P.butter, "#e8a6bd"],
    dotChance: 0.45,
    meadowFlowers: ["#e8a6bd", "#f4c6d4", P.white, P.butter, "#e8a6bd", "#c9a3d9"],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#c9c3b6",
    stones: ["#bdb8ad", "#aca79c", "#c9c4b8", "#a39e93", "#d3cec2", "#b4aea2"],
    path: "cobble",
    hedge: ["#5b7546", "#4c663b", "#68824f"],
    hedgeFlower: "#f2c94c",
    wall: "stone",
    floor: "flag",
    shadeCol: "40,52,48",
  },
  // The Japanese garden: deep moss underfoot, stepping stones, clipped azaleas, a bamboo fence.
  japanese: {
    grass: "#7d9a5e",
    mottle: ["#8ea866", "#6f8c50", "#9bb472", "#789556", "#a5ba7a", "#86a15e"],
    meadowMottle: ["#98b070", "#a6bb7c", "#8aa466"],
    blades: ["#5f7a44", "#6f8a50", "#55703c", "#8aa264"],
    dots: [P.white, "#f2c6d6"],
    dotChance: 0.04,
    meadowFlowers: [P.white, "#e8a0c0", "#b9a6e0"],
    soil: "#5e4838",
    vegSoil: "#6a5040",
    pathBed: "#a99f8c",
    stones: ["#b4ada0", "#a39c90", "#c2bbae", "#9a9488", "#cdc6b8"],
    path: "stepping",
    hedge: ["#4f7a44", "#5c8a4e", "#467040"],
    hedgeFlower: "#ec7aa4",
    wall: "bamboo",
    floor: "flag",
    shadeCol: "34,48,30",
  },
  // The moor: tawny grass, purple heather, gorse, granite, and peat underfoot.
  moor: {
    grass: "#a6a670",
    mottle: ["#b6b27c", "#979a64", "#c2b988", "#8c9258", "#aaa976", "#bba976"],
    meadowMottle: ["#8c6e7c", "#977482", "#826878"],
    blades: ["#8a8c52", "#a39e62", "#7a7e48", "#b8ac70", "#9a8a52"],
    dots: [P.butter, P.white, "#c9a3d9"],
    dotChance: 0.14,
    meadowFlowers: ["#a86aa8", "#b87ab8", "#9a5a9e", "#c48ac4"],
    soil: "#4a3a30",
    vegSoil: "#5a4636",
    pathBed: "#8a7a62",
    stones: ["#aaa69c", "#9a968c", "#bab6ac", "#8e8a80"],
    path: "flag",
    hedge: ["#4f6a3a", "#425c32", "#5a7642"],
    hedgeFlower: "#f2c94c",
    wall: "stone",
    floor: "flag",
    shadeCol: "50,50,40",
  },
  // By the mill: a lush river meadow, cobbles in the mill yard, old stone walls.
  mill: {
    grass: "#9db776",
    mottle: [P.grassLight, "#8eac6a", "#b0c688", P.sage, "#a2bb7e", "#bfce94"],
    meadowMottle: ["#c8d6a0", "#d6dba6", "#b8cc94"],
    blades: [P.grassDeep, P.leaf, "#7f9e5a", "#a8c080"],
    dots: [P.white, P.butter],
    dotChance: 0.4,
    meadowFlowers: [P.white, P.butter, "#e8a6c0", "#b9a6e0", P.butter, "#f0c86a"],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#cbb994",
    stones: ["#cfc4ae", "#bfb39b", "#d8cdb8", "#b8ab92"],
    path: "cobble",
    hedge: ["#567a4a", "#46683e", "#628a54"],
    hedgeFlower: P.white,
    wall: "stone",
    floor: "flag",
    shadeCol: "40,58,40",
  },
  // Inside the cottage: honey-coloured floorboards and plastered walls.
  inside: {
    grass: "#b88a5e",
    mottle: ["#c49a6c", "#a97c52"],
    meadowMottle: ["#c49a6c"],
    blades: ["#a97c52"],
    dots: [P.white],
    dotChance: 0,
    meadowFlowers: [P.white],
    soil: P.soil,
    vegSoil: "#80614a",
    pathBed: "#c49a6c",
    stones: [P.stone],
    path: "flag",
    hedge: ["#7a5a40", "#6a4c36", "#8a6a50"],
    hedgeFlower: P.white,
    wall: "plaster",
    floor: "boards",
    shadeCol: "70,48,30",
  },
};

/** Ponds as organic shapes (world units). */
export function pondShape(w: Extract<Water, { kind: "pond" }>) {
  return { cx: w.cx * TILE, cy: w.cy * TILE, rx: w.rx * TILE, ry: w.ry * TILE };
}
/** A made pool's outline, in world units: a long rectangle with well-rounded corners, as wide and as deep as the pond is given. */
function formalShape(w: Extract<Water, { kind: "pond" }>) {
  const { cx, cy, rx, ry } = pondShape(w);
  return { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2, rad: Math.min(rx, ry) * 0.6 };
}
export function pondPath(w: Extract<Water, { kind: "pond" }>): Path2D {
  const { cx, cy, rx, ry } = pondShape(w);
  // (A made pool is cut square, its corners rounded; a pond is whatever shape the ground left it.)
  if (w.formal) {
    const f = formalShape(w);
    return rect(f.x, f.y, f.w, f.h, f.rad);
  }
  return blob(rng(w.seed), cx, cy, rx, ry, 0.06, 14);
}
/** A stream's line in world units. */
const streamPts = (w: Extract<Water, { kind: "stream" }>) => w.pts.map(([x, y]) => [x * TILE, y * TILE] as [number, number]);
function streamPath(pts: readonly [number, number][]): Path2D {
  const p = new Path2D();
  p.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]!;
    const [nx, ny] = pts[i + 1]!;
    p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const last = pts[pts.length - 1]!;
  p.lineTo(last[0], last[1]);
  return p;
}

function waterBox(w: Water): [number, number, number, number] {
  if (w.kind === "sea") return [-Infinity, w.y0 * TILE, Infinity, Infinity];
  if (w.kind === "pond") {
    const { cx, cy, rx, ry } = pondShape(w);
    return [cx - rx, cy - ry, cx + rx, cy + ry];
  }
  const xs = w.pts.map((p) => p[0] * TILE);
  const ys = w.pts.map((p) => p[1] * TILE);
  const m = w.width * TILE;
  return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
}

/** Paint one chunk. The context is in world units with the chunk's top-left at (0, 0). */
/** The ground's colours in this month's look (high summer is the painted original). */
/** A room finished its own way (the bakery's quarry tiles, the tea room's chequered floor and striped paper). */
function withInterior(st: Style, i: AreaDef["interior"]): Style {
  if (!i) return st;
  return { ...withFinish(st, i), rooms: i.rooms ?? st.rooms };
}
function withFinish(st: Style, i: Finish): Style {
  return {
    ...st,
    floor: i.floor ?? st.floor,
    plaster: i.plaster ?? st.plaster,
    panel: i.panel ?? st.panel,
    stripe: i.stripe ?? st.stripe,
    finish: i.wall ?? st.finish,
    paper: i.paper ?? st.paper,
    dado: i.dado ?? st.dado,
    carpet: i.carpet ?? st.carpet,
    checks: i.checks ?? st.checks,
    beam: i.beam ?? st.beam,
    // (Painted timber: what shows of the walls from outside, round the edges of the place, is painted too.)
    hedge: i.beam ? [shade(i.beam, 0.05), i.beam, shade(i.beam, -0.06)] : st.hedge,
  };
}

/** Each part of a house finished its own way (its zones), over how the house is finished as a whole. */
function zoned(st: Style, def: AreaDef): { at: (x: number, y: number) => Style; zone: (x: number, y: number) => string } {
  const z = def.interior?.zones;
  if (!z) return { at: () => st, zone: () => "." };
  const cache = new Map<string, Style>();
  const zone = (x: number, y: number) => z.map[y]?.[x] ?? ".";
  return {
    zone,
    at: (x, y) => {
      const k = zone(x, y);
      const f = z.finish[k];
      if (!f) return st;
      let out = cache.get(k);
      if (!out) cache.set(k, (out = withFinish(st, f)));
      return out;
    },
  };
}

function seasonStyle(st: Style, look: SeasonLook | undefined): Style {
  if (!look) return st;
  const toward = (cols: readonly string[], to: string, t: number) => cols.map((c) => mix(c, to, t));
  switch (look.season) {
    case "spring": {
      const early = look.phase === "early";
      return {
        ...st,
        grass: mix(st.grass, "#b7d47c", 0.2),
        mottle: [...st.mottle, "#c4dc8a"],
        // Crocuses early on, then daisies and buttercups in the lawn.
        dots: early ? ["#a98bd6", "#f2d14a", P.white, "#c8a8ec"] : [P.white, P.butter, "#f2d14a", P.white],
        dotChance: Math.min(1, st.dotChance * 2),
        meadowFlowers: early ? ["#a98bd6", "#f2d14a", P.white, "#c8a8ec"] : [...st.meadowFlowers, "#7d9be0", "#f2d14a"],
      };
    }
    case "summer":
      return st;
    case "autumn": {
      const t = 0.12 + look.turn * 0.28;
      return {
        ...st,
        grass: mix(st.grass, "#b2a565", t),
        mottle: [...toward(st.mottle, "#b8a060", t), "#c2a35c"],
        meadowMottle: toward(st.meadowMottle, "#c8b070", t),
        blades: [...toward(st.blades, "#a08a4c", t), "#b49a58"],
        dots: ["#b58ad6", P.white],
        dotChance: st.dotChance * 0.4,
        meadowFlowers: ["#b58ad6", "#8f6fc2", P.white, "#d9c27a"],
        hedge: toward(st.hedge, "#6f6a3a", 0.1),
      };
    }
    case "winter":
      // Deep snow: the lawns and meadows are a snowfield (the paths are swept).
      if (look.snow >= 0.85)
        return {
          ...st,
          grass: "#eef2f6",
          mottle: ["#ffffff", "#e2e9f1", "#f6f8fb", "#dde5ee", "#ffffff"],
          meadowMottle: ["#ffffff", "#e6edf4"],
          blades: ["#d9e1ea", "#e4eaf1", "#cfd8e2"],
          dots: [P.white],
          dotChance: 0,
          meadowFlowers: ["#e8edf3", "#dde4ec"],
        };
      return {
        ...st,
        grass: mix(st.grass, "#c3cbbd", 0.35),
        mottle: toward(st.mottle, "#cfd5c9", 0.35),
        meadowMottle: toward(st.meadowMottle, "#d4d8cc", 0.35),
        blades: toward(st.blades, "#9aa38c", 0.35),
        dots: [P.white],
        dotChance: 0,
        meadowFlowers: ["#d8cdb5", "#c9bfa6"],
      };
  }
}

/** Deep midwinter, snow lying thick (an area that's always in the week before Christmas). */
const MIDWINTER: SeasonLook = { season: "winter", phase: "mid", month: 11, key: "midwinter", leaf: 0, turn: 0, blossom: 0, fruit: false, snow: 1, frost: 0, litter: 0 };

/** The season as it shows outdoors here (none indoors or under glass; Italy's winters are mild). */
export function outdoorLook(def: Pick<AreaDef, "theme" | "wintry"> & Partial<Pick<AreaDef, "id" | "summery">>, look: SeasonLook | undefined): SeasonLook | undefined {
  if (def.theme === "inside" || def.theme === "glass") return undefined;
  // (Willowmere: midsummer, whatever the month at home.)
  if (def.summery) return lookOfMonth(6);
  // (The Christmas Village: deep, snowy midwinter, whatever the month at home.)
  if (def.wintry) return MIDWINTER;
  if (!look) return undefined;
  // (Snow seldom lies in the Italian garden: a white frost instead. By the sea it lies thinner,
  // in patches.)
  if (def.theme === "italian" && look.snow > 0) return { ...look, snow: 0, frost: Math.max(look.frost, look.snow * 0.6), key: `${look.key}i` };
  if (def.theme === "harbour" && look.snow > 0) return { ...look, snow: look.snow * 0.5, key: `${look.key}h` };
  return look;
}

/** Paint a chunk of the ground, with its top-left `pad` world units above and left of the canvas's origin (and `pad` more all round). */
/** The plain color of the ground here (in this season), to stand in for a patch not painted yet. */
export function groundColor(def: AreaDef, look?: SeasonLook): string {
  return withInterior(seasonStyle(STYLES[def.theme], outdoorLook(def, look)), def.interior).grass;
}

/**
 * A wall she's putting up inside her cottage (in Decorate), painted just as it will stand, in the
 * world's coordinates: `def` is the room with it up (its wallpapers and all); `cells`, its tiles
 * (its doorways left open); `tops`, where its top goes on up over the wall it runs into.
 */
export function paintWallPlan(def: AreaDef, ctx: Ctx, cells: readonly { x: number; y: number; door: boolean }[], tops: readonly number[]) {
  const st = withInterior(seasonStyle(STYLES[def.theme], undefined), def.interior);
  const zones = zoned(st, def);
  const T = (x: number, y: number) => at(def, x, y);
  for (const c of cells) if (!c.door) paintWall(ctx, zones.at(c.x, c.y), c.x, c.y, def.salt, T, { hers: true, top: false });
  for (const k of tops) {
    const x = k % def.cols;
    const y = (k - x) / def.cols;
    paintWall(ctx, zones.at(x, y), x, y, def.salt, T, { hers: false, top: true });
  }
}

export function paintChunk(def: AreaDef, ctx: Ctx, chunkX: number, chunkY: number, look?: SeasonLook, pad = 0) {
  const steps = paintChunkSteps(def, ctx, chunkX, chunkY, look, pad);
  while (!steps.next().done);
}

/**
 * The same painting, a little at a time: each step paints a row of tiles of one layer (or part of a
 * long one; or a tile of the hedges and walls, or a band of the snow on them), so the game can paint
 * a chunk ahead of time, a few steps a frame, without the frame having to wait for all of it
 * (game/game.ts, `warmAhead`). Run to the end, it's just what `paintChunk` paints.
 */
export function* paintChunkSteps(def: AreaDef, ctx: Ctx, chunkX: number, chunkY: number, look?: SeasonLook, pad = 0): Generator<void, void, undefined> {
  const sl = outdoorLook(def, look);
  const st = withInterior(seasonStyle(STYLES[def.theme], sl), def.interior);
  const zones = zoned(st, def);
  const salt = def.salt;
  const T = (x: number, y: number) => at(def, x, y);
  const ox = chunkX * CHUNK_W;
  const oy = chunkY * CHUNK_W;
  ctx.save();
  ctx.translate(pad - ox, pad - oy);
  ctx.beginPath();
  ctx.rect(ox - pad, oy - pad, CHUNK_W + 2 * pad, CHUNK_W + 2 * pad);
  ctx.clip();

  const tx0 = chunkX * CHUNK;
  const ty0 = chunkY * CHUNK;
  // Tiles whose painting can reach into this chunk.
  // (A row at a time, then a step: see paintChunkSteps. Or sooner, part way along a row, once a
  // step has gone on a while: some rows are a lot of painting.)
  function* near(pad: number, fn: (x: number, y: number, t: Terrain) => void): Generator<void, void, undefined> {
    let since = performance.now();
    for (let y = ty0 - pad; y < ty0 + CHUNK + pad; y++) {
      for (let x = tx0 - pad; x < tx0 + CHUNK + pad; x++) {
        fn(x, y, T(x, y));
        if (performance.now() - since > STEP_MS) {
          yield;
          since = performance.now();
        }
      }
      yield;
      since = performance.now();
    }
  }

  // 1. The ground, mottled like a wet-in-wet wash. (It's all soft, so it's painted small, then
  // spread over the chunk: it looks just the same, for a fraction of the work. A little more all
  // round than the chunk, so the softening runs on into the next one without a seam.)
  const small = typeof document === "undefined" ? null : document.createElement("canvas");
  const n = Math.round(CHUNK_W * WASH);
  if (small) {
    small.width = n + 2 * WASH_PAD;
    small.height = n + 2 * WASH_PAD;
  }
  const sg = small?.getContext("2d") ?? null;
  const ground = sg ?? ctx;
  if (sg) {
    sg.scale(WASH, WASH);
    sg.translate(WASH_PAD / WASH - ox, WASH_PAD / WASH - oy);
  }
  ground.fillStyle = st.grass;
  ground.fillRect(ox - CHUNK_W, oy - CHUNK_W, CHUNK_W * 3, CHUNK_W * 3);
  yield* near(2, (x, y, t) => {
    const r = rng(hash(x, y, 11 + salt));
    for (let i = 0; i < 2; i++) {
      const cx = (x + r()) * TILE;
      const cy = (y + r()) * TILE;
      const rad = between(r, 26, 70);
      const meadow = t === "m" || t === "l";
      const col = meadow ? pick(r, st.meadowMottle) : pick(r, st.mottle);
      const g = ground.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, rgba(col, meadow ? 0.42 : 0.3));
      g.addColorStop(1, rgba(col, 0));
      ground.fillStyle = g;
      ground.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  });
  if (small && sg) {
    const sp = pad * WASH;
    ctx.drawImage(small, WASH_PAD - sp, WASH_PAD - sp, n + 2 * sp, n + 2 * sp, ox - pad, oy - pad, CHUNK_W + 2 * pad, CHUNK_W + 2 * pad);
    small.width = 0;
    small.height = 0;
  }
  yield;

  // 2. Soft shade along the foot of hedges, walls, rocks and thickets.
  yield* near(1, (x, y, t) => {
    if (!isEdge(t) || def.theme === "moor") return;
    const below = T(x, y + 1);
    if (!isEdge(below)) {
      const g = ctx.createLinearGradient(0, (y + 1) * TILE, 0, (y + 1) * TILE + 26);
      g.addColorStop(0, `rgba(${st.shadeCol},0.28)`);
      g.addColorStop(1, `rgba(${st.shadeCol},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x * TILE, (y + 1) * TILE, TILE, 26);
    }
  });

  // 3. Floors of tiles (the glasshouse, terraces), and floorboards indoors (under the furniture too).
  const indoors = def.theme === "inside";
  yield* near(1, (x, y, t) => {
    if (t === "x" || (indoors && (t === "C" || t === "g"))) paintFloorTile(ctx, zones.at(x, y), x, y, salt, T);
  });
  // (Where one room's floor meets another's, a wooden threshold.)
  if (indoors && def.interior?.zones)
    yield* near(1, (x, y, t) => {
      if (t === "W" || t === "H") return;
      const here = zones.at(x, y).floor;
      const up = T(x, y - 1);
      const left = T(x - 1, y);
      if (up !== "W" && up !== "H" && zones.at(x, y - 1).floor !== here) paintThreshold(ctx, x, y, "top");
      if (left !== "W" && left !== "H" && zones.at(x - 1, y).floor !== here) paintThreshold(ctx, x, y, "left");
    });

  // 4. Flower beds: dark crumbly soil with a pebble edge.
  yield* near(1, (x, y, t) => {
    if (!isBed(t)) return;
    const r = rng(hash(x, y, 23 + salt));
    const p = new Path2D();
    const inset = 2;
    // Neighbouring bed tiles meet exactly (opaque soil, so there are no seams between them).
    const l = isBed(T(x - 1, y)) ? -1 : inset;
    const rr = isBed(T(x + 1, y)) ? -1 : inset;
    const tp = isBed(T(x, y - 1)) ? -1 : inset;
    const bt = isBed(T(x, y + 1)) ? -1 : inset;
    const rad = (a: number, b: number) => (a > 0 && b > 0 ? 9 : 0);
    p.roundRect(x * TILE + l, y * TILE + tp, TILE - l - rr, TILE - tp - bt, [rad(l, tp), rad(rr, tp), rad(rr, bt), rad(l, bt)]);
    wash(ctx, p, t === "v" ? st.vegSoil : st.soil, { alpha: 1, edge: 0, soft: 0, grainAmt: 0.22, box: [x * TILE - 6, y * TILE - 6, TILE + 12, TILE + 12] });
    speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 26, [P.soilDeep, P.soilLight, "#a58466"], [0.6, 1.6], 0.55);
    // Furrows in the vegetable rows.
    if (t === "v") for (let k = 0; k < 2; k++) line(ctx, curve(x * TILE + 3, y * TILE + 14 + k * 15, (x + 1) * TILE - 3, y * TILE + 14 + k * 15, between(r, -1.5, 1.5)), P.soilDeep, 1.4, 0.35);
    // In the moon garden, silver-leaved plants carpet the beds between the flowers.
    if (def.theme === "moon")
      for (let k = 0; k < 7; k++) {
        const lx = (x + r()) * TILE;
        const ly = (y + r()) * TILE;
        for (let q = 0; q < 5; q++) wash(ctx, leaf(lx, ly, between(r, 4, 7), 2.2, (q / 5) * Math.PI * 2 + r()), pick(r, ["#b8c4bc", "#a9b8ae", "#c9d2ca", "#9fb0a6"]), { alpha: 0.9, edge: 0.25, soft: 0, light: 0.3 });
      }
  });
  yield* near(1, (x, y, t) => {
    if (!isBed(t)) return;
    const r = rng(hash(x, y, 29 + salt));
    const edge = (dx: number, dy: number) => !isBed(T(x + dx, y + dy));
    const pebble = (px: number, py: number) => {
      const s = between(r, 2.6, 4.2);
      wash(ctx, ellipse(px, py, s * 1.25, s), pick(r, [P.stone, "#e3dccf", P.stoneDeep, "#d6cbb7"]), { alpha: 0.95, edge: 0.45, soft: 0.4, grainAmt: 0.1, light: 0.25, box: [px - 6, py - 6, 12, 12] });
    };
    if (t === "v") {
      // Plank edging for the vegetable rows.
      if (edge(0, -1)) wash(ctx, roundBar(x * TILE - 1, y * TILE - 2, TILE + 2, 5), P.wood, { alpha: 0.9, edge: 0.4, soft: 0.3, box: [x * TILE, y * TILE - 4, TILE, 10] });
      if (edge(0, 1)) wash(ctx, roundBar(x * TILE - 1, (y + 1) * TILE - 3, TILE + 2, 5), P.wood, { alpha: 0.9, edge: 0.4, soft: 0.3, box: [x * TILE, (y + 1) * TILE - 5, TILE, 10] });
      return;
    }
    for (let k = 0; k < 5; k++) {
      const f = (k + 0.5) / 5;
      if (edge(0, -1)) pebble(x * TILE + f * TILE, y * TILE + 2);
      if (edge(0, 1)) pebble(x * TILE + f * TILE, (y + 1) * TILE - 2);
      if (edge(-1, 0)) pebble(x * TILE + 2, y * TILE + f * TILE);
      if (edge(1, 0)) pebble((x + 1) * TILE - 2, y * TILE + f * TILE);
    }
  });
  // Raised planters (the glasshouse benches): soil in a wooden frame.
  yield* near(1, (x, y, t) => {
    if (t === "b") paintPlanter(ctx, x, y, salt, T);
  });
  // Beds she has dug herself: turned earth with a soft, hand-dug edge and furrows.
  yield* near(1, (x, y, t) => {
    if (t === "u") paintDug(ctx, st, x, y, T);
  });

  // 5. Paths: a sandy bed, then cobbles (or gravel, or flagstones); earth trails. (Not in a doorway
  //    she's made through a wall of her own: the floor just goes on through it.)
  const ways = new Set(def.interior?.ways ?? []);
  const pathAt = (t: Terrain, x: number, y: number) => isPath(t) && !ways.has(y * def.cols + x);
  yield* near(1, (x, y, t) => {
    if (!pathAt(t, x, y) || st.path === "stepping") return;
    const p = new Path2D();
    const join = (dx: number, dy: number) => pathAt(T(x + dx, y + dy), x + dx, y + dy);
    const l = join(-1, 0) ? -3 : 1;
    const rr = join(1, 0) ? -3 : 1;
    const tp = join(0, -1) ? -3 : 1;
    const bt = join(0, 1) ? -3 : 1;
    p.roundRect(x * TILE + l, y * TILE + tp, TILE - l - rr, TILE - tp - bt, 12);
    wash(ctx, p, st.pathBed, { alpha: 0.95, edge: 0, soft: 2, grainAmt: 0.2, box: [x * TILE - 6, y * TILE - 6, TILE + 12, TILE + 12] });
  });
  yield* near(1, (x, y, t) => {
    if (!pathAt(t, x, y)) return;
    if (st.path === "cobble") paintCobbles(ctx, st, x, y, salt);
    else if (st.path === "gravel") paintGravel(ctx, st, x, y, salt);
    else if (st.path === "stepping") paintStepping(ctx, st, x, y, salt);
    else paintFlags(ctx, st, x, y, salt);
  });
  if (def.trails) {
    paintTrails(ctx, def, ox, oy);
    yield;
  }
  else
    yield* near(1, (x, y, t) => {
      if (t === "d") paintTrail(ctx, def.theme, x, y, salt, T);
    });

  // 6. Water: ponds and streams (and the bridges and stepping stones across them). A canal's stone
  //    coping goes down first, all of it, so where a canal opens into its basin the water runs on
  //    through, with no coping across the join.
  const near6 = (w: Water) => {
    const [x0, y0, x1, y1] = waterBox(w);
    const m = TILE * 1.5;
    return !(ox > x1 + m || ox + CHUNK_W < x0 - m || oy > y1 + m || oy + CHUNK_W < y0 - m);
  };
  for (const w of def.waters) if (w.kind === "stream" && w.canal && near6(w)) paintCanal(ctx, w, "coping");
  for (const w of def.waters) {
    if (!near6(w)) continue;
    if (w.kind === "sea") paintSea(ctx, def, w, tx0 - 2, ty0 - 2, tx0 + CHUNK + 2, ty0 + CHUNK + 2);
    else if (w.kind === "pond") paintPond(ctx, w, def.theme);
    else if (w.canal) paintCanal(ctx, w, "water");
    else paintStream(ctx, w, def.theme);
    yield;
  }
  if (def.trails) {
    paintBridges(ctx, def, ox, oy);
    yield;
  }
  else
    yield* near(1, (x, y, t) => {
      if (t === "=") paintCrossing(ctx, def.theme, x, y, salt, T);
    });
  // The beach: sand down to the water's edge (and under the rocks along it, above the tide).
  const sea = def.waters.find((w): w is Sea => w.kind === "sea");
  yield* near(1, (x, y, t) => {
    const rockOnSand = t === "R" && [T(x - 1, y), T(x + 1, y), T(x, y - 1), T(x, y + 1)].includes("n") && !(sea && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isSea(def, sea, x + dx!, y + dy!)));
    if (t === "n" || rockOnSand) paintSand(ctx, def, sea, x, y);
  });

  // 7. Ground detail: brush-stroke blades, clover and tiny flowers; meadows full of flowers;
  //    long grass; leaf litter in the wood.
  const deepSnow = Boolean(sl && sl.snow >= 0.85);
  yield* near(1, (x, y, t) => {
    if (indoors || !isGround(t)) return;
    const r = rng(hash(x, y, 41 + salt));
    if (def.theme === "moor" && t === "m") return paintHeather(ctx, x, y, r, sl);
    if (def.theme === "moor" && t === "l") return paintBracken(ctx, x, y, r, sl);
    // (Under deep snow: drifts, a glint here and there, and dry grass poking through; the leaves
    // and the flowers are all under it.)
    if (deepSnow) return paintSnowGround(ctx, r, x, y, t === "l" ? 2 : t === "m" ? 1 : 0, patchNoise(x, y, salt * 7 + 23, 2.6));
    if (t === "l") return paintLongGrass(ctx, st, x, y, r);
    if (def.theme === "japanese") return paintMoss(ctx, st, x, y, r);
    const meadow = t === "m";
    const blades = meadow ? 22 : 13;
    for (let i = 0; i < blades; i++) {
      const bx = (x + r()) * TILE;
      const by = (y + r()) * TILE;
      const h = between(r, 3, meadow ? 9 : 6.5);
      const col = pick(r, st.blades);
      line(ctx, curve(bx, by, bx + between(r, -2, 2), by - h, between(r, -1.5, 1.5)), col, between(r, 0.7, 1.3), 0.55);
    }
    if (meadow || r() < st.dotChance) {
      // (In a meadow, the flowers come in drifts: here mostly one color, there another, thicker in places.)
      const drift = st.meadowFlowers[Math.min(st.meadowFlowers.length - 1, Math.floor(patchNoise(x, y, salt * 7 + 9, 3.2) * st.meadowFlowers.length))]!;
      const flowers = meadow ? 3 + Math.round(patchNoise(x, y, salt * 7 + 10, 2.6) * 8) : 1;
      for (let i = 0; i < flowers; i++) {
        const fx = (x + r()) * TILE;
        const fy = (y + r()) * TILE;
        const col = meadow ? (r() < 0.6 ? drift : pick(r, st.meadowFlowers)) : pick(r, st.dots);
        line(ctx, curve(fx, fy + 4, fx, fy, 0.6), P.leafDeep, 0.8, 0.6);
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.fillStyle = rgba(col, 0.9);
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(a) * 1.5, fy + Math.sin(a) * 1.5, 1.3, 1.1, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgba(P.gold, 0.9);
        ctx.beginPath();
        ctx.arc(fx, fy, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (st.litter) {
      // Fallen leaves, twigs and moss on the forest floor.
      for (let i = 0; i < 9; i++) {
        const lx = (x + r()) * TILE;
        const ly = (y + r()) * TILE;
        wash(ctx, leaf(lx, ly, between(r, 3, 5.5), between(r, 1.4, 2.2), r() * 6.28), pick(r, st.litter), { alpha: 0.75, edge: 0.3, soft: 0, grainAmt: 0 });
      }
      if (r() < 0.3) line(ctx, curve((x + r()) * TILE, (y + r()) * TILE, (x + r()) * TILE, (y + r()) * TILE, 2), "#6b5238", 1, 0.5);
      if (r() < 0.25) wash(ctx, blob(r, (x + r()) * TILE, (y + r()) * TILE, between(r, 5, 9), between(r, 3, 5), 0.25, 8), "#7d9a4f", { alpha: 0.6, edge: 0.1, soft: 1.5, grainAmt: 0.1 });
    }
    if (t === "." || t === "m") paintPatches(ctx, def.theme, x, y, t, rng(hash(x, y, 59 + salt)), salt, sl);
  });

  // 8. Grass spilling over the edges of paths and beds.
  yield* near(1, (x, y, t) => {
    if (indoors || (!isPath(t) && !isBed(t) && t !== "n" && !(t === "d" && !def.trails))) return;
    const r = rng(hash(x, y, 47 + salt));
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ] as const) {
      if (!isGround(T(x + dx, y + dy))) continue;
      // (Under deep snow, a bank of it along the edge of a swept path, not grass.)
      if (deepSnow) {
        if (!isBed(t)) paintSnowBank(ctx, r, x, y, dx, dy);
        continue;
      }
      for (let i = 0; i < 6; i++) {
        const f = r();
        const ex = dx === 0 ? (x + f) * TILE : dx < 0 ? x * TILE : (x + 1) * TILE;
        const ey = dy === 0 ? (y + f) * TILE : dy < 0 ? y * TILE : (y + 1) * TILE;
        const len = between(r, 3, 6);
        line(ctx, curve(ex, ey, ex - dx * len + between(r, -2, 2), ey - dy * len - (dy === 0 ? 2 : 0), 1), pick(r, [P.grassDeep, P.leaf, P.grassDark]), 1, 0.6);
      }
    }
  });

  // 8b. The season on the ground: fallen leaves, lying snow, frost.
  // (A tile at a time: the gaps in the edges, painted again with the edges, get theirs then too.)
  const seasonOn = (g: Ctx, x: number, y: number, t: Terrain) => {
    if (!sl) return;
    const ground = isGround(t);
    const path = isPath(t) || t === "d";
    const bed = isBed(t) || t === "u";
    if (!ground && !path && !bed) return;
    const r = rng(hash(x, y, 53 + salt));
    const deep = sl.snow >= 0.85;
    if (sl.litter > 0 && !deep) paintLitter(g, r, x, y, Math.round((ground ? 6 : 2) * sl.litter));
    // (Under deep snow the lawns are already white: the beds are covered, and the paths are
    // swept, with just a crisp dusting of flakes on them, never soft white smudges.)
    if (deep && bed) {
      const b = (dx: number, dy: number) => isBed(T(x + dx, y + dy)) || T(x + dx, y + dy) === "u";
      paintSnowBed(g, r, x, y, t === "v", { l: b(-1, 0), r: b(1, 0), t: b(0, -1), b: b(0, 1) });
    } else if (deep && path) paintFrost(g, r, x, y, 0.7);
    else if (sl.snow > 0 && !(deep && ground)) paintSnowTile(g, r, x, y, sl.snow, { path, nearWater: nearWater(T, x, y) });
    if (sl.frost > 0 && ground && !deep) paintFrost(g, r, x, y, sl.frost);
    if (deep && ground) paintFrost(g, r, x, y, 0.5);
  };
  if (sl) yield* near(1, (x, y, t) => seasonOn(ctx, x, y, t));

  // 9. The edges: hedges, walls, rocks and thickets (with snow on their tops in winter).
  // (The walls she's put up inside her cottage are painted as the walls of a house with rooms, two
  // tiles high; where one down the room runs into another wall, its top goes on up over that wall.)
  const inner = new Set(def.interior?.inner ?? []);
  const tops = new Set(def.interior?.tops ?? []);
  const edgeAt = (x: number, y: number, t: Terrain) =>
    // (By the sea, beyond the edge is open water: no hedge out there to lean in over it.)
    !(def.seaFrom && (x < 0 || y < 0 || x >= def.cols || y >= def.rows)) &&
    (t === "H" || (t === "g" && !indoors && isEdge(neighbourEdge(T, x, y))) || t === "W" || t === "R" || t === "T");
  // The tiles with an edge on them (most of the open ground has none).
  let ex0 = Infinity;
  let ey0 = Infinity;
  let ex1 = -Infinity;
  let ey1 = -Infinity;
  yield* near(1, (x, y, t) => {
    if (!edgeAt(x, y, t)) return;
    ex0 = Math.min(ex0, x);
    ey0 = Math.min(ey0, y);
    ex1 = Math.max(ex1, x);
    ey1 = Math.max(ey1, y);
  });
  // (The most painting of anything on the ground, so a step for each tile of it, not each row; and
  // `done`, after each, has what's been painted so far really painted then, not all left for later.)
  function* edges(g: Ctx, done?: () => void): Generator<void, void, undefined> {
    for (let y = ty0 - 1; y < ty0 + CHUNK + 1; y++)
      for (let x = tx0 - 1; x < tx0 + CHUNK + 1; x++) {
        const t = T(x, y);
        if (!edgeAt(x, y, t)) continue;
        if (t === "g") {
          const way = gapWay(T, x, y);
          paintGap(g, st, def, sea, x, y, salt, way, deepSnow);
          if (way === "path" || way === "trail" || (way === "worn" && !deepSnow)) seasonOn(g, x, y, way === "path" ? "p" : "d");
        } else if (t === "H") paintHedge(g, st, x, y, salt);
        else if (t === "W") paintWall(g, zones.at(x, y), x, y, salt, T, { hers: inner.has(y * def.cols + x), top: tops.has(y * def.cols + x) });
        else if (t === "R") paintRocks(g, def.theme, x, y, salt);
        else paintThicket(g, def.theme, x, y, salt);
        done?.();
        yield;
      }
  }
  if (ex1 < ex0) {
    // (No edges here: nothing to paint, and no snow to settle on them.)
  } else if (sl && (sl.snow > 0 || sl.frost > 0)) {
    // The snow is worked out pixel by pixel, so only over the part of the chunk where the edges
    // are: their tiles and a tile more all round (what's painted on a tile reaches a little past
    // it), and never past the chunk itself. Except upward: there it reaches a tile past the top of
    // the chunk, where a hedge or a wood carries on up into the chunk above, so the snow (or the
    // frost) sees there's more of it up there and doesn't settle along the chunk's top edge as if
    // that were the top of the hedge: a straight white line across the trees. (Only what's inside
    // the chunk is drawn.)
    const m = ctx.getTransform();
    const k = m.a;
    const px0 = Math.max(0, Math.floor((ex0 - 1) * TILE * k + m.e));
    const py0 = Math.max(-Math.ceil(TILE * k), Math.floor((ey0 - 1) * TILE * k + m.f));
    const px1 = Math.min(ctx.canvas.width, Math.ceil((ex1 + 2) * TILE * k + m.e));
    const py1 = Math.min(ctx.canvas.height, Math.ceil((ey1 + 2) * TILE * k + m.f));
    const layer = px1 > px0 && py1 > py0 ? document.createElement("canvas") : null;
    if (layer) {
      try {
        layer.width = px1 - px0;
        layer.height = py1 - py0;
        // (Read back, so it's kept where reading it is quick.)
        const lg = layer.getContext("2d", { willReadFrequently: true });
        if (lg) {
          lg.setTransform(m.a, m.b, m.c, m.d, m.e - px0, m.f - py0);
          // (A pixel of it read back after each tile: so each is really painted in its own step.)
          yield* edges(lg, () => lg.getImageData(0, 0, 1, 1));
          // The snow, a band at a time; then onto the ground.
          yield* snowCapSteps(layer, (sl.snow > 0 ? 5 : 1.4) * k, sl.snow > 0 ? 0.95 : 0.6, sl.snow > 0 ? 0.1 : 0.04, px0);
          yield;
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(layer, px0, py0);
          ctx.restore();
        }
      } finally {
        // (Let go of at once: done with, or the chunk not wanted after all.)
        layer.width = 0;
        layer.height = 0;
      }
    }
  } else yield* edges(ctx);

  ctx.restore();
}

/** For a gateway: what it's set into (hedge, wall…). */
function neighbourEdge(T: (x: number, y: number) => Terrain, x: number, y: number): Terrain {
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    const n = T(x + dx, y + dy);
    if (isEdge(n)) return n;
  }
  return ".";
}

function roundBar(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.roundRect(x, y, w, h, h / 2);
  return p;
}

// ---------------------------------------------------------------------------
// Paths and floors

function paintCobbles(ctx: Ctx, st: Style, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 31 + salt));
  const n = 4;
  const cell = TILE / n;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const cx = x * TILE + (i + 0.5) * cell + between(r, -1.6, 1.6) + (j % 2 ? cell * 0.25 : -cell * 0.1);
      const cy = y * TILE + (j + 0.5) * cell + between(r, -1.4, 1.4);
      const col = pick(r, st.stones);
      const c = blob(r, cx, cy, cell * between(r, 0.36, 0.46), cell * between(r, 0.3, 0.4), 0.16, 8);
      wash(ctx, c, col, { alpha: 0.95, edge: 0.5, soft: 0.5, grainAmt: 0.16, light: 0.3, box: [cx - cell, cy - cell, cell * 2, cell * 2] });
    }
  }
  // Moss in the cracks, more of it where people rarely walk.
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 10, [P.moss, P.grassDeep, "#9cae6b"], [0.6, 1.5], 0.45);
}

function paintGravel(ctx: Ctx, st: Style, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 33 + salt));
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 90, st.stones.map((c) => shade(c, -0.12)), [0.5, 1.3], 0.7);
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 30, [P.white, ...st.stones], [0.6, 1.6], 0.6);
  if (r() < 0.4) speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 4, [P.moss, P.grassDeep], [0.8, 1.6], 0.45);
}

function paintFlags(ctx: Ctx, st: Style, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 35 + salt));
  // Two large, slightly irregular flagstones per tile, with moss in the joints.
  const split = between(r, 0.38, 0.62);
  const vertical = (x + y) % 2 === 0;
  const parts = vertical
    ? [
        [x * TILE + 2, y * TILE + 2, TILE * split - 3, TILE - 4],
        [x * TILE + TILE * split + 1, y * TILE + 2, TILE * (1 - split) - 3, TILE - 4],
      ]
    : [
        [x * TILE + 2, y * TILE + 2, TILE - 4, TILE * split - 3],
        [x * TILE + 2, y * TILE + TILE * split + 1, TILE - 4, TILE * (1 - split) - 3],
      ];
  for (const [px, py, pw, ph] of parts) {
    const p = new Path2D();
    p.roundRect(px!, py!, pw!, ph!, 4);
    wash(ctx, p, pick(r, st.stones), { alpha: 0.96, edge: 0.45, soft: 0.4, grainAmt: 0.22, light: 0.28, box: [px!, py!, pw!, ph!] });
  }
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 8, [P.moss, "#9cae6b"], [0.6, 1.4], 0.4);
}

function paintTrail(ctx: Ctx, theme: Theme, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain) {
  const r = rng(hash(x, y, 37 + salt));
  const join = (dx: number, dy: number) => {
    const n = T(x + dx, y + dy);
    return n === "d" || n === "g" || n === "=";
  };
  const col = theme === "woodland" ? "#9a7b58" : theme === "italian" ? "#d4bf94" : theme === "moor" ? "#8a6f52" : "#c2a983";
  const p = new Path2D();
  const l = join(-1, 0) ? -6 : 4;
  const rr = join(1, 0) ? -6 : 4;
  const tp = join(0, -1) ? -6 : 4;
  const bt = join(0, 1) ? -6 : 4;
  p.roundRect(x * TILE + l, y * TILE + tp, TILE - l - rr, TILE - tp - bt, 16);
  wash(ctx, p, col, { alpha: 0.9, edge: 0, soft: 4, grainAmt: 0.3, box: [x * TILE - 8, y * TILE - 8, TILE + 16, TILE + 16] });
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 22, [shade(col, -0.2), shade(col, 0.15), "#8a7055"], [0.5, 1.4], 0.55);
  if (theme === "woodland" && r() < 0.35) {
    // A root across the path.
    const yy = (y + between(r, 0.2, 0.8)) * TILE;
    line(ctx, curve(x * TILE - 4, yy, (x + 1) * TILE + 4, yy + between(r, -6, 6), between(r, -4, 4)), "#6b4e34", between(r, 1.6, 2.6), 0.75);
  }
  // A tuft of grass down the middle now and then.
  if (r() < 0.35) for (let i = 0; i < 5; i++) line(ctx, curve((x + 0.5) * TILE + between(r, -6, 6), (y + 0.5) * TILE + 4, (x + 0.5) * TILE + between(r, -8, 8), (y + 0.5) * TILE - between(r, 3, 7), 1), P.grassDeep, 1, 0.6);
}

/** The kinds of floorboards: their colors, how many to a tile, how long the planks run, and the shade of their joints. */
const BOARDS: Partial<Record<Floor, { cols: readonly string[]; rows: number; plank: number; dark: string; fleck: string }>> = {
  boards: { cols: ["#c49a6c", "#bc9163", "#caa274", "#b48a5e", "#c79e70"], rows: 4, plank: 150, dark: "90,60,40", fleck: "#9a7250" },
  pine: { cols: ["#dcb57d", "#d4ab71", "#e0bd88", "#cfa56b", "#d8b078"], rows: 4, plank: 170, dark: "120,84,46", fleck: "#b08550" },
  whitewash: { cols: ["#e9e3d6", "#e2dbcc", "#eee8dc", "#dcd4c3", "#e6dfd0"], rows: 4, plank: 160, dark: "110,100,86", fleck: "#c9bfae" },
  darkboards: { cols: ["#8a6142", "#7f593c", "#946a48", "#76523a", "#8d6444"], rows: 3, plank: 200, dark: "52,34,22", fleck: "#5f4330" },
  sandy: { cols: ["#d8c8ae", "#d2c1a6", "#dccdb5", "#cdbb9f", "#d6c6ac"], rows: 4, plank: 150, dark: "120,100,80", fleck: "#bfae90" },
};

/** Sand trodden in from the beach over sun-bleached boards: little drifts (each kept inside its own tile, so the tiles meet without a seam), loose grains, and now and then a tiny shell. */
function sandOver(ctx: Ctx, r: () => number, bx: number, by: number) {
  const box: [number, number, number, number] = [bx, by, TILE, TILE];
  for (let i = 0; i < 2; i++) if (r() < 0.6) wash(ctx, ellipse(bx + between(r, 13, 31), by + between(r, 12, 32), between(r, 5, 9), between(r, 2.4, 4.4)), "#ead9ab", { alpha: 0.6, edge: 0.55, soft: 0.6, box });
  speckle(ctx, r, bx + 1, by + 1, TILE - 2, TILE - 2, 16, ["#e8d5a2", "#d9c08a", "#f3e6c2"], [0.5, 1.1], 0.75);
  if (r() < 0.07) {
    const sx = bx + between(r, 10, 34);
    const sy = by + between(r, 10, 34);
    wash(ctx, ellipse(sx, sy, 2.6, 2), "#f6e6dc", { alpha: 1, edge: 0.4, light: 0.4 });
    for (const dx of [-1.4, 0, 1.4]) line(ctx, curve(sx, sy + 1.6, sx + dx, sy - 1.6, 0), "#d9b8a8", 0.4, 0.9);
  }
}

function paintFloorTile(ctx: Ctx, st: Style, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain) {
  const r = rng(hash(x, y, 39 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  if (st.floor === "encaustic") {
    // One encaustic diamond per world tile, alternating continuously across the room.
    const terracotta = (x + y) % 2 === 0;
    wash(ctx, rect(bx + 0.6, by + 0.6, TILE - 1.2, TILE - 1.2, 1), terracotta ? "#d6a585" : "#efe6d4", { alpha: 1, edge: 0.2, soft: 0, grainAmt: 0.25, light: 0.15, box: [bx, by, TILE, TILE] });
    const diamond = new Path2D();
    diamond.moveTo(bx + TILE / 2, by + 6);
    diamond.lineTo(bx + TILE - 6, by + TILE / 2);
    diamond.lineTo(bx + TILE / 2, by + TILE - 6);
    diamond.lineTo(bx + 6, by + TILE / 2);
    diamond.closePath();
    wash(ctx, diamond, terracotta ? "#f2ebdc" : "#8a9488", { alpha: 0.75, edge: 0.15, soft: 0, grainAmt: 0.2 });
    // A border band where the floor meets a bed or a wall.
    if (T(x, y - 1) !== "x" && T(x, y - 1) !== "g") wash(ctx, rect(bx, by, TILE, 4, 0), "#5a4a40", { alpha: 0.85, edge: 0, soft: 0 });
    speckle(ctx, r, bx, by, TILE, TILE, 6, ["#b89a7c", "#8f8070"], [0.4, 1], 0.4);
    return;
  }
  if (st.floor === "chequer") {
    // A tea room's floor: cream and soft charcoal squares (or a house's own color), polished, two to a tile each way.
    const h = TILE / 2;
    const darks = st.checks ? [st.checks, shade(st.checks, 0.05), shade(st.checks, -0.04)] : ["#4a4f4c", "#535855", "#464b48"];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const px = bx + i * h;
        const py = by + j * h;
        const dark = (x * 2 + i + y * 2 + j) % 2 === 1;
        ctx.fillStyle = dark ? pick(r, darks) : pick(r, ["#f1eadb", "#ece3d1", "#f4eee2"]);
        ctx.fillRect(px, py, h, h);
        ctx.fillStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.25)";
        ctx.fillRect(px + 2, py + 2, h - 8, 2);
      }
    ctx.fillStyle = "rgba(60,50,40,0.18)";
    ctx.fillRect(bx, by, TILE, 0.7);
    ctx.fillRect(bx, by, 0.7, TILE);
    speckle(ctx, r, bx, by, TILE, TILE, 3, ["#b8ae9c"], [0.4, 0.9], 0.3);
    return;
  }
  const boards = BOARDS[st.floor];
  if (boards) {
    // Floorboards (honey, pale pine, whitewashed, or wide and dark), their joints staggered across the room.
    const rows = boards.rows;
    const ph = TILE / rows;
    for (let k = 0; k < rows; k++) {
      const gy = y * rows + k;
      const plank = boards.plank;
      const off = hash(gy, 5) % plank;
      const py = by + k * ph;
      for (let sx = Math.floor((bx - off) / plank) * plank + off; sx < bx + TILE; sx += plank) {
        const x0 = Math.max(bx, sx);
        const x1 = Math.min(bx + TILE, sx + plank);
        const seg = Math.floor((sx - off) / plank);
        const col = pick(rng(hash(gy, seg, 9)), boards.cols);
        ctx.fillStyle = col;
        ctx.fillRect(x0, py, x1 - x0, ph);
        // The grain, and the joint at the end of the plank.
        ctx.fillStyle = `rgba(${boards.dark},0.18)`;
        ctx.fillRect(x0, py + ph * 0.35, x1 - x0, 0.7);
        if (rows < 4) ctx.fillRect(x0, py + ph * 0.7, x1 - x0, 0.6);
        if (sx >= bx && sx < bx + TILE) {
          ctx.fillStyle = `rgba(${boards.dark},0.45)`;
          ctx.fillRect(sx, py, 1, ph);
          // (Old wide boards have their nails showing.)
          if (rows < 4) {
            ctx.fillStyle = `rgba(${boards.dark},0.6)`;
            ctx.fillRect(sx + 3, py + ph * 0.25, 1.2, 1.2);
            ctx.fillRect(sx + 3, py + ph * 0.7, 1.2, 1.2);
          }
        }
      }
      ctx.fillStyle = `rgba(${boards.dark},0.35)`;
      ctx.fillRect(bx, py + ph - 0.8, TILE, 0.8);
    }
    speckle(ctx, r, bx, by, TILE, TILE, 4, [boards.fleck], [0.4, 0.9], 0.4);
    if (st.floor === "sandy") sandOver(ctx, r, bx, by);
    return;
  }
  if (st.floor === "parquet") {
    // Parquet in a basketweave: little squares of three blocks each, turned alternately, waxed to a shine.
    const h = TILE / 2;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const px = bx + i * h;
        const py = by + j * h;
        const across = (x * 2 + i + y * 2 + j) % 2 === 0;
        for (let b = 0; b < 3; b++) {
          ctx.fillStyle = pick(r, ["#c08a52", "#b67f49", "#c9955d", "#ad7843"]);
          if (across) ctx.fillRect(px, py + (b * h) / 3, h, h / 3);
          else ctx.fillRect(px + (b * h) / 3, py, h / 3, h);
          ctx.fillStyle = "rgba(90,58,32,0.35)";
          if (across) ctx.fillRect(px, py + ((b + 1) * h) / 3 - 0.6, h, 0.6);
          else ctx.fillRect(px + ((b + 1) * h) / 3 - 0.6, py, 0.6, h);
        }
        ctx.fillStyle = "rgba(255,240,215,0.12)";
        ctx.fillRect(px + 2, py + 2, h - 6, 1.4);
      }
    ctx.fillStyle = "rgba(80,50,28,0.3)";
    ctx.fillRect(bx, by, TILE, 0.6);
    ctx.fillRect(bx, by, 0.6, TILE);
    return;
  }
  if (st.floor === "terracotta") {
    // Square terracotta tiles, a little uneven, sun-faded.
    const h = TILE / 2;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const px = bx + i * h;
        const py = by + j * h;
        wash(ctx, rect(px + 0.8, py + 0.8, h - 1.6, h - 1.6, 2), pick(r, ["#cf8f62", "#c47f55", "#d89c6d", "#be7a53"]), { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.3, light: 0.25, box: [px, py, h, h] });
      }
    speckle(ctx, r, bx, by, TILE, TILE, 10, ["#a8653f", "#e6b48a"], [0.5, 1.2], 0.45);
    return;
  }
  // The houses' own floors (carpet, slate, brick, little tiles, rush matting).
  if (paintHouseFloor(ctx, st, x, y, salt)) return;
  // Big pale flagstones.
  paintFlags(ctx, st, x, y, salt);
}

function paintPlanter(ctx: Ctx, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain) {
  const r = rng(hash(x, y, 43 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  const join = (dx: number, dy: number) => T(x + dx, y + dy) === "b";
  // The bench's shadow, its wooden frame, and soil on top.
  const l = join(-1, 0) ? 0 : 3;
  const rr = join(1, 0) ? 0 : 3;
  const tp = join(0, -1) ? 0 : 3;
  const bt = join(0, 1) ? 0 : 6;
  ctx.fillStyle = "rgba(60,40,30,0.25)";
  ctx.fillRect(bx + l, by + tp + 5, TILE - l - rr, TILE - tp - bt + 4);
  wash(ctx, rect(bx + l, by + tp, TILE - l - rr, TILE - tp - bt, 2), P.woodDeep, { alpha: 1, edge: 0.4, soft: 0, light: 0.2, grainAmt: 0.3, box: [bx, by, TILE, TILE] });
  wash(ctx, rect(bx + l + 3, by + tp + 3, TILE - l - rr - 6, TILE - tp - bt - 7, 2), "#5c4232", { alpha: 1, edge: 0.2, soft: 0, grainAmt: 0.3, box: [bx, by, TILE, TILE] });
  speckle(ctx, r, bx + 4, by + 4, TILE - 8, TILE - 10, 18, [P.soilLight, "#7b5d47"], [0.5, 1.3], 0.6);
  if (!join(0, 1)) wash(ctx, rect(bx + l, by + TILE - bt - 1, TILE - l - rr, 4, 1), P.wood, { alpha: 0.95, edge: 0.4, soft: 0 });
}

// ---------------------------------------------------------------------------
// Smooth earth trails and their footbridges

function trailBox(pts: readonly (readonly [number, number])[], width: number): [number, number, number, number] {
  const xs = pts.map((p) => p[0] * TILE);
  const ys = pts.map((p) => p[1] * TILE);
  const m = width * TILE + 20;
  return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
}

function paintTrails(ctx: Ctx, def: AreaDef, ox: number, oy: number) {
  const soil = def.theme === "woodland" ? "#9a7b58" : def.theme === "italian" ? "#d4bf94" : def.theme === "moor" ? "#8a6f52" : "#c6ad86";
  for (const tr of def.trails ?? []) {
    const [x0, y0, x1, y1] = trailBox(tr.pts, tr.width);
    if (ox > x1 || ox + CHUNK_W < x0 || oy > y1 || oy + CHUNK_W < y0) continue;
    // (A shell path by the sea: crushed shell, pale and raked, no ruts and no grass down the middle.)
    const shell = tr.shell === true;
    const earth = shell ? "#e4dac8" : soil;
    const pts = tr.pts.map(([x, y]) => [x * TILE, y * TILE] as [number, number]);
    const path = streamPath(pts);
    const w = tr.width * TILE;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Trodden grass either side, then the bare earth, soft-edged.
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = shade(earth, -0.25);
    ctx.lineWidth = w + 10;
    ctx.stroke(path);
    ctx.globalAlpha = 0.95;
    ctx.shadowColor = rgba(earth, 0.6);
    ctx.shadowBlur = 6;
    ctx.strokeStyle = earth;
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
    // Two wheel-ruts, a little paler, with grass down the middle.
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = shade(earth, 0.25);
    ctx.lineWidth = w * 0.7;
    ctx.stroke(path);
    if (def.theme !== "moor" && !shell) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = def.theme === "woodland" ? "#7f9161" : "#a5b878";
      ctx.lineWidth = Math.max(2, w * 0.12);
      ctx.setLineDash([10, 7]);
      ctx.stroke(path);
      ctx.setLineDash([]);
    }
    ctx.restore();
    // Pebbles, soil and the odd root along it.
    const r = rng(hash(Math.round(pts[0]![0]), Math.round(pts[0]![1]), def.salt));
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1]!;
      const [bx, by] = pts[k]!;
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.floor(len / 6);
      for (let i = 0; i < n; i++) {
        const u = r();
        const off = between(r, -0.45, 0.45) * w;
        const nx = -(by - ay) / (len || 1);
        const ny = (bx - ax) / (len || 1);
        const px = ax + (bx - ax) * u + nx * off;
        const py = ay + (by - ay) * u + ny * off;
        ctx.fillStyle = rgba(pick(r, shell ? ["#f7f3ea", "#f0cfc2", "#c9ced2", "#efe2c6", "#a9a49a"] : [shade(earth, -0.22), shade(earth, 0.2), "#8a7055", P.stone]), shell ? 0.85 : 0.7);
        ctx.beginPath();
        ctx.ellipse(px, py, between(r, 0.6, shell ? 2 : 1.6), between(r, 0.5, 1.2), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** Where two lines cross (segment by segment), with the first line's direction there. */
function crossings(a: readonly [number, number][], b: readonly [number, number][]): { x: number; y: number; angle: number }[] {
  const out: { x: number; y: number; angle: number }[] = [];
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const [p1x, p1y] = a[i - 1]!;
      const [p2x, p2y] = a[i]!;
      const [q1x, q1y] = b[j - 1]!;
      const [q2x, q2y] = b[j]!;
      const d = (p2x - p1x) * (q2y - q1y) - (p2y - p1y) * (q2x - q1x);
      if (Math.abs(d) < 1e-9) continue;
      const t = ((q1x - p1x) * (q2y - q1y) - (q1y - p1y) * (q2x - q1x)) / d;
      const u = ((q1x - p1x) * (p2y - p1y) - (q1y - p1y) * (p2x - p1x)) / d;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push({ x: p1x + (p2x - p1x) * t, y: p1y + (p2y - p1y) * t, angle: Math.atan2(p2y - p1y, p2x - p1x) });
    }
  return out;
}

function paintBridges(ctx: Ctx, def: AreaDef, ox: number, oy: number) {
  for (const tr of def.trails ?? []) {
    const tp = tr.pts.map(([x, y]) => [x * TILE, y * TILE] as [number, number]);
    for (const wtr of def.waters) {
      if (wtr.kind !== "stream") continue;
      const sp = wtr.pts.map(([x, y]) => [x * TILE, y * TILE] as [number, number]);
      for (const c of crossings(tp, sp)) {
        const len = (wtr.width + 1.3) * TILE;
        const wide = tr.width * TILE * 0.8;
        if (c.x + len < ox || c.x - len > ox + CHUNK_W || c.y + len < oy || c.y - len > oy + CHUNK_W) continue;
        const r = rng(hash(Math.round(c.x), Math.round(c.y)));
        if (def.theme === "moor") {
          // A clapper bridge: long slabs of granite laid end to end on stone piers.
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.angle);
          ctx.fillStyle = "rgba(30,40,40,0.32)";
          ctx.fillRect(-len / 2, -wide / 2 + 7, len, wide);
          for (const px of [-len / 2, 0, len / 2]) wash(ctx, blob(r, px, wide / 2 + 2, 9, 5, 0.2, 9), "#7f7c74", { alpha: 1, edge: 0.45, light: 0.35 });
          for (const [x0, x1] of [[-len / 2 - 4, 1], [-1, len / 2 + 4]] as const) {
            const slab = new Path2D();
            slab.roundRect(x0, -wide / 2, x1 - x0, wide, 5);
            wash(ctx, slab, pick(r, ["#a6a298", "#9a968c", "#b0aca2"]), { alpha: 1, edge: 0.5, light: 0.5, grainAmt: 0.35, box: [x0, -wide / 2, x1 - x0, wide] });
            speckle(ctx, r, x0 + 3, -wide / 2 + 2, x1 - x0 - 6, wide - 4, 22, ["#d8cfc4", "#6f6a62", "#c9c07a", "#e6e0d6"], [0.5, 1.3], 0.6);
          }
          ctx.restore();
          continue;
        }
        if (def.theme === "woodland" || def.theme === "sanctuary") {
          // Flat stepping stones across, a stride apart.
          const n = Math.max(3, Math.round(len / 22));
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n - 0.5;
            const sx = c.x + Math.cos(c.angle) * t * len + between(r, -3, 3);
            const sy = c.y + Math.sin(c.angle) * t * len + between(r, -3, 3);
            wash(ctx, ellipse(sx + 2, sy + 4, 11, 7), "rgba(30,50,50,0.5)", { alpha: 0.4, edge: 0, soft: 2 });
            wash(ctx, blob(r, sx, sy, between(r, 10, 12.5), between(r, 7.5, 9.5), 0.12, 9), pick(r, [P.stone, "#cfc6b4", P.stoneDeep]), { alpha: 1, edge: 0.5, soft: 0.5, light: 0.45, grainAmt: 0.25, box: [sx - 14, sy - 12, 28, 24] });
            speckle(ctx, r, sx - 8, sy - 6, 16, 10, 6, [P.moss, "#7d9a4f"], [0.8, 1.8], 0.55);
          }
          continue;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        // Shadow on the water, planks across, rails along both sides.
        ctx.fillStyle = "rgba(30,50,50,0.3)";
        ctx.fillRect(-len / 2, -wide / 2 + 6, len, wide);
        const n = Math.floor(len / 9);
        for (let i = 0; i < n; i++) {
          const x = -len / 2 + i * 9;
          wash(ctx, rect(x + 0.5, -wide / 2, 8, wide, 1.5), pick(r, [P.wood, "#b48c66", "#9c7650"]), { alpha: 1, edge: 0.45, light: 0.25, grainAmt: 0.3, box: [x, -wide / 2, 9, wide] });
        }
        for (const side of [-1, 1]) {
          const y = side * (wide / 2 + 1);
          wash(ctx, rect(-len / 2 - 2, y - 2.5, len + 4, 5, 2), P.woodDeep, { alpha: 1, edge: 0.4, light: 0.2, box: [-len / 2, y - 3, len, 6] });
          for (const px of [-len / 2, 0, len / 2]) wash(ctx, ellipse(px, y, 3.4, 3.4), P.woodDark, { alpha: 1, edge: 0.4, light: 0.3 });
        }
        ctx.restore();
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Water

function paintPond(ctx: Ctx, w: Extract<Water, { kind: "pond" }>, theme: Theme) {
  const r = rng(w.seed + 14);
  const { cx, cy, rx, ry } = pondShape(w);
  // Muddy, grassy rim (or, round a made pool, its rim of cut stone).
  if (w.formal) paintCoping(ctx, w);
  else wash(ctx, blob(rng(w.seed - 1), cx, cy + 3, rx + 9, ry + 8, 0.07, 14), theme === "moon" ? "#7d9387" : theme === "glass" ? "#b5ab98" : "#8f9a6a", { alpha: 0.75, edge: 0.1, soft: 4, grainAmt: 0.25 });
  // The water: gradient from the shallows to the deep middle.
  const water = pondPath(w);
  ctx.save();
  const g = ctx.createRadialGradient(cx - rx * 0.15, cy - ry * 0.2, 6, cx, cy, Math.max(rx, ry));
  if (theme === "moon") {
    g.addColorStop(0, "#35486a");
    g.addColorStop(0.6, "#4b6286");
    g.addColorStop(1, "#7f97b2");
  } else {
    g.addColorStop(0, P.waterDark);
    g.addColorStop(0.55, P.waterDeep);
    g.addColorStop(1, P.water);
  }
  ctx.fillStyle = g;
  ctx.fill(water);
  ctx.clip(water);
  const reflect = w.reflect ?? "sky";
  // Reflections of the sky (and the willow, the moon, the trees…).
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = reflect === "moon" ? "#9fb2d2" : "#d6e8ee";
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.35, cy - ry * 0.45, rx * 0.5, ry * 0.18, -0.15, 0, Math.PI * 2);
  ctx.fill();
  if (reflect === "willow") {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = P.leafDeep;
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.62, cy - ry * 0.15, rx * 0.35, ry * 0.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (reflect === "trees") {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = P.leafDark;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + between(r, -rx, rx), cy - ry * between(r, 0.5, 0.9), rx * 0.3, ry * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (reflect === "moon") {
    // The moon, and stars, in the water.
    ctx.globalAlpha = 0.9;
    const mg = ctx.createRadialGradient(cx + rx * 0.25, cy - ry * 0.1, 0, cx + rx * 0.25, cy - ry * 0.1, 26);
    mg.addColorStop(0, "rgba(255,252,232,0.95)");
    mg.addColorStop(0.35, "rgba(255,250,226,0.6)");
    mg.addColorStop(1, "rgba(255,250,226,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(cx + rx * 0.25 - 26, cy - ry * 0.1 - 26, 52, 52);
    for (let i = 0; i < 30; i++) {
      ctx.globalAlpha = between(r, 0.3, 0.8);
      ctx.fillStyle = "#fffbe8";
      ctx.beginPath();
      ctx.arc(cx + between(r, -rx, rx), cy + between(r, -ry, ry), between(r, 0.5, 1.2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (reflect === "glass") {
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 22, cy - ry);
      ctx.lineTo(cx + i * 22 + 10, cy + ry);
      ctx.stroke();
    }
  }
  ctx.restore();
  wash(ctx, water, theme === "moon" ? "#3b4f72" : P.waterDeep, { alpha: 0.18, edge: 0.6, soft: 0, grainAmt: 0.12 });
  // Stones and reeds around the edge (a made pool has its stone rim, and nothing else).
  for (let i = 0; i < (w.formal ? 0 : 22); i++) {
    const a = r() * Math.PI * 2;
    const px = cx + Math.cos(a) * (rx + between(r, -1, 5));
    const py = cy + Math.sin(a) * (ry + between(r, -1, 5));
    if (a > 0.4 && a < 2.4 && r() < 0.5 && theme !== "glass" && theme !== "japanese") {
      // Reeds on the near (south) side.
      for (let k = 0; k < 4; k++) {
        const bx = px + between(r, -4, 4);
        const h = between(r, 10, 20);
        line(ctx, curve(bx, py + 3, bx + between(r, -3, 3), py - h, between(r, -2, 2)), pick(r, [P.leafDeep, P.leaf, P.moss]), 1.4, 0.85);
      }
      continue;
    }
    const s = between(r, 3.5, 7);
    wash(ctx, blob(r, px, py, s * 1.2, s * 0.85, 0.15, 8), pick(r, [P.stone, P.stoneDeep, "#c9c0ae"]), { alpha: 0.95, edge: 0.5, soft: 0.5, light: 0.35, box: [px - 10, py - 10, 20, 20] });
  }
  if (theme === "japanese")
    // A rim of big rounded stones, set in moss, all the way round.
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * Math.PI * 2 + between(r, -0.03, 0.03);
      const px = cx + Math.cos(a) * (rx + between(r, 0, 4));
      const py = cy + Math.sin(a) * (ry + between(r, 0, 4));
      const s = between(r, 6, 11);
      wash(ctx, blob(r, px, py, s * 1.25, s * 0.8, 0.14, 9), pick(r, ["#a8a59a", "#9a978c", "#b8b5aa", "#8c8a80", "#c4c0b4"]), { alpha: 0.98, edge: 0.5, soft: 0.5, light: 0.45, grainAmt: 0.25, box: [px - 16, py - 12, 32, 24] });
      if (r() < 0.4) speckle(ctx, r, px - s, py - s * 0.6, s * 2, s * 0.8, 5, [P.moss, "#7d9a4f"], [0.8, 1.6], 0.6);
    }
  // Lily pads with the odd flower.
  for (const [tx, ty, s] of w.lily ?? []) {
    const px = tx * TILE;
    const py = ty * TILE;
    const rad = 11 * s;
    const pad = new Path2D();
    pad.moveTo(px, py);
    pad.arc(px, py, rad, 0.35, Math.PI * 2 - 0.05);
    pad.closePath();
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, 0.62);
    ctx.translate(-px, -py);
    wash(ctx, pad, "#7fa66a", { alpha: 0.95, edge: 0.45, soft: 0.5, light: 0.3, box: [px - rad, py - rad, rad * 2, rad * 2] });
    line(ctx, curve(px, py, px + rad * 0.8, py - rad * 0.3, 0), "#5f8650", 0.8, 0.6);
    ctx.restore();
    if (s > 0.85) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        wash(ctx, leaf(px - 3, py - 4, 5.5, 2.2, a), k % 2 ? P.blush : P.white, { alpha: 0.95, edge: 0.3, soft: 0.3 });
      }
      ctx.fillStyle = P.butter;
      ctx.beginPath();
      ctx.arc(px - 3, py - 4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * A point on the edge of a rectangle with rounded corners, `s` along it (clockwise from the left end
 * of its top side), and which way is out from there.
 */
function onRoundRect(x: number, y: number, w: number, h: number, rad: number, s: number): [number, number, number, number] {
  const top = w - 2 * rad;
  const side = h - 2 * rad;
  const arc = (Math.PI / 2) * rad;
  const turn = (ox: number, oy: number, from: number, t: number): [number, number, number, number] => {
    const a = from + t / rad;
    return [ox + Math.cos(a) * rad, oy + Math.sin(a) * rad, Math.cos(a), Math.sin(a)];
  };
  const legs: readonly [number, (t: number) => [number, number, number, number]][] = [
    [top, (t) => [x + rad + t, y, 0, -1]],
    [arc, (t) => turn(x + w - rad, y + rad, -Math.PI / 2, t)],
    [side, (t) => [x + w, y + rad + t, 1, 0]],
    [arc, (t) => turn(x + w - rad, y + h - rad, 0, t)],
    [top, (t) => [x + w - rad - t, y + h, 0, 1]],
    [arc, (t) => turn(x + rad, y + h - rad, Math.PI / 2, t)],
    [side, (t) => [x, y + h - rad - t, -1, 0]],
    [arc, (t) => turn(x + rad, y + rad, Math.PI, t)],
  ];
  let left = s;
  for (const [len, f] of legs) {
    if (left <= len) return f(left);
    left -= len;
  }
  return legs[0]![1](0);
}

/**
 * The rim of a made pool: cut honey-colored stone all the way round, each stone a little different,
 * with moss in the joints and a darker line where the stone goes down into the water.
 */
function paintCoping(ctx: Ctx, w: Extract<Water, { kind: "pond" }>) {
  const r = rng(w.seed + 51);
  const { x, y, w: pw, h: ph, rad } = formalShape(w);
  const out = 11;
  // (A soft shadow on the ground round it, then the rim itself, stone by stone.)
  wash(ctx, rect(x - out - 4, y - out, pw + (out + 4) * 2, ph + out * 2 + 6, rad + out + 4), "#6f6a52", { alpha: 0.28, edge: 0, soft: 4, grainAmt: 0 });
  const total = 2 * (pw - 2 * rad) + 2 * (ph - 2 * rad) + 2 * Math.PI * rad;
  const n = Math.max(18, Math.round(total / 19));
  const steps = 4;
  for (let i = 0; i < n; i++) {
    const s0 = (i / n) * total + 0.8;
    const s1 = ((i + 1) / n) * total - 0.8;
    const edge = (k: number) => onRoundRect(x, y, pw, ph, rad, s0 + ((s1 - s0) * k) / steps);
    const p = new Path2D();
    for (let k = 0; k <= steps; k++) {
      const [px, py, nx, ny] = edge(k);
      if (k === 0) p.moveTo(px + nx * out, py + ny * out);
      else p.lineTo(px + nx * out, py + ny * out);
    }
    for (let k = steps; k >= 0; k--) {
      const [px, py, nx, ny] = edge(k);
      p.lineTo(px - nx, py - ny);
    }
    p.closePath();
    const [ex, ey, enx, eny] = onRoundRect(x, y, pw, ph, rad, (s0 + s1) / 2);
    const mx = ex + (enx * out) / 2;
    const my = ey + (eny * out) / 2;
    wash(ctx, p, pick(r, ["#cdbc98", "#c2b08e", "#d4c4a2", "#bfae8a", "#c8b892"]), { alpha: 1, edge: 0.4, soft: 0.3, light: 0.35, grainAmt: 0.3, box: [mx - 16, my - 14, 32, 28] });
    if (r() < 0.35) speckle(ctx, r, mx - 6, my - 4, 12, 8, 4, [P.moss, "#8ba364"], [0.8, 1.6], 0.55);
  }
  // (Where the stone meets the water: a dark wet line just inside the rim.)
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = "#4f5f52";
  ctx.lineWidth = 2;
  ctx.stroke(rect(x + 1, y + 1, pw - 2, ph - 2, Math.max(0, rad - 1)));
  ctx.restore();
}

function paintStream(ctx: Ctx, w: Extract<Water, { kind: "stream" }>, theme: Theme) {
  const pts = streamPts(w);
  const path = streamPath(pts);
  const wpx = w.width * TILE;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Muddy, grassy banks.
  ctx.strokeStyle = theme === "woodland" ? "#6f7b4e" : "#8f9a6a";
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = wpx + 16;
  ctx.stroke(path);
  ctx.strokeStyle = "#a08d6a";
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = wpx + 6;
  ctx.stroke(path);
  // The water, deeper down the middle.
  ctx.globalAlpha = 1;
  ctx.strokeStyle = P.water;
  ctx.lineWidth = wpx;
  ctx.stroke(path);
  ctx.strokeStyle = P.waterDeep;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = wpx * 0.55;
  ctx.stroke(path);
  ctx.strokeStyle = P.waterDark;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = wpx * 0.22;
  ctx.stroke(path);
  ctx.restore();
  // Pebbles and reeds along the banks.
  const r = rng(w.seed);
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1]!;
    const [bx, by] = pts[k]!;
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / (len || 1);
    const ny = (bx - ax) / (len || 1);
    const n = Math.floor(len / 14);
    for (let i = 0; i < n; i++) {
      const t = r();
      const side = r() < 0.5 ? -1 : 1;
      const px = ax + (bx - ax) * t + nx * side * (wpx / 2 + between(r, -2, 4));
      const py = ay + (by - ay) * t + ny * side * (wpx / 2 + between(r, -2, 4));
      if (r() < 0.3) {
        for (let q = 0; q < 3; q++) line(ctx, curve(px + between(r, -3, 3), py + 2, px + between(r, -4, 4), py - between(r, 8, 16), between(r, -2, 2)), pick(r, [P.leafDeep, P.leaf, P.moss]), 1.3, 0.8);
      } else {
        const s = between(r, 2.5, 5);
        wash(ctx, blob(r, px, py, s * 1.2, s * 0.85, 0.15, 8), pick(r, [P.stone, P.stoneDeep, "#c9c0ae"]), { alpha: 0.95, edge: 0.5, soft: 0.4, light: 0.35, box: [px - 8, py - 8, 16, 16] });
      }
    }
  }
}

/**
 * A canal: dug straight, its edges laid with pale coping stones (a joint every stone's length), and
 * the water still and deep green, the far bank dark in it along the top and the sky in it nearer
 * us. Square at the ends (the basin, the lock, the tunnel and the map's edge take it on).
 */
function paintCanal(ctx: Ctx, w: Extract<Water, { kind: "stream" }>, part: "coping" | "water") {
  const pts = streamPts(w);
  const path = streamPath(pts);
  const wpx = w.width * TILE;
  ctx.save();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  if (part === "coping") {
    ctx.strokeStyle = "#7f786c";
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = wpx + 16;
    ctx.stroke(path);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#c2b9a8";
    ctx.lineWidth = wpx + 12;
    ctx.stroke(path);
    ctx.restore();
    // The joints between the stones, and a little moss in some of them.
    const r = rng(w.seed);
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1]!;
      const [bx, by] = pts[k]!;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      for (const side of [-1, 1]) {
        for (let d = 10 + r() * 8; d < len - 4; d += between(r, 20, 26)) {
          const px = ax + ux * d;
          const py = ay + uy * d;
          const nx = -uy * side;
          const ny = ux * side;
          line(ctx, curve(px + nx * (wpx / 2), py + ny * (wpx / 2), px + nx * (wpx / 2 + 6), py + ny * (wpx / 2 + 6), 0), "#8f877a", 1, 0.7);
          if (r() < 0.18) wash(ctx, ellipse(px + nx * (wpx / 2 + 3) + ux * 3, py + ny * (wpx / 2 + 3) + uy * 3, 3, 1.4), P.moss, { alpha: 0.7, edge: 0, soft: 0.6, box: [px - 6, py - 6, 12, 12] });
        }
      }
    }
    return;
  }
  // The water: deep green, darker down the middle, still.
  ctx.strokeStyle = "#5d7d68";
  ctx.lineWidth = wpx;
  ctx.stroke(path);
  ctx.strokeStyle = "#47634f";
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = wpx * 0.66;
  ctx.stroke(path);
  ctx.restore();
  // The far bank's dark reflection along the top edge, and the sky in the water nearer us.
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1]!;
    const [bx, by] = pts[k]!;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const band = (off: number, width: number, color: string, alpha: number) => {
      const p = new Path2D();
      p.moveTo(ax + nx * off, ay + ny * off);
      p.lineTo(bx + nx * off, by + ny * off);
      ctx.save();
      ctx.lineCap = "butt";
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(p);
      ctx.restore();
    };
    const top = ny >= 0 ? -1 : 1;
    band(top * (wpx / 2 - 4), 8, "#2f4536", 0.3);
    band(-top * (wpx / 2 - 12), 14, "#a9c6c4", 0.22);
  }
}

function paintCrossing(ctx: Ctx, theme: Theme, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain) {
  const r = rng(hash(x, y, 45 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  // (The red bridge in the Japanese garden, and the moor's clapper bridge, are pictures of their own.)
  if (theme === "japanese" || theme === "moor") return;
  if (theme === "woodland" || theme === "sanctuary") {
    // Flat stepping stones.
    for (let i = 0; i < 2; i++) {
      const sx = bx + TILE * (0.3 + i * 0.4) + between(r, -3, 3);
      const sy = by + TILE * (0.3 + i * 0.4) + between(r, -3, 3);
      wash(ctx, blob(r, sx, sy, between(r, 9, 12), between(r, 7, 9), 0.12, 9), pick(r, [P.stone, "#cfc6b4", P.stoneDeep]), { alpha: 0.98, edge: 0.5, soft: 0.5, light: 0.4, grainAmt: 0.25, box: [sx - 14, sy - 12, 28, 24] });
      speckle(ctx, r, sx - 8, sy - 6, 16, 10, 5, [P.moss], [0.8, 1.6], 0.5);
    }
    return;
  }
  // A little wooden footbridge: planks across, rails at the sides.
  const across = T(x - 1, y) === "=" || T(x + 1, y) === "=" ? "h" : "v";
  ctx.fillStyle = "rgba(40,50,40,0.25)";
  ctx.fillRect(bx, by + 6, TILE, TILE);
  for (let i = 0; i < 5; i++) {
    const p = across === "v" ? rect(bx + 2, by + i * 8.8, TILE - 4, 7.6, 1.5) : rect(bx + i * 8.8, by + 2, 7.6, TILE - 4, 1.5);
    wash(ctx, p, pick(r, [P.wood, "#b48c66", "#9c7650"]), { alpha: 0.99, edge: 0.45, light: 0.25, grainAmt: 0.3, box: [bx, by, TILE, TILE] });
  }
  for (const side of [0, 1]) {
    const p = across === "v" ? rect(bx + (side ? TILE - 5 : 1), by - 2, 4, TILE + 4, 2) : rect(bx - 2, by + (side ? TILE - 5 : 1), TILE + 4, 4, 2);
    wash(ctx, p, P.woodDeep, { alpha: 0.98, edge: 0.4, soft: 0 });
  }
}

// ---------------------------------------------------------------------------
// Long grass, hedges, walls, rocks and thickets

function paintLongGrass(ctx: Ctx, st: Style, x: number, y: number, r: () => number) {
  for (let i = 0; i < 30; i++) {
    const bx = (x + r()) * TILE;
    const by = (y + r()) * TILE + 6;
    const h = between(r, 9, 18);
    const lean = between(r, -5, 5);
    line(ctx, curve(bx, by, bx + lean, by - h, between(r, -2, 2)), pick(r, st.blades), between(r, 0.8, 1.4), 0.7);
    if (r() < 0.18) {
      // Seed heads.
      wash(ctx, ellipse(bx + lean, by - h - 2, 1.2, 3), pick(r, ["#d7c78e", "#c8b77c", "#e3d6a3"]), { alpha: 0.9, edge: 0.3, soft: 0 });
    }
  }
  if (r() < 0.45) {
    const fx = (x + r()) * TILE;
    const fy = (y + r()) * TILE;
    const col = pick(r, st.meadowFlowers);
    for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 2.2, 1.3, (k / 5) * Math.PI * 2, 0.4), col, { alpha: 0.95, edge: 0.25, soft: 0 });
  }
}

/**
 * How a gap in the edge (for a gate, or a way out of the map) is laid: like the way that leads up
 * to it, so the way runs on through it and out, not a plain patch of color: the path's own stones
 * ("path"), the bare earth of the trail that runs up to it ("trail"), the grass worn bare where
 * everyone goes through ("worn"), or the sand of a beach ("sand"); anything else (a doorway onto a
 * tiled floor) as it always was ("plain"). A gap two or three tiles wide is laid all the one way.
 */
export type GapWay = "path" | "trail" | "worn" | "sand" | "plain";
const SIDES = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;
export function gapWay(T: (x: number, y: number) => Terrain, x: number, y: number): GapWay {
  // (The gap's tiles: this one and those of the gap beside it.)
  const gap: (readonly [number, number])[] = [[x, y]];
  for (let i = 0; i < gap.length && gap.length < 6; i++)
    for (const [dx, dy] of SIDES) {
      const nx = gap[i]![0] + dx;
      const ny = gap[i]![1] + dy;
      if (T(nx, ny) === "g" && !gap.some(([gx, gy]) => gx === nx && gy === ny)) gap.push([nx, ny]);
    }
  const around = gap.flatMap(([gx, gy]) => SIDES.map(([dx, dy]) => T(gx + dx, gy + dy)));
  if (around.includes("p")) return "path";
  if (around.includes("d")) return "trail";
  if (around.includes("n")) return "sand";
  if (around.some((t) => t === "." || t === "m" || t === "l")) return "worn";
  return "plain";
}

/** The bare earth of the trails in an area, as they're laid (see paintTrails and paintTrail). */
function trailEarth(def: AreaDef): string {
  if (def.trails?.length && def.trails.every((t) => t.shell)) return "#e4dac8";
  const th = def.theme;
  return th === "woodland" ? "#9a7b58" : th === "italian" ? "#d4bf94" : th === "moor" ? "#8a6f52" : def.trails ? "#c6ad86" : "#c2a983";
}

/** The gap for a gate or a way out, laid as `way` says (the gate itself, where there is one, is drawn over it as an object). */
function paintGap(ctx: Ctx, st: Style, def: AreaDef, sea: Sea | undefined, x: number, y: number, salt: number, way: GapWay, deepSnow: boolean) {
  if (st.path === "stepping") return paintStepping(ctx, st, x, y, salt);
  const bx = x * TILE;
  const by = y * TILE;
  const p = new Path2D();
  p.roundRect(bx - 2, by - 2, TILE + 4, TILE + 4, 8);
  if (way === "sand") return paintSand(ctx, def, sea, x, y);
  if (way === "worn" && deepSnow) {
    // (Under deep snow, the snow lying on through it, as on the ground either side.)
    return paintSnowGround(ctx, rng(hash(x, y, 41 + salt)), x, y, 0, patchNoise(x, y, salt * 7 + 23, 2.6));
  }
  if (way === "trail" || way === "worn") {
    // Bare earth, soft-edged, as the trail is (or the grass, worn away), and its pebbles and soil.
    const earth = trailEarth(def);
    wash(ctx, p, earth, { alpha: 0.95, edge: 0, soft: 4, grainAmt: 0.3, box: [bx - 8, by - 8, TILE + 16, TILE + 16] });
    speckle(ctx, rng(hash(x, y, 37 + salt)), bx, by, TILE, TILE, 22, [shade(earth, -0.2), shade(earth, 0.15), "#8a7055"], [0.5, 1.4], 0.55);
    return;
  }
  wash(ctx, p, st.pathBed, { alpha: 0.95, edge: 0.1, soft: 1.5 });
  if (way !== "path") return;
  // The path's own stones, on through the gap.
  if (st.path === "cobble") paintCobbles(ctx, st, x, y, salt);
  else if (st.path === "gravel") paintGravel(ctx, st, x, y, salt);
  else paintFlags(ctx, st, x, y, salt);
}

function paintHedge(ctx: Ctx, st: Style, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 53 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  if (st.wall === "bamboo") return paintAzalea(ctx, st, x, y, r);
  for (let i = 0; i < 4; i++) {
    const cx = bx + between(r, 4, TILE - 4);
    const cy = by + between(r, 10, TILE - 8);
    wash(ctx, blob(r, cx, cy, between(r, 16, 24), between(r, 14, 20), 0.14, 10), pick(r, st.hedge), { alpha: 0.96, edge: 0.3, soft: 2, light: 0.35, grainAmt: 0.2, box: [cx - 30, cy - 30, 60, 60] });
  }
  // Leafy texture and highlights.
  for (let i = 0; i < 16; i++) {
    const lx = bx + r() * TILE;
    const ly = by + r() * TILE;
    wash(ctx, leaf(lx, ly, between(r, 4, 7), between(r, 1.6, 2.6), r() * 6.28), pick(r, [P.leaf, "#6d9161", st.hedge[1]!, P.grassDeep]), { alpha: 0.75, edge: 0.2, soft: 0, grainAmt: 0 });
  }
  if (r() < 0.25) {
    // The odd hedge flower (dog rose, hawthorn).
    const fx = bx + between(r, 8, TILE - 8);
    const fy = by + between(r, 8, TILE - 10);
    for (let k = 0; k < 5; k++) wash(ctx, leaf(fx, fy, 3.6, 2, (k / 5) * 6.28), st.hedgeFlower, { alpha: 0.95, edge: 0.2, soft: 0 });
    ctx.fillStyle = P.gold;
    ctx.beginPath();
    ctx.arc(fx, fy, 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Which of the walls she's put up a wall tile is part of: one of hers (`hers`), or where one of hers runs into it (`top`: her wall's top goes on up over it). */
type HerWall = { hers: boolean; top: boolean };

function paintWall(ctx: Ctx, st: Style, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain, mine: HerWall = { hers: false, top: false }) {
  const r = rng(hash(x, y, 59 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  // (Where one of her walls down the room runs into another, the top of hers goes on up over it.)
  if (st.wall === "plaster" && mine.top) return paintJoinedTop(ctx, st, x, y, T);
  // (A house with rooms, or walls papered, boarded or tiled: every wall with floor in front shows its
  // face, finished as it is. So does a wall she's put up herself: two tiles high, as the cottage's are.)
  if (st.wall === "plaster" && (st.rooms || st.finish || st.paper || mine.hers)) return paintRoomWall(ctx, st, x, y, salt, T, mine.hers ? WALL_HIGH : 3);
  if (st.wall === "plaster") {
    const floorBelow = T(x, y + 1) !== "W" && T(x, y + 1) !== "H";
    const wallAbove = T(x, y - 1) === "W";
    const backWall = (wallAbove || floorBelow) && T(x, y + 1) !== "H" && y < 3;
    if (backWall) {
      // The back wall: warm plaster, an oak beam along the top, panelling and a skirting board below.
      wash(ctx, rect(bx, by, TILE, TILE, 0), pick(r, st.plaster ?? ["#efe2c8", "#f2e6cf", "#ecdfc4"]), { alpha: 1, edge: 0, soft: 0, grainAmt: 0.2, box: [bx, by, TILE, TILE] });
      if (st.stripe) {
        // Wallpaper: soft stripes, two to a tile, with a fine line beside each.
        ctx.fillStyle = st.stripe;
        for (let k = 0; k < 2; k++) {
          ctx.globalAlpha = 0.55;
          ctx.fillRect(bx + 4 + k * 22, by, 9, TILE);
          ctx.globalAlpha = 0.35;
          ctx.fillRect(bx + 16 + k * 22, by, 1.4, TILE);
        }
        ctx.globalAlpha = 1;
      }
      if (!wallAbove) {
        ctx.fillStyle = "#6a4c36";
        ctx.fillRect(bx, by, TILE, 9);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(bx, by + 2, TILE, 1.5);
      }
      if (floorBelow) {
        ctx.fillStyle = st.panel ?? "#b9946c";
        ctx.fillRect(bx, by + 16, TILE, TILE - 16);
        ctx.fillStyle = "rgba(90,60,40,0.35)";
        ctx.fillRect(bx, by + 16, TILE, 1.5);
        ctx.strokeStyle = "rgba(90,60,40,0.3)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 4, by + 21, TILE - 8, TILE - 30);
        ctx.fillStyle = "#7a5a40";
        ctx.fillRect(bx, by + TILE - 6, TILE, 6);
      }
      return;
    }
    // The tops of the side and front walls: thick old timber and plaster.
    ctx.fillStyle = "#6a4c36";
    ctx.fillRect(bx, by, TILE, TILE);
    ctx.fillStyle = "#d9c9a8";
    if (x === 0) ctx.fillRect(bx + TILE - 7, by, 7, TILE);
    else if (T(x - 1, y) !== "W" && T(x - 1, y) !== "H") ctx.fillRect(bx, by, 7, TILE);
    if (T(x, y - 1) !== "W" && T(x, y - 1) !== "H") ctx.fillRect(bx, by, TILE, 7);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 3; i++) ctx.fillRect(bx, by + 10 + i * 11, TILE, 1);
    return;
  }
  if (st.wall === "glass") {
    // White iron frame and glass, with green leaves pressed against it from the outside.
    wash(ctx, rect(bx, by, TILE, TILE, 0), "#c9d9cf", { alpha: 1, edge: 0, soft: 0, grainAmt: 0.15 });
    for (let i = 0; i < 6; i++) wash(ctx, blob(r, bx + r() * TILE, by + r() * TILE, between(r, 8, 16), between(r, 6, 12), 0.2, 8), pick(r, ["#9fbd96", "#87a77f", "#b3cda8"]), { alpha: 0.55, edge: 0, soft: 4 });
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(bx + 4, by + 3, 6, TILE - 6);
    ctx.strokeStyle = "#f4f1ea";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, TILE - 3, TILE - 3);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx + TILE / 2, by);
    ctx.lineTo(bx + TILE / 2, by + TILE);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,130,120,0.5)";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
    return;
  }
  if (st.wall === "bamboo") return paintBambooFence(ctx, x, y, r, T);
  if (st.wall === "stucco") {
    // Warm ochre plaster, worn to brick in places, with a stone coping along the top.
    wash(ctx, rect(bx, by, TILE, TILE, 0), pick(r, ["#e6c48e", "#e9c995", "#dfbb84"]), { alpha: 1, edge: 0, soft: 0, grainAmt: 0.35, light: 0.2, box: [bx, by, TILE, TILE] });
    if (r() < 0.35) {
      const px = bx + between(r, 4, 20);
      const py = by + between(r, 6, 24);
      for (let k = 0; k < 4; k++) wash(ctx, rect(px + (k % 2) * 9, py + Math.floor(k / 2) * 6, 8, 5, 1), "#c27a55", { alpha: 0.85, edge: 0.3, soft: 0 });
    }
    speckle(ctx, r, bx, by, TILE, TILE, 14, ["#c9a46e", "#f2dcae"], [0.6, 1.6], 0.5);
    if (T(x, y - 1) !== "W") wash(ctx, rect(bx - 1, by, TILE + 2, 7, 2), "#efe6d6", { alpha: 1, edge: 0.4, light: 0.3, soft: 0 });
    return;
  }
  // Courses of rounded stones.
  for (let row = 0; row < 4; row++) {
    let sx = bx - between(r, 0, 10);
    const sy = by + row * 11 + 1;
    while (sx < bx + TILE) {
      const w = between(r, 11, 18);
      const p = new Path2D();
      p.roundRect(sx + 0.8, sy, w - 1.6, 10, 4);
      wash(ctx, p, pick(r, [P.stone, P.stoneDeep, "#cfc6b6", "#c2b8a6"]), { alpha: 0.97, edge: 0.55, soft: 0.3, light: 0.35, grainAmt: 0.2, box: [sx, sy, w, 10] });
      sx += w;
    }
  }
  // Moss and ferns along the top.
  for (let i = 0; i < 7; i++) {
    const mx = bx + r() * TILE;
    const my = by + r() * TILE;
    wash(ctx, blob(r, mx, my, between(r, 3, 7), between(r, 2, 4), 0.2, 7), pick(r, [P.moss, "#9db06b", P.grassDeep]), { alpha: 0.8, edge: 0.15, soft: 0.8, grainAmt: 0.1 });
  }
  if (r() < 0.35) {
    const fx = bx + between(r, 8, TILE - 8);
    const fy = by + between(r, 10, TILE - 4);
    for (let k = -2; k <= 2; k++) wash(ctx, leaf(fx, fy, 9, 2.4, k * 0.45), P.leaf, { alpha: 0.85, edge: 0.3, soft: 0 });
  }
}

export function paintRocks(ctx: Ctx, theme: Theme, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 61 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  if (theme === "moor") return paintGranite(ctx, x, y, r);
  const base = theme === "moon" ? ["#a9adb4", "#9399a3", "#b9bcc2"] : theme === "harbour" ? ["#9d9a91", "#8c8981", "#aaa79e", "#b5b1a6"] : theme === "japanese" ? ["#8f918a", "#7f8279", "#9fa198", "#74776f"] : ["#b9b09d", "#a59c89", "#c9c0ae", "#9a917e"];
  for (let i = 0; i < 3; i++) {
    const cx = bx + between(r, 6, TILE - 6);
    const cy = by + between(r, 10, TILE - 6);
    const s = between(r, 14, 22);
    wash(ctx, blob(r, cx, cy, s, s * 0.8, 0.18, 9), pick(r, base), { alpha: 0.99, edge: 0.5, soft: 0.6, light: 0.5, grainAmt: 0.3, box: [cx - s, cy - s, s * 2, s * 2] });
  }
  if (theme === "harbour") {
    // Lichen, barnacles and limpets, and a little weed lower down.
    for (let i = 0; i < 4; i++) wash(ctx, blob(r, bx + r() * TILE, by + r() * TILE * 0.6, between(r, 3, 6), between(r, 2, 4), 0.25, 8), pick(r, ["#d9b84a", "#c9c08a", "#e6d6a0"]), { alpha: 0.7, edge: 0.15, soft: 0.8 });
    speckle(ctx, r, bx + 4, by + TILE * 0.45, TILE - 8, TILE * 0.5, 14, ["#e8e4da", "#cfcac0", "#8a867e"], [0.7, 1.6], 0.75);
    for (let i = 0; i < 3; i++) wash(ctx, blob(r, bx + r() * TILE, by + TILE * between(r, 0.7, 0.95), between(r, 4, 8), between(r, 1.5, 3), 0.3, 8), pick(r, ["#6b6a3a", "#5e5f36", "#7a7442"]), { alpha: 0.75, edge: 0.15, soft: 0.8 });
    return;
  }
  // Moss and small ferns.
  for (let i = 0; i < 5; i++) wash(ctx, blob(r, bx + r() * TILE, by + r() * TILE * 0.6, between(r, 4, 9), between(r, 3, 5), 0.25, 8), pick(r, ["#7d9a4f", P.moss, "#91a95c"]), { alpha: 0.85, edge: 0.15, soft: 1, grainAmt: 0.15 });
  if (r() < 0.45) {
    const fx = bx + between(r, 8, TILE - 8);
    const fy = by + between(r, 14, TILE - 2);
    for (let k = -3; k <= 3; k++) wash(ctx, leaf(fx, fy, between(r, 9, 13), 2.4, k * 0.4), pick(r, [P.leaf, P.leafDeep]), { alpha: 0.9, edge: 0.3, soft: 0 });
  }
}

function paintThicket(ctx: Ctx, theme: Theme, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 67 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  if (theme === "japanese") return paintBamboo(ctx, x, y, r);
  if (theme === "moor") return paintGorse(ctx, x, y, r);
  const cols = theme === "moon" ? ["#2f4a40", "#3b594b", "#26403a"] : theme === "italian" ? ["#4d6a3c", "#5b7a46", "#43603a"] : ["#3c5a37", "#4a6b42", "#31502e", "#55784a"];
  wash(ctx, rect(bx - 2, by - 2, TILE + 4, TILE + 4, 0), cols[2]!, { alpha: 0.95, edge: 0, soft: 2, grainAmt: 0.2 });
  for (let i = 0; i < 5; i++) {
    const cx = bx + between(r, 0, TILE);
    const cy = by + between(r, 0, TILE);
    wash(ctx, blob(r, cx, cy, between(r, 18, 28), between(r, 16, 24), 0.16, 10), pick(r, cols), { alpha: 0.95, edge: 0.25, soft: 2.5, light: 0.35, grainAmt: 0.22, box: [cx - 30, cy - 30, 60, 60] });
  }
  for (let i = 0; i < 18; i++) wash(ctx, leaf(bx + r() * TILE, by + r() * TILE, between(r, 4, 7), 2.2, r() * 6.28), pick(r, [mix(cols[0]!, P.leaf, 0.5), cols[1]!, P.leafDark]), { alpha: 0.7, edge: 0.15, soft: 0, grainAmt: 0 });
}

// ---------------------------------------------------------------------------
// The Japanese garden and the moor: moss, stepping stones, azaleas, bamboo, heather,
// bracken, gorse and granite

/** One flat stepping stone a tile, set a little off line, so the path wanders. */
function paintStepping(ctx: Ctx, st: Style, x: number, y: number, salt: number) {
  const r = rng(hash(x, y, 34 + salt));
  const cx = (x + 0.5) * TILE + between(r, -5, 5);
  const cy = (y + 0.5) * TILE + between(r, -4, 4);
  const w = between(r, 15, 18);
  const h = between(r, 11, 14);
  wash(ctx, blob(r, cx + 1, cy + 3, w + 1, h, 0.12, 10), "#4f6440", { alpha: 0.4, edge: 0, soft: 2.5 });
  wash(ctx, blob(r, cx, cy, w, h, 0.12, 10), pick(r, st.stones), { alpha: 1, edge: 0.5, soft: 0.5, light: 0.45, grainAmt: 0.28, box: [cx - w - 4, cy - h - 4, w * 2 + 8, h * 2 + 8] });
  speckle(ctx, r, cx - w * 0.8, cy - h * 0.6, w * 1.6, h * 1.2, 6, ["#8a8478", "#d6d0c4"], [0.6, 1.2], 0.5);
  if (r() < 0.5) speckle(ctx, r, cx - w, cy + h * 0.3, w * 2, h * 0.6, 6, [P.moss, "#7d9a4f"], [0.8, 1.6], 0.6);
  // Now and then a little one beside it.
  if (r() < 0.3) {
    const sx = cx + (r() < 0.5 ? -1 : 1) * (w + 4);
    const sy = cy + between(r, -6, 8);
    wash(ctx, blob(r, sx, sy, 6, 4.5, 0.15, 8), pick(r, st.stones), { alpha: 1, edge: 0.5, soft: 0.4, light: 0.4, box: [sx - 8, sy - 7, 16, 14] });
  }
}

/** Deep moss: soft cushions in many greens, with the odd fern and a few blades. */
function paintMoss(ctx: Ctx, st: Style, x: number, y: number, r: () => number) {
  for (let i = 0; i < 5; i++) {
    const mx = (x + r()) * TILE;
    const my = (y + r()) * TILE;
    wash(ctx, blob(r, mx, my, between(r, 7, 13), between(r, 5, 9), 0.25, 9), pick(r, ["#8fac64", "#6f8e4e", "#a2bc76", "#7a9858", "#5f7e44"]), { alpha: 0.55, edge: 0.15, soft: 2, grainAmt: 0.2 });
  }
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 34, ["#9bb46e", "#6a8a4c", "#b2c684", "#58763e"], [0.6, 1.4], 0.7);
  for (let i = 0; i < 4; i++) {
    const bx = (x + r()) * TILE;
    const by = (y + r()) * TILE;
    line(ctx, curve(bx, by, bx + between(r, -1.5, 1.5), by - between(r, 2, 4), 0.5), pick(r, st.blades), 0.8, 0.5);
  }
  if (r() < 0.07) {
    const fx = (x + r()) * TILE;
    const fy = (y + r()) * TILE;
    for (let k = -2; k <= 2; k++) wash(ctx, leaf(fx, fy, 8, 2, k * 0.45 - Math.PI / 2 + Math.PI / 2, 0.1), pick(r, ["#5f8a44", "#6f9a54"]), { alpha: 0.85, edge: 0.3, soft: 0 });
  }
}

/** A clipped azalea: a smooth round cushion, pink with flowers in spring. */
function paintAzalea(ctx: Ctx, st: Style, x: number, y: number, r: () => number) {
  const cx = (x + 0.5) * TILE;
  const cy = (y + 0.55) * TILE;
  wash(ctx, ellipse(cx + 2, cy + 8, 24, 10), "#2f4228", { alpha: 0.3, edge: 0, soft: 3 });
  wash(ctx, blob(r, cx, cy, 25, 20, 0.06, 14), st.hedge[2]!, { alpha: 1, edge: 0.35, soft: 1.5, light: 0.3, grainAmt: 0.2, box: [cx - 30, cy - 26, 60, 50] });
  wash(ctx, blob(r, cx - 3, cy - 4, 20, 14, 0.08, 12), st.hedge[0]!, { alpha: 0.95, edge: 0.3, soft: 2, light: 0.45, grainAmt: 0.2, box: [cx - 26, cy - 22, 52, 40] });
  wash(ctx, ellipse(cx - 6, cy - 9, 10, 5), "#8fb070", { alpha: 0.5, edge: 0, soft: 3 });
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    wash(ctx, leaf(cx + Math.cos(a) * d * 22, cy + Math.sin(a) * d * 17, between(r, 2.4, 3.6), 1.4, r() * 6.28), pick(r, [st.hedge[1]!, "#6f9a5a", "#3f6436"]), { alpha: 0.7, edge: 0.1, soft: 0, grainAmt: 0 });
  }
  // Its flowers (the season's style decides: pink in spring, fewer after).
  const n = st.hedgeFlower === "#ec7aa4" ? 18 : 0;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const fx = cx + Math.cos(a) * d * 21;
    const fy = cy - 3 + Math.sin(a) * d * 15;
    for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 2.4, 1.6, (k / 5) * 6.28), pick(r, ["#ec7aa4", "#f29ab8", "#e05a8e"]), { alpha: 0.95, edge: 0.15, soft: 0 });
  }
}

/**
 * A bamboo fence: split canes side by side, bound to two rails with black twine. Along the
 * sides of the garden (running up and down) the canes lie the other way, so the rails run
 * the length of it.
 */
function paintBambooFence(ctx: Ctx, x: number, y: number, r: () => number, T: (x: number, y: number) => Terrain) {
  const bx = x * TILE;
  const by = y * TILE;
  const across = T(x - 1, y) === "W" || T(x + 1, y) === "W";
  const along = !across;
  wash(ctx, rect(bx, by, TILE, TILE, 0), "#5e7a48", { alpha: 1, edge: 0, soft: 0, grainAmt: 0.2 });
  const canes = ["#cdb47a", "#c2a86c", "#d8c08a", "#b89c62"];
  for (let i = 0; i < 9; i++) {
    const o = i * (TILE / 9);
    const p = along ? rect(bx + 2, by + o + 0.4, TILE - 4, TILE / 9 - 0.8, 2) : rect(bx + o + 0.4, by + 2, TILE / 9 - 0.8, TILE - 4, 2);
    wash(ctx, p, pick(r, canes), { alpha: 1, edge: 0.4, soft: 0, light: 0.35, grainAmt: 0.25 });
  }
  for (const k of [0.3, 0.72]) {
    const p = along ? rect(bx + TILE * k - 3, by - 1, 6, TILE + 2, 3) : rect(bx - 1, by + TILE * k - 3, TILE + 2, 6, 3);
    wash(ctx, p, "#a88a52", { alpha: 1, edge: 0.45, light: 0.4, soft: 0 });
    // A little black twine where each rail is tied (once a tile).
    const kx = along ? bx + TILE * k : bx + TILE * 0.5;
    const ky = along ? by + TILE * 0.5 : by + TILE * k;
    ctx.strokeStyle = "rgba(42,38,34,0.8)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(kx - 2.4, ky - 2.4);
    ctx.lineTo(kx + 2.4, ky + 2.4);
    ctx.moveTo(kx + 2.4, ky - 2.4);
    ctx.lineTo(kx - 2.4, ky + 2.4);
    ctx.stroke();
  }
  // A capping rail where the fence ends.
  if (across && T(x, y - 1) !== "W") wash(ctx, rect(bx - 1, by, TILE + 2, 5, 2), "#9a7c48", { alpha: 1, edge: 0.4, light: 0.3, soft: 0 });
}

/** A bamboo grove: tall green canes with their rings, and sprays of narrow leaves. */
function paintBamboo(ctx: Ctx, x: number, y: number, r: () => number) {
  const bx = x * TILE;
  const by = y * TILE;
  wash(ctx, rect(bx - 2, by - 2, TILE + 4, TILE + 4, 0), "#3f5a34", { alpha: 1, edge: 0, soft: 2, grainAmt: 0.2 });
  for (let i = 0; i < 5; i++) {
    const cx = bx + between(r, 2, TILE - 2);
    const w = between(r, 3.2, 5);
    const col = pick(r, ["#8fae5a", "#7f9e4c", "#a2bc6a", "#6f8e44"]);
    wash(ctx, rect(cx - w / 2, by - 6, w, TILE + 10, w / 2), col, { alpha: 1, edge: 0.4, soft: 0, light: 0.45, grainAmt: 0.15 });
    for (let k = 0; k < 3; k++) {
      const ny = by + ((k + r() * 0.5) / 3) * TILE;
      ctx.fillStyle = "rgba(60,80,40,0.6)";
      ctx.fillRect(cx - w / 2, ny, w, 1.3);
      ctx.fillStyle = "rgba(230,240,200,0.5)";
      ctx.fillRect(cx - w / 2, ny + 1.3, w, 0.8);
    }
  }
  for (let i = 0; i < 14; i++) wash(ctx, leaf(bx + r() * TILE, by + r() * TILE, between(r, 7, 11), 1.6, between(r, -2.8, -0.3)), pick(r, ["#5f8a44", "#7fa860", "#4f7a3e", "#8fb26a"]), { alpha: 0.9, edge: 0.2, soft: 0, grainAmt: 0 });
}

/** Heather: low springy mounds, purple in late summer, rust in autumn, brown in winter. */
function paintHeather(ctx: Ctx, x: number, y: number, r: () => number, look: SeasonLook | undefined) {
  const season = look?.season ?? "summer";
  const bloom = season === "summer" ? (look?.phase === "early" ? 0.45 : 1) : season === "autumn" ? (look?.phase === "early" ? 0.8 : 0.3) : 0.08;
  const body = season === "winter" ? ["#6f5a4a", "#5f4c40", "#7a6452"] : ["#5f6a44", "#4f5a3a", "#6a7048", "#58603e"];
  const flower = season === "autumn" ? ["#a46a7a", "#8f5a6a", "#b87a7a"] : ["#a86aa8", "#b87ab8", "#9a5a9e", "#c48ac4", "#d6a0d0"];
  const mat = season === "winter" ? "#7a6656" : season === "autumn" ? "#8a6a62" : bloom > 0.5 ? "#8e6a86" : "#6f6e52";
  for (let i = 0; i < 3; i++) {
    const mx = (x + r()) * TILE;
    const my = (y + r()) * TILE;
    wash(ctx, blob(r, mx, my, between(r, 16, 24), between(r, 12, 18), 0.25, 10), mat, { alpha: 0.38, edge: 0, soft: 6, grainAmt: 0.2 });
  }
  for (let i = 0; i < 34; i++) {
    const hx = (x + r()) * TILE;
    const hy = (y + r()) * TILE + 4;
    const h = between(r, 4, 8);
    line(ctx, curve(hx, hy, hx + between(r, -2, 2), hy - h, 0.6), pick(r, body), 0.9, 0.55);
    if (r() < bloom) speckle(ctx, r, hx - 2.5, hy - h - 3, 5, 6, 6, flower, [0.8, 1.6], 0.95);
  }
}

/** Bracken: fronds of fern, green in summer, copper in autumn and winter. */
function paintBracken(ctx: Ctx, x: number, y: number, r: () => number, look: SeasonLook | undefined) {
  const season = look?.season ?? "summer";
  const cols = season === "autumn" || season === "winter" ? ["#b06a38", "#c27a42", "#9a5a30", "#d08a4c"] : season === "spring" ? ["#8fb060", "#a2c070", "#7f9e50"] : ["#6f9448", "#5f8a40", "#7fa452", "#4f7a3a"];
  for (let i = 0; i < 5; i++) {
    const fx = (x + between(r, 0.1, 0.9)) * TILE;
    const fy = (y + between(r, 0.4, 1)) * TILE;
    const a = between(r, -2.3, -0.8);
    const len = between(r, 16, 24);
    const col = pick(r, cols);
    line(ctx, curve(fx, fy, fx + Math.cos(a) * len, fy + Math.sin(a) * len, 3), col, 1.2, 0.85);
    for (let k = 1; k < 7; k++) {
      const t = k / 7;
      const px = fx + Math.cos(a) * len * t;
      const py = fy + Math.sin(a) * len * t;
      for (const sgn of [-1, 1]) wash(ctx, leaf(px, py, (1 - t) * 7 + 2, 1.5, a + sgn * 1.2), col, { alpha: 0.9, edge: 0.15, soft: 0, grainAmt: 0 });
    }
  }
}

/** Gorse: dark spiny mounds, nearly always with a few yellow flowers somewhere. */
function paintGorse(ctx: Ctx, x: number, y: number, r: () => number) {
  const bx = x * TILE;
  const by = y * TILE;
  wash(ctx, ellipse(bx + TILE / 2 + 3, by + TILE * 0.8, 24, 9), "#2e3a24", { alpha: 0.25, edge: 0, soft: 4 });
  for (let i = 0; i < 5; i++) {
    const cx = bx + TILE / 2 + between(r, -10, 10);
    const cy = by + TILE / 2 + between(r, -9, 8);
    wash(ctx, blob(r, cx, cy, between(r, 13, 19), between(r, 11, 16), 0.2, 11), pick(r, ["#4f6a3a", "#425c32", "#5a7642", "#38502c"]), { alpha: 0.96, edge: 0.3, soft: 1.5, light: 0.35, grainAmt: 0.25, box: [cx - 24, cy - 22, 48, 44] });
  }
  for (let i = 0; i < 40; i++) {
    const sx = bx + 6 + r() * (TILE - 12);
    const sy = by + 6 + r() * (TILE - 12);
    line(ctx, curve(sx, sy, sx + between(r, -3, 3), sy - between(r, 2, 4), 0), pick(r, ["#6a8450", "#2f4226"]), 0.8, 0.6);
  }
  for (let i = 0; i < 16; i++) {
    const fx = bx + 5 + r() * (TILE - 10);
    const fy = by + 4 + r() * (TILE - 10);
    wash(ctx, ellipse(fx, fy, 2, 1.6), pick(r, ["#f2c94c", "#f6d860", "#e8b830"]), { alpha: 0.95, edge: 0.3, soft: 0, light: 0.4 });
  }
}

/** Moorland granite: big, rounded, weathered grey stone, crusted with lichen. */
function paintGranite(ctx: Ctx, x: number, y: number, r: () => number) {
  const bx = x * TILE;
  const by = y * TILE;
  for (let i = 0; i < 2; i++) {
    const cx = bx + between(r, 12, TILE - 12);
    const cy = by + between(r, 14, TILE - 10);
    const s = between(r, 18, 26);
    wash(ctx, blob(r, cx + 3, cy + 6, s, s * 0.6, 0.15, 10), "#4a4a40", { alpha: 0.3, edge: 0, soft: 3 });
    wash(ctx, blob(r, cx, cy, s, s * 0.78, 0.14, 11), pick(r, ["#a6a298", "#9a968c", "#b2aea2", "#8f8b82"]), { alpha: 1, edge: 0.5, soft: 0.6, light: 0.55, grainAmt: 0.35, box: [cx - s - 4, cy - s, s * 2 + 8, s * 2] });
    speckle(ctx, r, cx - s * 0.8, cy - s * 0.6, s * 1.6, s * 1.2, 20, ["#d8cfc4", "#6f6a62", "#c9b8a8", "#e6e0d6"], [0.5, 1.2], 0.6);
  }
  for (let i = 0; i < 5; i++) wash(ctx, blob(r, bx + r() * TILE, by + r() * TILE * 0.7, between(r, 3, 7), between(r, 2, 4), 0.3, 8), pick(r, ["#c9c07a", "#d6d0a0", "#b8b870", "#e8e4cc", "#9aa86a"]), { alpha: 0.75, edge: 0.15, soft: 0.8 });
}

// ---------------------------------------------------------------------------
// Moving light on water (drawn every frame, cheap)

export function paintWaterShimmer(ctx: Ctx, def: AreaDef, t: number, still: boolean, view: { x0: number; y0: number; x1: number; y1: number }) {
  const time = still ? 0 : t;
  for (const w of def.waters) {
    if (w.kind === "sea") {
      if (view.y1 >= w.y0 * TILE) paintSeaShimmer(ctx, def, w, time, view);
      continue;
    }
    const [x0, y0, x1, y1] = waterBox(w);
    if (x1 < view.x0 || x0 > view.x1 || y1 < view.y0 || y0 > view.y1) continue;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "#eef7f6";
    ctx.lineCap = "round";
    ctx.lineWidth = 1.1;
    if (w.kind === "pond") {
      const { cx, cy, rx, ry } = pondShape(w);
      ctx.clip(pondPath(w));
      for (let i = 0; i < 9; i++) {
        const r = rng(300 + i);
        const px = cx + between(r, -rx * 0.8, rx * 0.8) + Math.sin(time * 0.4 + i) * 6;
        const py = cy + between(r, -ry * 0.7, ry * 0.7) + Math.cos(time * 0.3 + i * 2) * 2;
        const len = between(r, 6, 16) * (0.7 + 0.3 * Math.sin(time * 0.9 + i * 1.7));
        ctx.beginPath();
        ctx.moveTo(px - len, py);
        ctx.quadraticCurveTo(px, py - 1.5, px + len, py);
        ctx.stroke();
      }
    } else {
      // Little glints carried along by the current.
      const pts = streamPts(w);
      const lens: number[] = [];
      let total = 0;
      for (let k = 1; k < pts.length; k++) {
        const d = Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
        lens.push(d);
        total += d;
      }
      // (On a canal, hardly any current at all: a few slow glints.)
      const gap = w.canal ? 40 : 26;
      const n = Math.floor(total / gap);
      for (let i = 0; i < n; i++) {
        const r = rng(500 + i);
        let s = (i / n) * total + ((time * (w.canal ? 3 : 22)) % gap) + r() * 10;
        s %= total;
        let k = 0;
        while (k < lens.length - 1 && s > lens[k]!) s -= lens[k++]!;
        const [ax, ay] = pts[k]!;
        const [bx, by] = pts[k + 1]!;
        const u = s / (lens[k] || 1);
        const dx = (bx - ax) / (lens[k] || 1);
        const dy = (by - ay) / (lens[k] || 1);
        const off = between(r, -0.3, 0.3) * w.width * TILE;
        const px = ax + (bx - ax) * u - dy * off;
        const py = ay + (by - ay) * u + dx * off;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(px - dx * 5, py - dy * 5);
        ctx.lineTo(px + dx * 5, py + dy * 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/** Is a point (in tiles) in a canal: within its width of its line, and not past its square ends. */
function inCanal(w: Extract<Water, { kind: "stream" }>, x: number, y: number): boolean {
  for (let k = 1; k < w.pts.length; k++) {
    const [ax, ay] = w.pts[k - 1]!;
    const [bx, by] = w.pts[k]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const u = ((x - ax) * dx + (y - ay) * dy) / len2;
    if (u < 0 || u > 1) continue;
    if (Math.abs((x - ax) * dy - (y - ay) * dx) / Math.sqrt(len2) <= w.width / 2) return true;
  }
  return false;
}

/** Is a world point on open water (ponds and streams)? */
export function onWater(def: AreaDef, wx: number, wy: number): boolean {
  for (const w of def.waters) {
    if (w.kind === "sea") {
      if (isSea(def, w, Math.floor(wx / TILE), Math.floor(wy / TILE))) return true;
    } else if (w.kind === "pond") {
      const { cx, cy, rx, ry } = pondShape(w);
      if (((wx - cx) / rx) ** 2 + ((wy - cy) / ry) ** 2 <= 1) return true;
    } else if (w.canal ? inCanal(w, wx / TILE, wy / TILE) : distToLine(w.pts, wx / TILE, wy / TILE) <= w.width / 2) return true;
  }
  return false;
}

export { shade, mix };

/** A bed she dug: dark turned soil, joined to the dug ground beside it, with a crumbly edge. */
function paintDug(ctx: Ctx, st: Style, x: number, y: number, T: (x: number, y: number) => Terrain) {
  const r = rng(hash(x, y, 41));
  const dug = (dx: number, dy: number) => T(x + dx, y + dy) === "u";
  const l = dug(-1, 0) ? -1 : 3;
  const rr = dug(1, 0) ? -1 : 3;
  const tp = dug(0, -1) ? -1 : 3;
  const bt = dug(0, 1) ? -1 : 3;
  const rad = (a: number, b: number) => (a > 0 && b > 0 ? 12 : 0);
  const p = new Path2D();
  p.roundRect(x * TILE + l, y * TILE + tp, TILE - l - rr, TILE - tp - bt, [rad(l, tp), rad(rr, tp), rad(rr, bt), rad(l, bt)]);
  wash(ctx, p, st.vegSoil, { alpha: 1, edge: 0, soft: 0, grainAmt: 0.08, box: [x * TILE - 6, y * TILE - 6, TILE + 12, TILE + 12] });
  speckle(ctx, r, x * TILE, y * TILE, TILE, TILE, 30, [P.soilDeep, P.soilLight, "#a58466", "#6a4c38"], [0.6, 1.8], 0.6);
  // Furrows across the bed, and a few clods.
  for (let k = 0; k < 3; k++) line(ctx, curve(x * TILE + (l > 0 ? 6 : 0), y * TILE + 9 + k * 13, (x + 1) * TILE - (rr > 0 ? 6 : 0), y * TILE + 9 + k * 13 + between(r, -1, 1), between(r, -1.5, 1.5)), P.soilDeep, 1.6, 0.4);
  for (let k = 0; k < 3; k++) wash(ctx, ellipse(x * TILE + between(r, 6, TILE - 6), y * TILE + between(r, 6, TILE - 6), 2.6, 1.8), P.soilLight, { alpha: 0.7, edge: 0.3, soft: 0, light: 0.4 });
  // A crumbly lip where the bed meets the grass.
  const lip = (x0: number, y0: number, x1: number, y1: number) => {
    for (let k = 0; k < 6; k++) {
      const f = (k + 0.5) / 6;
      wash(ctx, ellipse(x0 + (x1 - x0) * f + between(r, -1.5, 1.5), y0 + (y1 - y0) * f + between(r, -1.5, 1.5), 3.2, 2.2), pick(r, ["#6a4c38", "#7c5c45", "#8a6a50"]), { alpha: 0.85, edge: 0.3, soft: 0, light: 0.2 });
    }
  };
  if (tp > 0) lip(x * TILE + 4, y * TILE + 3, (x + 1) * TILE - 4, y * TILE + 3);
  if (bt > 0) lip(x * TILE + 4, (y + 1) * TILE - 3, (x + 1) * TILE - 4, (y + 1) * TILE - 3);
  if (l > 0) lip(x * TILE + 3, y * TILE + 4, x * TILE + 3, (y + 1) * TILE - 4);
  if (rr > 0) lip((x + 1) * TILE - 3, y * TILE + 4, (x + 1) * TILE - 3, (y + 1) * TILE - 4);
}

// ---------------------------------------------------------------------------
// Patches and drifts: the little things that make one stretch of ground unlike the next.

/** Soft value noise over the tiles (0..1, changing gently every `scale` tiles), so things gather in patches. */
export function patchNoise(x: number, y: number, salt: number, scale: number): number {
  const fx = x / scale;
  const fy = y / scale;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const v = (i: number, j: number) => (hash(i, j, salt) % 1000) / 1000;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const sx = ease(fx - x0);
  const sy = ease(fy - y0);
  const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
  const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
  return a + (b - a) * sy;
}

function paintPatches(ctx: Ctx, theme: Theme, x: number, y: number, t: Terrain, r: () => number, salt: number, sl: SeasonLook | undefined) {
  if (theme === "glass" || theme === "inside" || theme === "japanese") return;
  const n = (k: number, scale: number) => patchNoise(x, y, salt * 7 + k * 101, scale);
  const bloom = !sl ? 1 : sl.season === "winter" ? 0 : sl.season === "autumn" ? 0.4 : 1;
  const snowy = Boolean(sl && sl.snow > 0);
  // (Under deep snow, the clover's buried with the rest of the lawn.)
  const buried = Boolean(sl && sl.snow >= 0.85);
  const lawn = t === ".";
  const spot = () => [(x + 0.08 + r() * 0.84) * TILE, (y + 0.1 + r() * 0.84) * TILE] as const;
  // Clover, in low patches (with white clover heads in summer).
  if (lawn && !buried && theme !== "moon" && theme !== "moor" && n(1, 3.4) > 0.63) {
    const count = 3 + Math.floor(r() * 5);
    for (let i = 0; i < count; i++) {
      const [cx, cy] = spot();
      trefoil(ctx, cx, cy, between(r, 1.5, 2.2), pick(r, ["#6f9a55", "#7fa862", "#5f8a4a", "#86ad66"]));
    }
    if (bloom > 0.5 && r() < 0.55) {
      const [cx, cy] = spot();
      cloverHead(ctx, cx, cy);
    }
  }
  // Daisies in the grass, in drifts.
  if (lawn && bloom > 0 && theme !== "moor" && theme !== "moon" && theme !== "woodland" && n(2, 4.2) > 0.6) {
    const count = Math.round((2 + r() * 4) * bloom);
    for (let i = 0; i < count; i++) {
      const [cx, cy] = spot();
      daisy(ctx, cx, cy, between(r, 1.5, 2.1));
    }
  }
  // Buttercups, in the meadows and the open grass.
  if (bloom > 0 && (theme === "meadow" || theme === "mill" || theme === "sanctuary" || theme === "harbour" || theme === "garden" || theme === "italian") && n(3, 5.1) > 0.67) {
    const count = Math.round((2 + r() * 3) * bloom);
    for (let i = 0; i < count; i++) {
      const [cx, cy] = spot();
      buttercup(ctx, cx, cy);
    }
  }
  // In the woods: ferns gathered in the hollows, and bluebells in spring.
  if ((theme === "woodland" || theme === "sanctuary") && !snowy) {
    if (n(4, 3.6) > 0.66) fern(ctx, (x + 0.25 + r() * 0.5) * TILE, (y + 0.55 + r() * 0.35) * TILE, between(r, 9, 14), r, sl);
    if (sl?.season === "spring" && n(5, 4.4) > 0.58)
      for (let i = 0, k = 4 + Math.floor(r() * 4); i < k; i++) {
        const [cx, cy] = spot();
        bluebell(ctx, cx, cy, r);
      }
  }
  // On the moor: cotton grass nodding in the wet hollows.
  if (theme === "moor" && lawn && !snowy && n(6, 3.2) > 0.64)
    for (let i = 0, k = 3 + Math.floor(r() * 3); i < k; i++) {
      const [cx, cy] = spot();
      cottonGrass(ctx, cx, cy, r);
    }
  // Now and then: a few pebbles, or (in the fields) a molehill.
  const odd = r();
  if (odd < 0.03) pebbles(ctx, (x + 0.2 + r() * 0.6) * TILE, (y + 0.3 + r() * 0.5) * TILE, r);
  else if (odd < 0.04 && !snowy && (theme === "meadow" || theme === "mill" || theme === "moor")) molehill(ctx, (x + 0.5) * TILE, (y + 0.62) * TILE, r);
}

function trefoil(ctx: Ctx, x: number, y: number, s: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + (k / 3) * Math.PI * 2;
    const lx = x + Math.cos(a) * s * 0.85;
    const ly = y + Math.sin(a) * s * 0.65;
    ctx.moveTo(lx + s * 0.62, ly);
    ctx.ellipse(lx, ly, s * 0.62, s * 0.5, 0, 0, Math.PI * 2);
  }
  ctx.fill();
}

function cloverHead(ctx: Ctx, x: number, y: number) {
  line(ctx, curve(x, y + 5, x, y, 0.5), P.leafDeep, 0.8, 0.6);
  ctx.fillStyle = "#f3ede4";
  ctx.beginPath();
  ctx.arc(x, y, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(214,170,182,0.8)";
  for (const [dx, dy] of [
    [-0.8, 0.6],
    [0.7, 0.8],
    [0, -0.6],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function daisy(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = "rgba(251,248,241,0.95)";
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const px = x + Math.cos(a) * s * 0.8;
    const py = y + Math.sin(a) * s * 0.55;
    ctx.moveTo(px + s * 0.5, py);
    ctx.ellipse(px, py, s * 0.5, s * 0.26, a, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = P.gold;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

function buttercup(ctx: Ctx, x: number, y: number) {
  line(ctx, curve(x, y + 5.5, x + 0.4, y, 0.8), P.leafDeep, 0.8, 0.6);
  ctx.fillStyle = "#efc546";
  ctx.beginPath();
  ctx.ellipse(x, y, 2, 1.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,170,0.9)";
  ctx.beginPath();
  ctx.ellipse(x - 0.5, y - 0.5, 0.9, 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A fern: a few fronds arching out from one spot, with little leaflets along them (turning gold in autumn). */
function fern(ctx: Ctx, x: number, y: number, len: number, r: () => number, sl: SeasonLook | undefined) {
  const col = sl && sl.turn > 0.5 ? mix("#5f8a48", "#b08a4e", Math.min(1, sl.turn)) : "#5f8a48";
  const fronds = 4 + Math.floor(r() * 2);
  ctx.fillStyle = col;
  for (let f = 0; f < fronds; f++) {
    const a = -Math.PI / 2 + (f - (fronds - 1) / 2) * 0.52 + between(r, -0.1, 0.1);
    const l = len * between(r, 0.8, 1.05);
    const ex = x + Math.cos(a) * l;
    const ey = y + Math.sin(a) * l * 0.72;
    line(ctx, curve(x, y, ex, ey, (f - (fronds - 1) / 2) * 1.8), shade(col, -0.22), 0.8, 0.85);
    const dx = ex - x;
    const dy = ey - y;
    const nx = -dy / l;
    const ny = dx / l;
    ctx.beginPath();
    for (let i = 1; i < 7; i++) {
      const k = i / 7;
      const px = x + dx * k;
      const py = y + dy * k;
      const w = (1 - k) * 2.6 + 0.7;
      for (const s of [-1, 1]) {
        ctx.moveTo(px + nx * s * w + 1, py + ny * s * w);
        ctx.ellipse(px + nx * s * w * 0.9, py + ny * s * w * 0.9, w * 0.62, w * 0.34, Math.atan2(ny * s, nx * s), 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
}

function bluebell(ctx: Ctx, x: number, y: number, r: () => number) {
  const lean = between(r, 1.6, 2.8);
  line(ctx, curve(x, y + 6, x + lean, y - 1.5, -1.2), P.leafDeep, 0.8, 0.7);
  ctx.fillStyle = pick(r, ["#7d8fd8", "#8a86d6", "#7397d6"]);
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const bx = x + lean * (0.55 + k * 0.22) + 0.6;
    const by = y - 0.6 + k * 1.9;
    ctx.moveTo(bx + 1.05, by);
    ctx.ellipse(bx, by, 1.05, 1.4, 0.3, 0, Math.PI * 2);
  }
  ctx.fill();
}

function cottonGrass(ctx: Ctx, x: number, y: number, r: () => number) {
  const h = between(r, 6, 10);
  const tx = x + between(r, -1.6, 1.6);
  line(ctx, curve(x, y, tx, y - h, 0.6), "#8a9a62", 0.8, 0.8);
  ctx.fillStyle = "rgba(251,249,242,0.96)";
  ctx.beginPath();
  ctx.ellipse(tx + 0.4, y - h - 1.2, 1.7, 2.1, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function pebbles(ctx: Ctx, x: number, y: number, r: () => number) {
  for (let i = 0, k = 2 + Math.floor(r() * 3); i < k; i++) {
    const px = x + between(r, -5, 5);
    const py = y + between(r, -3, 3);
    const s = between(r, 1.5, 2.9);
    ctx.fillStyle = pick(r, ["#cfc6b6", "#b9ae9c", "#ddd5c6", "#a89c88"]);
    ctx.beginPath();
    ctx.ellipse(px, py, s * 1.3, s, between(r, -0.4, 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(px - s * 0.4, py - s * 0.35, s * 0.5, s * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function molehill(ctx: Ctx, x: number, y: number, r: () => number) {
  const g = ctx.createRadialGradient(x - 1.5, y - 2, 0.5, x, y, 8);
  g.addColorStop(0, "#9a7656");
  g.addColorStop(0.75, "#7a5a42");
  g.addColorStop(1, "rgba(122,90,66,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = pick(r, ["#5f4532", "#8f6c50", "#6f5240"]);
    ctx.beginPath();
    ctx.arc(x + between(r, -6, 6), y + between(r, -2.5, 3), between(r, 0.6, 1.2), 0, Math.PI * 2);
    ctx.fill();
  }
}
