/*
 * The south's stone and the south's things, in the same watercolor hand as Winterfell: castles in
 * Riverrun's red sandstone, Casterly Rock's honey-gold, Highgarden's white limestone, Dragonstone's
 * black fused rock, Sunspear's ochre plaster and Pyke's wet slate; and the Iron Throne, longships and
 * cogs, a cave in a hillside, a roost of caged ravens, corn stacked to the roof, a burned cottage and
 * a mill, the Crossroads Inn, a grey-tilted wagon, a tourney pavilion, and a dragon asleep on a rock.
 */
import { between, pick, rng, shade } from "../../bloom/engine/core";
import { blob, closedCurve, curve, ellipse, glow, line, poly, rect, shadow, speckle, wash, type Ctx } from "../../bloom/engine/paint";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { archGate, curtainWall, granite, GRANITE_STONE, gatehouse, greatHall, greatKeep, oakDoors, roundTower, stoneWindow, wallTop, type Palette } from "./castle";
import { drawShield, drawSigil, type Colors } from "./garb";

// ---------------------------------------------------------------------------------------------
// The stones of the realm

export type Stone = "granite" | "red" | "gold" | "pale" | "black" | "sand" | "slate";

const TULLY: Colors = { field: "#3d5f8f", charge: "#cfd8e0", sigil: "fish" };
const LANNISTER: Colors = { field: "#a3262d", charge: "#e6c25e", sigil: "lion" };
const TYRELL: Colors = { field: "#3f7f45", charge: "#e8d27a", sigil: "rose" };
const TARGARYEN: Colors = { field: "#1d1a1c", charge: "#b3261e", sigil: "dragon" };
const MARTELL: Colors = { field: "#d46f22", charge: "#f2d27a", sigil: "sun" };
const GREYJOY: Colors = { field: "#24262a", charge: "#d6b45a", sigil: "kraken" };

/** Each stone's palette (see castle.ts's Palette): its colors, roofs, and how the weather has marked it. */
export const STONES: Readonly<Record<Stone, Palette>> = {
  granite: GRANITE_STONE,
  red: {
    ...GRANITE_STONE,
    key: "red",
    stones: ["#c4887a", "#cf9686", "#b97e70", "#c98f80", "#d6a292", "#bf8576"],
    mortar: "#a06c60",
    dark: "#2a1d1c",
    course: "#ddb0a2",
    frame: "#e2bcae",
    sill: "#d6aa9c",
    corbel: "#d6aa9c",
    arch: "#c99080",
    step: "#bd8c7e",
    walk: "#a77464",
    cap: "#9a6a5c",
    plaster: "#e6d0bf",
    door: "#5e3f2c",
    roof: "#6b3a36",
    roofDeep: "#4f2a28",
    pennant: "#3d5f8f",
    dim: "60,28,26",
    ice: false,
    banner: TULLY,
  },
  gold: {
    ...GRANITE_STONE,
    key: "gold",
    stones: ["#d6b175", "#dfbd83", "#cca86c", "#d9b67b", "#e6c78f", "#d1ad71"],
    mortar: "#b08d58",
    dark: "#2c2216",
    course: "#ead0a0",
    frame: "#eed8ac",
    sill: "#e2c693",
    corbel: "#e2c693",
    arch: "#d5b47b",
    step: "#c9ab76",
    walk: "#b39563",
    cap: "#a48555",
    plaster: "#efdfbf",
    timber: "#5a3d27",
    roof: "#ad4a30",
    roofDeep: "#82331f",
    roofKind: "tile",
    pennant: "#a3262d",
    moss: ["#8a8a5c", "#9a9566", "#7d7a50", "#a39c78"],
    dim: "70,46,18",
    ice: false,
    turret: "cone",
    banner: LANNISTER,
  },
  pale: {
    ...GRANITE_STONE,
    key: "pale",
    stones: ["#e2ded2", "#e9e6dc", "#d9d5c8", "#e5e1d6", "#efece3", "#dcd8cc"],
    mortar: "#c2bdb0",
    dark: "#2b2e30",
    course: "#f2efe7",
    frame: "#f4f1e9",
    sill: "#eae6dc",
    corbel: "#eae6dc",
    arch: "#e0dbcf",
    step: "#d5d0c4",
    walk: "#c4bfb3",
    cap: "#bbb6a9",
    plaster: "#f3eee3",
    timber: "#5a4a3a",
    door: "#55704c",
    roof: "#6b9b8d",
    roofDeep: "#4f7a6e",
    roofKind: "copper",
    pennant: "#3f7f45",
    moss: ["#7f9a64", "#8fae70", "#6c8a56", "#9db884"],
    dim: "46,58,58",
    ice: false,
    turret: "cone",
    climb: "rose",
    banner: TYRELL,
  },
  black: {
    ...GRANITE_STONE,
    key: "black",
    stones: ["#2e2d33", "#34333a", "#28272d", "#3a3940", "#302f36", "#2b2a30"],
    mortar: "#2b2a30",
    dark: "#0f0e12",
    course: "#45444c",
    frame: "#4b4a52",
    sill: "#43424a",
    corbel: "#43424a",
    arch: "#3e3d45",
    step: "#4a4950",
    walk: "#3a3940",
    cap: "#34333a",
    plaster: "#55535b",
    timber: "#2a2220",
    door: "#3b2a24",
    roof: "#27262c",
    roofDeep: "#17161b",
    pennant: "#b3261e",
    moss: ["#4a5048", "#3f463f", "#565c52", "#5a3a34"],
    dim: "4,4,10",
    ice: false,
    finish: "fused",
    merlon: "fin",
    banner: TARGARYEN,
  },
  sand: {
    ...GRANITE_STONE,
    key: "sand",
    stones: ["#d8a56a", "#dfb078", "#ce9b60", "#e4b982", "#d3a266", "#dbab72"],
    mortar: "#bb8a55",
    dark: "#2c1e14",
    course: "#efd2a2",
    frame: "#f0d6a8",
    sill: "#e7c895",
    corbel: "#e7c895",
    arch: "#dcb47e",
    step: "#d2aa76",
    walk: "#c29a66",
    cap: "#b48c5c",
    plaster: "#e6c48f",
    timber: "#5a3d27",
    door: "#3f6f78",
    roof: "#c0693c",
    roofDeep: "#94492a",
    roofKind: "tile",
    dome: "#d9a84e",
    pennant: "#d46f22",
    moss: ["#a08a5a", "#b39a68", "#8f7a4c", "#c2a878"],
    dim: "92,52,22",
    ice: false,
    finish: "plaster",
    merlon: "round",
    turret: "dome",
    banner: MARTELL,
    snow: 0,
  },
  slate: {
    ...GRANITE_STONE,
    key: "slate",
    stones: ["#5b655f", "#626c66", "#545e58", "#68716b", "#5d6761", "#57615b"],
    mortar: "#464e4a",
    dark: "#151a19",
    course: "#737c76",
    frame: "#7b847e",
    sill: "#707973",
    corbel: "#707973",
    arch: "#69726c",
    step: "#6d756f",
    walk: "#545c57",
    cap: "#4c5450",
    plaster: "#9aa39c",
    timber: "#3a2e26",
    door: "#4a3a2e",
    roof: "#3d4643",
    roofDeep: "#2b3230",
    pennant: "#d6b45a",
    moss: ["#4f5e3c", "#5d6b45", "#435232", "#6b7350"],
    dim: "14,22,22",
    ice: false,
    stains: "salt",
    banner: GREYJOY,
  },
};

/** A great keep (as Winterfell's: footprint 10 x 8 tiles above its foot, the door at the foot's middle), in any stone, under `colors` (else the stone's own house). */
export const keepFront = (stone: Stone, seed = 0, colors?: Colors): SpriteDef => greatKeep(STONES[stone], colors ?? STONES[stone].banner, seed);
/** A great hall (as Winterfell's: footprint 10 x 9, the doors at the foot's middle). Sunspear's has no chimney. */
export const hallFront = (stone: Stone, seed = 0, colors?: Colors): SpriteDef => greatHall(STONES[stone], colors ?? STONES[stone].banner, seed);
/** A run of curtain wall, `tiles` long (as curtainWall). */
export const stoneWall = (stone: Stone, tiles: number, seed = 1, tall = 210): SpriteDef => curtainWall(tiles, seed, tall, STONES[stone]);
/** A side wall's top, seen end-on, `tiles` long (as wallTop). */
export const stoneSide = (stone: Stone, tiles: number, seed = 1): SpriteDef => wallTop(tiles, seed, STONES[stone]);
/** A round tower (as roundTower), or domed. */
export const stoneTower = (stone: Stone, kind: "cone" | "crenel" | "broken" | "dome", seed = 1, tall = 360, door = false): SpriteDef => roundTower(kind, seed, tall, door, STONES[stone]);
/** A gatehouse (as GATEHOUSE), under `colors` (else the stone's own house). */
export const stoneGate = (stone: Stone, colors?: Colors): SpriteDef => gatehouse(STONES[stone], colors ?? STONES[stone].banner);
/** An arched gate in a wall (as archGate): a garden through it, south of the Neck. */
export const stoneArch = (stone: Stone, seed = 1, w = 150): SpriteDef => archGate(seed, w, STONES[stone]);

// ---------------------------------------------------------------------------------------------
// Helpers

const spr = (key: string, w: number, h: number, ax: number, ay: number, draw: (ctx: Ctx) => void, extra: Partial<SpriteDef> = {}): SpriteDef => ({ key, w, h, ax, ay, draw, ...extra });
const colorKey = (c: Colors) => `${c.field}${c.charge}${c.sigil}`.replace(/#/g, "");

const OAK = "#6a4a33";
const OAK_DEEP = "#4b3424";
const PINE = "#8a6a4a";
const IRON = "#3c3c3e";
const GLASS_LIT = "#f6cf7e";
const CANVAS = "#ece3cc";

function plank(ctx: Ctx, x: number, y: number, w: number, h: number, col = OAK) {
  wash(ctx, rect(x, y, w, h, 2), col, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [x, y, w, h] });
}

/** A spoked wheel, `R` across, at (cx, cy). */
function wheel(ctx: Ctx, cx: number, cy: number, R: number, col = OAK_DEEP, spokes = 8) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = R * 0.2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = shade(col, 0.25);
  ctx.lineWidth = R * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.05, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = R * 0.09;
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95);
    ctx.stroke();
  }
  ctx.restore();
  wash(ctx, ellipse(cx, cy, R * 0.2, R * 0.2), shade(col, -0.1), { alpha: 1, edge: 0.4, light: 0.4 });
}

/** A thick line that tapers, along points (a tail, a neck): from width w0 to w1. */
function taper(pts: readonly (readonly [number, number])[], w0: number, w1: number): Path2D {
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i]!;
    const [ax, ay] = pts[Math.max(0, i - 1)]!;
    const [bx, by] = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2;
    left.push([x - (dy / len) * w, y + (dx / len) * w]);
    right.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  return closedCurve([...left, ...right.reverse()]);
}

// ---------------------------------------------------------------------------------------------
// The Iron Throne

/** One blade of the throne: from its hilt at (x, y), `len` long, pointing at angle `a`. */
function blade(ctx: Ctx, r: () => number, x: number, y: number, a: number, len: number, w: number, hilt: boolean) {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const px = -uy;
  const py = ux;
  const tip: [number, number] = [x + ux * len, y + uy * len];
  const b = poly([
    [x + px * w, y + py * w],
    [x + ux * len * 0.82 + px * w * 0.8, y + uy * len * 0.82 + py * w * 0.8],
    tip,
    [x + ux * len * 0.82 - px * w * 0.8, y + uy * len * 0.82 - py * w * 0.8],
    [x - px * w, y - py * w],
  ]);
  const col = pick(r, ["#6d7078", "#787b83", "#62656d", "#82858d", "#5b5e66"]);
  wash(ctx, b, col, { alpha: 1, edge: 0.5, light: 0.3, grainAmt: 0.25, soft: 0 });
  // The edge catching the light, and the fuller down the middle.
  line(ctx, curve(x + px * w * 0.9, y + py * w * 0.9, tip[0], tip[1], 0), "#c4c7cf", 0.8, between(r, 0.45, 0.85));
  line(ctx, curve(x, y, x + ux * len * 0.7, y + uy * len * 0.7, 0), shade(col, -0.3), 0.7, 0.55);
  if (hilt) {
    line(ctx, curve(x + px * w * 2.6, y + py * w * 2.6, x - px * w * 2.6, y - py * w * 2.6, 0), "#4a4b50", 2.2, 1);
    line(ctx, curve(x, y, x - ux * 9, y - uy * 9, 0), "#3a2c26", 2.4, 1);
    wash(ctx, ellipse(x - ux * 10, y - uy * 10, 1.9, 1.9), "#8a8d95", { alpha: 1, edge: 0.4, light: 0.5, soft: 0 });
  }
}

/** The Iron Throne: a heap of a thousand blades, beaten and fused together, high on its steps. Footprint 3 x 2. */
export const IRON_THRONE: SpriteDef = spr("tb-iron-throne", 190, 260, 95, 250, (ctx) => {
  const r = rng(12001);
  const foot = 250;
  shadow(ctx, 95, foot + 2, 92, 11, 0.35);
  // The steps, black stone, worn in the middle.
  for (const [x, y, w, col] of [
    [4, 232, 182, "#55565c"],
    [16, 216, 158, "#5e5f65"],
    [28, 200, 134, "#67686e"],
  ] as const) {
    wash(ctx, rect(x, y, w, 18, 2), col, { alpha: 1, edge: 0.45, light: 0.25, grainAmt: 0.3, box: [x, y, w, 18] });
    line(ctx, curve(x + 3, y + 1.5, x + w - 3, y + 1.5, 0), shade(col, 0.3), 1.2, 0.8);
    wash(ctx, ellipse(x + w / 2, y + 4, w * 0.22, 2.2), shade(col, 0.12), { alpha: 0.5, edge: 0, soft: 2 });
  }
  // The back: a dark fan of blades rising behind the seat.
  const back = poly([
    [40, 200],
    [26, 120],
    [12, 70],
    [34, 86],
    [36, 36],
    [56, 64],
    [62, 12],
    [80, 50],
    [95, 2],
    [110, 50],
    [128, 12],
    [134, 64],
    [154, 36],
    [156, 86],
    [178, 70],
    [164, 120],
    [150, 200],
  ]);
  wash(ctx, back, "#2f3035", { alpha: 1, edge: 0.4, light: 0.15 });
  // Blades of the back, fanning out from behind the seat, the tall ones first.
  const fan: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const a = -Math.PI * (0.12 + 0.76 * t) + between(r, -0.05, 0.05);
    const mid = 1 - Math.abs(t - 0.5) * 1.6;
    fan.push([a, 70 + mid * 80 + between(r, -14, 14)]);
  }
  fan.sort((p, q) => q[1] - p[1]);
  for (const [a, len] of fan) blade(ctx, r, 95 + Math.cos(a) * 16, 150 + Math.sin(a) * 10, a, len, between(r, 2.6, 3.8), r() < 0.45);
  // The hollow of the seat's back, where the king sits against the blades.
  wash(ctx, closedCurve([[62, 130], [60, 84], [76, 64], [95, 58], [114, 64], [130, 84], [128, 130]]), "#1f2024", { alpha: 1, edge: 0.3, soft: 2 });
  for (let k = 0; k < 5; k++) line(ctx, curve(71 + k * 12, 126, 71 + k * 12 + (k - 2) * 2, 74 + Math.abs(k - 2) * 5, 0), "#4a4c53", 1.6, 0.7);
  // The skirt below the seat: blades hung points-down to the steps, hilts up under the seat.
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const x = 48 + t * 94 + between(r, -3, 3);
    const a = Math.PI / 2 + (t - 0.5) * 0.7 + between(r, -0.12, 0.12);
    blade(ctx, r, x, 140 + between(r, -2, 4), a, between(r, 44, 62) - Math.abs(t - 0.5) * 20, between(r, 2.2, 3), r() < 0.5);
  }
  // Points sticking out of the sides of it.
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) blade(ctx, r, 95 + s * 40, 150 + k * 12, s < 0 ? Math.PI + between(r, -0.35, 0.35) : between(r, -0.35, 0.35), between(r, 16, 28), 2.2, false);
  // The seat: a slab of iron, worn bright along its front.
  wash(ctx, rect(54, 126, 82, 14, 3), "#34353b", { alpha: 1, edge: 0.4, light: 0.3 });
  line(ctx, curve(57, 127.5, 133, 127.5, 0), "#a3a6ae", 1.3, 0.9);
  // The arms: blades bundled and laid forward, their hilts toward us.
  for (const s of [-1, 1]) {
    const ax = 95 + s * 45;
    wash(ctx, rect(ax - 12, 104, 24, 30, 3), "#2c2d32", { alpha: 1, edge: 0.4, light: 0.25 });
    for (let k = 0; k < 3; k++) {
      const hy = 110 + k * 9;
      const hx = ax + (k - 1) * 3 * s;
      line(ctx, curve(hx - 8, hy, hx + 8, hy, 0), "#6d7078", 2.2, 1);
      line(ctx, curve(hx - 8, hy - 0.8, hx + 8, hy - 0.8, 0), "#c4c7cf", 0.7, 0.7);
      wash(ctx, ellipse(hx, hy + 2.5, 2.3, 2.3), "#8a8d95", { alpha: 1, edge: 0.4, light: 0.5, soft: 0 });
    }
  }
  // Old blood in the joins, and the cold glint of it.
  speckle(ctx, r, 30, 20, 130, 180, 34, ["#5a2420", "#4a1e1c"], [0.5, 1.2], 0.55);
  speckle(ctx, r, 20, 10, 150, 190, 26, ["#f4f6fa", "#dfe4ec"], [0.4, 1], 0.7);
});

// ---------------------------------------------------------------------------------------------
// Ships

/** Water about a hull at its waterline: shade under it, and ripples. */
function waterline(ctx: Ctx, r: () => number, cx: number, y: number, half: number) {
  wash(ctx, ellipse(cx, y + 3, half + 10, 9), "#233f4a", { alpha: 0.42, edge: 0, soft: 6, grainAmt: 0 });
  for (let i = 0; i < 9; i++) {
    const x = cx + between(r, -half - 16, half + 6);
    const yy = y + between(r, 2, 14);
    line(ctx, curve(x, yy, x + between(r, 12, 26), yy, between(r, -1.5, 1.5)), "#e9f4f4", 1, between(r, 0.35, 0.7));
  }
}

/** An Ironborn longship, moored: clinker-built, shields along her side, the sail striped in her house's colors. */
export function longship(c: Colors, seed = 1): SpriteDef {
  return spr(`tb-longship-${seed}-${colorKey(c)}`, 300, 240, 150, 206, (ctx) => {
    const r = rng(12100 + seed);
    const wl = 206;
    waterline(ctx, r, 150, wl, 132);
    // The oars on our side, down into the water.
    for (let x = 64; x <= 236; x += 24) {
      line(ctx, curve(x, 182, x - 24, wl + 10, 0), "#5a3d27", 2.6, 1);
      wash(ctx, ellipse(x - 26, wl + 11, 6, 2.4), "#e9f4f4", { alpha: 0.4, edge: 0, soft: 2 });
    }
    // The hull: long and low, her ends curling high.
    const hull = new Path2D();
    hull.moveTo(26, 146);
    hull.quadraticCurveTo(34, 178, 64, 194);
    hull.quadraticCurveTo(150, 212, 236, 194);
    hull.quadraticCurveTo(268, 176, 276, 140);
    hull.quadraticCurveTo(262, 160, 236, 172);
    hull.quadraticCurveTo(150, 186, 64, 172);
    hull.quadraticCurveTo(40, 162, 26, 146);
    hull.closePath();
    wash(ctx, hull, "#5e4532", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [20, 140, 260, 70] });
    ctx.save();
    ctx.clip(hull);
    for (let k = 1; k <= 4; k++) {
      const o = k * 6.5;
      line(ctx, (() => {
        const s = new Path2D();
        s.moveTo(26, 146 + o * 0.6);
        s.quadraticCurveTo(40, 162 + o, 64, 172 + o);
        s.quadraticCurveTo(150, 186 + o, 236, 172 + o);
        s.quadraticCurveTo(262, 160 + o, 276, 140 + o * 0.6);
        return s;
      })(), "#3e2b1f", 1.2, 0.7);
    }
    const g = ctx.createLinearGradient(0, 160, 0, 212);
    g.addColorStop(0, "rgba(255,240,210,0.08)");
    g.addColorStop(1, "rgba(20,30,34,0.4)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 140, 300, 80);
    ctx.restore();
    // Stem and stern posts, curling over.
    for (const [x0, y0, x1, y1, cx1, cy1] of [
      [276, 140, 284, 104, 292, 126],
      [26, 146, 16, 110, 8, 132],
    ] as const) {
      line(ctx, (() => {
        const s = new Path2D();
        s.moveTo(x0, y0);
        s.quadraticCurveTo(cx1, cy1, x1, y1);
        return s;
      })(), "#4e3828", 6, 1);
      const dir = x1 > 150 ? -1 : 1;
      ctx.save();
      ctx.strokeStyle = "#4e3828";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x1 + dir * 6, y1 + 2, 6, Math.PI, Math.PI * (dir > 0 ? 0 : 2), dir > 0);
      ctx.stroke();
      ctx.restore();
    }
    // The gunwale, and the shields hung along it.
    line(ctx, curve(64, 172, 236, 172, 9), "#3a2a20", 3, 1);
    for (let x = 58, i = 0; x <= 242; x += 20, i++) drawShield(ctx, x, 174 + Math.sin((x - 58) / 184 * Math.PI) * 6, i % 2 ? c : { field: c.charge, charge: c.field, sigil: c.sigil }, true, 8.5);
    // The mast, the yard, the sail.
    line(ctx, curve(150, 180, 150, 18, 0), "#6a4a33", 4.5, 1);
    line(ctx, curve(148.5, 180, 148.5, 18, 0), "#8a6a4a", 1.2, 0.8);
    const sail = new Path2D();
    sail.moveTo(78, 40);
    sail.lineTo(222, 40);
    sail.quadraticCurveTo(230, 96, 220, 150);
    sail.quadraticCurveTo(150, 160, 80, 150);
    sail.quadraticCurveTo(70, 96, 78, 40);
    sail.closePath();
    wash(ctx, sail, c.field, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(sail);
    for (let k = 0; k < 7; k++) if (k % 2) wash(ctx, rect(70 + k * 23, 30, 23, 140, 0), c.charge, { alpha: 0.95, edge: 0.2, soft: 0, grainAmt: 0.3 });
    const sg = ctx.createRadialGradient(150, 90, 10, 150, 96, 90);
    sg.addColorStop(0, "rgba(255,255,255,0.2)");
    sg.addColorStop(1, "rgba(20,20,24,0.3)");
    ctx.fillStyle = sg;
    ctx.fillRect(60, 30, 180, 140);
    ctx.restore();
    wash(ctx, ellipse(150, 94, 25, 25), c.field, { alpha: 1, edge: 0.4, light: 0.25 });
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = c.charge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(150, 94, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawSigil(ctx, c.sigil, 150, 94, c.charge, 4.6);
    line(ctx, curve(72, 40, 228, 40, -2), "#5a3d27", 3.5, 1);
    // Rigging: the stays fore and aft, the sheets from the sail's foot.
    for (const [x, y] of [
      [282, 110],
      [18, 116],
    ] as const)
      line(ctx, curve(150, 20, x, y, 0), "#3a3030", 0.9, 0.8);
    line(ctx, curve(80, 150, 70, 176, 0), "#3a3030", 0.8, 0.8);
    line(ctx, curve(220, 150, 232, 176, 0), "#3a3030", 0.8, 0.8);
    // A pennant at the masthead.
    wash(ctx, poly([[150, 16], [178, 21], [150, 26]]), c.charge, { alpha: 1, edge: 0.4 });
  });
}

/** A fat-bellied merchant cog: castles fore and aft, a great square sail, her house's pennant at the masthead. */
export function cog(c: Colors, seed = 1): SpriteDef {
  return spr(`tb-cog-${seed}-${colorKey(c)}`, 300, 250, 150, 214, (ctx) => {
    const r = rng(12200 + seed);
    const wl = 214;
    waterline(ctx, r, 150, wl, 118);
    // The hull, deep and round.
    const hull = new Path2D();
    hull.moveTo(30, 132);
    hull.lineTo(36, 170);
    hull.quadraticCurveTo(52, 206, 96, 212);
    hull.lineTo(214, 212);
    hull.quadraticCurveTo(262, 204, 274, 168);
    hull.lineTo(282, 130);
    hull.quadraticCurveTo(240, 148, 150, 150);
    hull.quadraticCurveTo(70, 148, 30, 132);
    hull.closePath();
    wash(ctx, hull, "#7a5638", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [30, 130, 252, 84] });
    ctx.save();
    ctx.clip(hull);
    for (let y = 150; y < 214; y += 8) line(ctx, curve(20, y - 6, 290, y - 6, 18), "#5a3d27", 1, 0.7);
    wash(ctx, rect(20, 176, 270, 7, 2), "#4b3424", { alpha: 1, edge: 0.3, light: 0.2 });
    const g = ctx.createLinearGradient(0, 150, 0, 214);
    g.addColorStop(0, "rgba(255,240,210,0.1)");
    g.addColorStop(1, "rgba(20,30,34,0.42)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 120, 300, 100);
    ctx.restore();
    // Castles at either end, her colors on their sides.
    for (const [x, y, w, h] of [
      [26, 104, 76, 34],
      [212, 108, 66, 28],
    ] as const) {
      plank(ctx, x, y, w, h, "#6a4a33");
      wash(ctx, rect(x + 4, y + 8, w - 8, h - 14, 2), c.field, { alpha: 0.95, edge: 0.4, light: 0.2 });
      for (let k = 0; k < 4; k++) drawSigil(ctx, c.sigil, x + 10 + k * ((w - 20) / 3), y + h / 2 + 1, c.charge, 1.1);
      for (let px = x + 2; px <= x + w - 2; px += 9) line(ctx, curve(px, y, px, y - 9, 0), "#4b3424", 2, 1);
      line(ctx, curve(x - 1, y - 9, x + w + 1, y - 9, 0), "#4b3424", 2.4, 1);
    }
    // The mast and its sail, patched, with a broad stripe of her house's color.
    line(ctx, curve(150, 150, 150, 10, 0), "#6a4a33", 5, 1);
    line(ctx, curve(148.5, 150, 148.5, 10, 0), "#8a6a4a", 1.2, 0.8);
    const sail = new Path2D();
    sail.moveTo(84, 30);
    sail.lineTo(216, 30);
    sail.quadraticCurveTo(226, 80, 214, 128);
    sail.quadraticCurveTo(150, 136, 86, 128);
    sail.quadraticCurveTo(74, 80, 84, 30);
    sail.closePath();
    wash(ctx, sail, CANVAS, { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.35 });
    ctx.save();
    ctx.clip(sail);
    wash(ctx, rect(60, 66, 180, 26, 0), c.field, { alpha: 0.95, edge: 0.3, soft: 0 });
    for (let i = 0; i < 4; i++) wash(ctx, rect(between(r, 90, 190), between(r, 36, 116), between(r, 12, 20), between(r, 10, 16), 1), shade(CANVAS, -0.08), { alpha: 0.8, edge: 0.4, soft: 0 });
    for (let x = 96; x < 216; x += 18) line(ctx, curve(x, 30, x, 134, 0), shade(CANVAS, -0.12), 0.7, 0.6);
    const sg = ctx.createRadialGradient(150, 76, 10, 150, 80, 90);
    sg.addColorStop(0, "rgba(255,255,255,0.2)");
    sg.addColorStop(1, "rgba(40,30,20,0.25)");
    ctx.fillStyle = sg;
    ctx.fillRect(70, 26, 160, 110);
    ctx.restore();
    line(ctx, curve(80, 30, 220, 30, -2), "#5a3d27", 3.5, 1);
    // The shrouds up to the masthead, the ratlines across them, and the stays.
    line(ctx, curve(104, 148, 147, 16, 0), "#3a3030", 0.9, 0.85);
    line(ctx, curve(120, 148, 147, 16, 0), "#3a3030", 0.9, 0.85);
    for (let y = 136; y > 30; y -= 11) {
      const t = (148 - y) / 132;
      line(ctx, curve(104 + t * 43, y, 120 + t * 27, y, 0), "#3a3030", 0.6, 0.7);
    }
    line(ctx, curve(150, 12, 282, 128, 0), "#3a3030", 0.9, 0.8);
    line(ctx, curve(150, 12, 28, 102, 0), "#3a3030", 0.9, 0.8);
    // The pennant at the masthead: long and forked, in her house's colors.
    const pen = new Path2D();
    pen.moveTo(150, 6);
    pen.quadraticCurveTo(182, 2, 214, 10);
    pen.lineTo(200, 13);
    pen.lineTo(214, 18);
    pen.quadraticCurveTo(182, 18, 150, 16);
    pen.closePath();
    wash(ctx, pen, c.field, { alpha: 1, edge: 0.4, light: 0.2 });
    drawSigil(ctx, c.sigil, 164, 11, c.charge, 0.9);
    // A lantern at the stern.
    wash(ctx, rect(28, 84, 8, 12, 2), "#3a3030", { alpha: 1, edge: 0.3 });
    wash(ctx, rect(29.5, 86, 5, 8, 1), GLASS_LIT, { alpha: 1, edge: 0.2 });
    glow(ctx, 32, 90, 16, "#ffcf7a", 0.35);
  });
}

// ---------------------------------------------------------------------------------------------
// A cave in a hillside

/** A hillside of rock with a dark mouth at its foot. Grey: a cave. Ochre: an old working, its mouth propped with timber, rails running in. Footprint 4 x 2 (the mouth itself, at the foot's middle, is the way in). */
export function caveMouth(seed = 1, tone: "grey" | "ochre" = "grey"): SpriteDef {
  const rock = tone === "grey" ? ["#8d8a83", "#9a978f", "#7f7c76", "#a5a29a", "#87847d"] : ["#b89464", "#c4a06c", "#a8865a", "#cfae7c", "#b08c5e"];
  const crack = tone === "grey" ? "#4a4844" : "#5a4430";
  return spr(`tb-cave-${seed}-${tone}`, 220, 175, 110, 164, (ctx) => {
    const r = rng(12300 + seed);
    const foot = 164;
    shadow(ctx, 110, foot + 2, 104, 10, 0.3);
    // The hill: a mound of boulders, piled.
    const hill = closedCurve([
      [2, foot],
      [8, 120],
      [30, 82],
      [62, 52],
      [98, 30],
      [134, 34],
      [168, 58],
      [196, 92],
      [214, 130],
      [218, foot],
    ]);
    wash(ctx, hill, rock[2]!, { alpha: 1, edge: 0.4, light: 0.25, grainAmt: 0.35, box: [0, 28, 220, 140] });
    ctx.save();
    ctx.clip(hill);
    for (let i = 0; i < 26; i++) {
      const bx = between(r, 6, 214);
      const by = between(r, 36, foot - 6);
      const br = between(r, 14, 30);
      const b = blob(r, bx, by, br, br * between(r, 0.6, 0.85), 0.22);
      wash(ctx, b, pick(r, rock), { alpha: 1, edge: 0.45, light: 0.38, grainAmt: 0.35, box: [bx - br, by - br, br * 2, br * 2] });
      line(ctx, curve(bx - br * 0.6, by + br * 0.5, bx + br * 0.7, by + br * 0.55, 3), crack, 1.2, 0.5);
    }
    // Shade low on the right, light high on the left.
    const g = ctx.createLinearGradient(0, 30, 220, foot);
    g.addColorStop(0, "rgba(255,250,235,0.18)");
    g.addColorStop(0.55, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(30,26,22,0.32)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 20, 220, 150);
    ctx.restore();
    // Turf and heather on top of it.
    for (let i = 0; i < 16; i++) {
      const tx = between(r, 30, 190);
      const ty = 36 + Math.abs(tx - 110) * 0.42 + between(r, -2, 8);
      wash(ctx, blob(r, tx, ty, between(r, 8, 16), between(r, 4, 7), 0.3), pick(r, ["#6f7d4f", "#7f8a58", "#5e6a44", "#8a7a5a"]), { alpha: 0.9, edge: 0.3, light: 0.3 });
    }
    speckle(ctx, r, 30, 30, 160, 40, 40, ["#9a8a6a", "#6f7d4f", "#b7a27a"], [0.6, 1.6], 0.6);
    // The mouth: dark, ragged, a few teeth of rock hanging in it.
    const mouth = closedCurve([
      [70, foot],
      [72, 128],
      [84, 104],
      [110, 92],
      [136, 104],
      [148, 128],
      [150, foot],
    ]);
    wash(ctx, mouth, crack, { alpha: 1, edge: 0.4 });
    const inner = closedCurve([
      [78, foot],
      [80, 130],
      [90, 110],
      [110, 100],
      [130, 110],
      [140, 130],
      [142, foot],
    ]);
    wash(ctx, inner, "#141210", { alpha: 1, edge: 0.2, soft: 3 });
    ctx.save();
    ctx.clip(inner);
    const dg = ctx.createRadialGradient(110, foot, 4, 110, 126, 46);
    dg.addColorStop(0, "rgba(60,52,44,0.5)");
    dg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = dg;
    ctx.fillRect(70, 96, 80, 70);
    for (let x = 88; x < 134; x += between(r, 6, 10)) wash(ctx, poly([[x - 3, 100], [x + 3, 100], [x + between(r, -1, 1), 100 + between(r, 6, 14)]]), rock[2]!, { alpha: 0.9, edge: 0.3, soft: 0 });
    ctx.restore();
    if (tone === "ochre") {
      // An old working: props and a lintel of black timber, rails running in.
      for (const x of [76, 144]) {
        wash(ctx, rect(x - 4, 104, 8, foot - 104, 1.5), "#3f2e22", { alpha: 1, edge: 0.4, light: 0.25 });
        line(ctx, curve(x - 2.5, 106, x - 2.5, foot - 2, 0), "#6a4f3a", 0.9, 0.7);
      }
      wash(ctx, rect(66, 96, 88, 10, 2), "#3f2e22", { alpha: 1, edge: 0.4, light: 0.3 });
      for (const x of [94, 126]) line(ctx, curve(x, foot + 8, x + (x < 110 ? 6 : -6), foot - 30, 0), "#5a5550", 1.6, 0.9);
      for (let y = foot - 26; y < foot + 8; y += 7) line(ctx, curve(92, y, 128, y, 0), "#4a3a2e", 2.2, 0.85);
      // An iron lantern hook, empty.
      line(ctx, curve(150, 110, 158, 110, 0), IRON, 1.4, 1);
      line(ctx, curve(158, 110, 158, 118, 0), IRON, 1, 1);
    }
    // Pebbles and scree at the foot.
    for (let i = 0; i < 12; i++) wash(ctx, ellipse(between(r, 10, 210), foot - between(r, 0, 6), between(r, 2, 5), between(r, 1.4, 3)), pick(r, rock), { alpha: 1, edge: 0.4, light: 0.4, soft: 0 });
  });
}

// ---------------------------------------------------------------------------------------------
// The roost, and the stores

/** A raven, sitting (in a cage, on top of one), the grey ring on its leg. */
function raven(ctx: Ctx, x: number, y: number, dir: number, ring = true) {
  line(ctx, curve(x - 1, y, x - 1.5, y + 5, 0), "#3a3a40", 1, 1);
  line(ctx, curve(x + 2, y, x + 2.5, y + 5, 0), "#3a3a40", 1, 1);
  if (ring) wash(ctx, ellipse(x - 1.2, y + 2.6, 1.6, 1), "#a4aab0", { alpha: 1, edge: 0.3, soft: 0 });
  wash(ctx, ellipse(x, y - 5, 6, 5), "#1e1c22", { alpha: 1, edge: 0.3, light: 0.25 });
  wash(ctx, poly([[x - dir * 4, y - 6], [x - dir * 12, y - 3], [x - dir * 5, y - 2]]), "#1e1c22", { alpha: 1, edge: 0.3 });
  wash(ctx, ellipse(x + dir * 4, y - 11, 3.6, 3.4), "#1e1c22", { alpha: 1, edge: 0.3, light: 0.25 });
  wash(ctx, poly([[x + dir * 7, y - 12], [x + dir * 12, y - 10.5], [x + dir * 7, y - 9.5]]), "#4a4a50", { alpha: 1, edge: 0.3 });
  wash(ctx, ellipse(x + dir * 5, y - 12, 0.8, 0.8), "#e8e4d8", { alpha: 1, edge: 0, soft: 0 });
  line(ctx, curve(x - dir * 3, y - 7, x + dir * 2, y - 4, 1), "#3e4a5c", 0.8, 0.6);
}

/** A wicker cage with a domed top (its foot at (x, foot), `w` by `h`), a raven inside. */
function cage(ctx: Ctx, r: () => number, x: number, foot: number, w: number, h: number) {
  const top = foot - h;
  const body = new Path2D();
  body.moveTo(x, foot);
  body.lineTo(x, top + w * 0.4);
  body.bezierCurveTo(x, top - w * 0.05, x + w, top - w * 0.05, x + w, top + w * 0.4);
  body.lineTo(x + w, foot);
  body.closePath();
  wash(ctx, body, "#2a2520", { alpha: 1, edge: 0.3 });
  raven(ctx, x + w / 2, foot - 6, r() < 0.5 ? -1 : 1);
  ctx.save();
  ctx.clip(body);
  const wick = pick(r, ["#b08a52", "#a07e4a", "#bf9a62"]);
  for (let k = 0; k <= 6; k++) {
    const bx = x + (k / 6) * w;
    line(ctx, curve(bx, foot, x + w / 2 + (bx - x - w / 2) * 0.6, top, 0), wick, 1.6, 0.95);
  }
  for (let y = foot - 4; y > top; y -= 7) line(ctx, curve(x - 2, y, x + w + 2, y, 2), wick, 1.1, 0.75);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = shade(wick, -0.3);
  ctx.lineWidth = 1;
  ctx.stroke(body);
  ctx.restore();
  wash(ctx, rect(x - 2, foot - 4, w + 4, 5, 2), shade(wick, -0.12), { alpha: 1, edge: 0.4, light: 0.3 });
  ctx.save();
  ctx.strokeStyle = shade(wick, -0.2);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x + w / 2, top - 1, 3.4, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

/** The roost: wicker cages stacked to the roof of the cave, a raven in every one, a grey ring on every leg. Footprint 3 x 1. */
export const RAVEN_ROOST: SpriteDef = spr("tb-raven-roost", 140, 175, 70, 166, (ctx) => {
  const r = rng(12400);
  const foot = 166;
  shadow(ctx, 70, foot + 1, 66, 7, 0.3);
  for (const [x, f, w, h] of [
    [6, 166, 40, 44],
    [50, 166, 40, 46],
    [94, 166, 40, 42],
    [26, 120, 42, 44],
    [72, 122, 40, 42],
    [48, 76, 44, 46],
  ] as const)
    cage(ctx, r, x, f, w, h);
  // One more sitting up on top of it all, free, and watching you.
  raven(ctx, 74, 26, -1);
  // Feathers and droppings about the foot.
  for (let i = 0; i < 7; i++) {
    const fx = between(r, 4, 136);
    line(ctx, curve(fx, foot + 2, fx + between(r, 4, 9), foot - between(r, 0, 3), 1), "#1e1c22", 1.6, 0.85);
  }
  speckle(ctx, r, 4, foot - 6, 132, 8, 24, ["#ecebe4", "#d8d6cc"], [0.6, 1.4], 0.8);
});

/** Corn in sacks, stacked to the roof, marked in chalk: tallies, crosses, and some with a millwheel. Footprint 3 x 1. */
export const CORN_STACK: SpriteDef = spr("tb-corn-stack", 140, 140, 70, 132, (ctx) => {
  const r = rng(12500);
  const foot = 132;
  shadow(ctx, 70, foot + 1, 68, 7, 0.3);
  const rows = [
    { n: 4, w: 32, y: foot },
    { n: 4, w: 30, y: foot - 25 },
    { n: 3, w: 32, y: foot - 50 },
    { n: 3, w: 30, y: foot - 75 },
    { n: 2, w: 32, y: foot - 99 },
  ];
  let mark = 0;
  for (const row of rows) {
    const span = row.n * row.w;
    for (let i = 0; i < row.n; i++) {
      const cx = 70 - span / 2 + row.w * (i + 0.5) + between(r, -2, 2);
      const sh = between(r, 24, 28);
      const sack = blob(r, cx, row.y - sh / 2, row.w / 2 + 1, sh / 2, 0.1);
      const col = pick(r, ["#c8ab78", "#cfb382", "#bea06c", "#d6bb8a"]);
      wash(ctx, sack, col, { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.45, box: [cx - row.w / 2, row.y - sh, row.w, sh] });
      ctx.save();
      ctx.clip(sack);
      for (let k = -3; k <= 3; k++) line(ctx, curve(cx + k * 4.5, row.y - sh, cx + k * 4.5 + 1, row.y, 0), shade(col, -0.12), 0.5, 0.5);
      ctx.restore();
      // A tied neck, tucked up.
      wash(ctx, ellipse(cx + row.w * 0.32, row.y - sh * 0.78, 3.4, 2.6), shade(col, -0.08), { alpha: 1, edge: 0.4, soft: 0 });
      line(ctx, curve(cx + row.w * 0.24, row.y - sh * 0.7, cx + row.w * 0.4, row.y - sh * 0.66, 0), "#7a6040", 1, 0.9);
      // Chalk.
      const kind = mark++ % 4;
      const mx = cx - 2;
      const my = row.y - sh * 0.45;
      ctx.save();
      ctx.strokeStyle = "rgba(246,244,236,0.85)";
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (kind === 0) {
        ctx.arc(mx, my, 4.4, 0, Math.PI * 2);
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(a) * 4.4, my + Math.sin(a) * 4.4);
        }
      } else if (kind === 1) {
        for (let s = 0; s < 4; s++) {
          ctx.moveTo(mx - 4 + s * 2.6, my - 4);
          ctx.lineTo(mx - 4 + s * 2.6, my + 4);
        }
        ctx.moveTo(mx - 6, my + 3);
        ctx.lineTo(mx + 5, my - 3);
      } else if (kind === 2) {
        ctx.moveTo(mx - 3.5, my - 3.5);
        ctx.lineTo(mx + 3.5, my + 3.5);
        ctx.moveTo(mx + 3.5, my - 3.5);
        ctx.lineTo(mx - 3.5, my + 3.5);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  // Grain spilled about the foot.
  speckle(ctx, r, 6, foot - 5, 128, 8, 60, ["#e6c46a", "#d9b25a", "#f0d68a"], [0.5, 1.2], 0.9);
  wash(ctx, blob(r, 112, foot - 1, 14, 4, 0.3), "#d9b860", { alpha: 0.9, edge: 0.3, light: 0.3 });
});

// ---------------------------------------------------------------------------------------------
// A burned village

/** A cottage burned out: the walls standing, black from every window up, the roof fallen in. Footprint 3 x 2. */
export function burnedCottage(seed = 1): SpriteDef {
  return spr(`tb-burned-${seed}`, 190, 170, 95, 160, (ctx) => {
    const r = rng(12600 + seed);
    const foot = 160;
    shadow(ctx, 95, foot + 2, 90, 9, 0.3);
    // The walls: limewash over cob, the top of them broken and ragged.
    const wall = poly([
      [14, foot],
      [14, 78],
      [30, 70],
      [44, 80],
      [58, 66],
      [86, 64],
      [100, 52],
      [118, 64],
      [146, 66],
      [160, 74],
      [176, 70],
      [176, foot],
    ]);
    wash(ctx, wall, "#d6cab1", { alpha: 1, edge: 0.4, light: 0.25, grainAmt: 0.4, box: [14, 52, 162, 108] });
    ctx.save();
    ctx.clip(wall);
    // Soot: black over everything from the openings up, and along the top.
    for (const [x, y, w] of [
      [38, 96, 30],
      [122, 96, 30],
      [80, 104, 32],
    ] as const) {
      const g = ctx.createLinearGradient(0, y + 30, 0, y - 46);
      g.addColorStop(0, "rgba(28,24,22,0.85)");
      g.addColorStop(1, "rgba(28,24,22,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 30);
      ctx.quadraticCurveTo(x + w / 2, y - 60, x + w + 4, y + 30);
      ctx.fill();
    }
    const tg = ctx.createLinearGradient(0, 50, 0, 100);
    tg.addColorStop(0, "rgba(30,26,24,0.75)");
    tg.addColorStop(1, "rgba(30,26,24,0)");
    ctx.fillStyle = tg;
    ctx.fillRect(0, 48, 190, 54);
    for (let i = 0; i < 6; i++) wash(ctx, blob(r, between(r, 20, 170), between(r, 70, 150), between(r, 8, 16), between(r, 6, 12), 0.3), "#3a3430", { alpha: 0.3, edge: 0, soft: 5, grainAmt: 0 });
    ctx.restore();
    // The windows and the door: empty holes, their frames charred.
    for (const [x, y, w, h] of [
      [38, 96, 30, 26],
      [122, 96, 30, 26],
    ] as const) {
      wash(ctx, rect(x, y, w, h, 2), "#1d1917", { alpha: 1, edge: 0.3 });
      line(ctx, curve(x, y + h + 1, x + w, y + h + 1, 0), "#2a201a", 3, 1);
      line(ctx, curve(x + w / 2, y + 1, x + w / 2 + 3, y + h - 6, 0), "#2a201a", 2, 0.9);
    }
    wash(ctx, rect(80, 104, 32, foot - 104, 2), "#1d1917", { alpha: 1, edge: 0.3 });
    // The door, fallen in half off its hinges.
    wash(ctx, poly([[82, foot - 2], [86, 110], [100, 116], [96, foot - 2]]), "#2a201a", { alpha: 1, edge: 0.4, light: 0.15 });
    // A chimney, still standing, black.
    granite(ctx, r, 150, 22, 22, 50, { course: 9, long: 11, tint: -0.25 });
    wash(ctx, rect(147, 20, 28, 6, 2), "#3a3634", { alpha: 1, edge: 0.4 });
    // Rafters: what's left of them, charred and broken, at all angles.
    for (const [x0, y0, x1, y1, w] of [
      [26, 74, 64, 34, 4.5],
      [60, 66, 96, 26, 4],
      [100, 54, 92, 18, 4.5],
      [130, 64, 104, 30, 3.5],
      [44, 80, 54, 56, 3],
      [154, 70, 140, 44, 3.5],
    ] as const) {
      line(ctx, curve(x0, y0, x1, y1, between(r, -2, 2)), "#221b17", w, 1);
      line(ctx, curve(x0 + 1, y0 - 1, x1 + 1, y1 - 1, 0), "#4a3a30", 0.8, 0.6);
    }
    line(ctx, curve(52, 40, 120, 36, 3), "#221b17", 4, 1);
    // Rubble and black timber at the foot; ash.
    for (let i = 0; i < 9; i++) {
      const bx = between(r, 8, 182);
      line(ctx, curve(bx, foot - between(r, 0, 4), bx + between(r, 10, 22), foot - between(r, 2, 10), 0), "#241c18", between(r, 2, 4), 1);
    }
    for (let i = 0; i < 10; i++) wash(ctx, ellipse(between(r, 8, 182), foot - between(r, 0, 4), between(r, 2.5, 5), between(r, 1.6, 3)), pick(r, ["#8a8580", "#6e6a66", "#a09a92"]), { alpha: 1, edge: 0.4, light: 0.3, soft: 0 });
    speckle(ctx, r, 6, foot - 12, 178, 12, 50, ["#6e6a66", "#9a958e", "#3a3634"], [0.6, 1.6], 0.7);
  });
}

/** A small timber watermill on its stream, its great wheel on the right, scorched black along its left side. Footprint 4 x 2. */
export const MILL: SpriteDef = spr("tb-mill", 220, 205, 110, 194, (ctx) => {
  const r = rng(12700);
  const foot = 194;
  shadow(ctx, 100, foot + 2, 98, 9, 0.3);
  // The leat, and the water falling over the wheel into the pool at its foot.
  wash(ctx, blob(r, 176, foot - 2, 40, 9, 0.2), "#6f97a3", { alpha: 0.9, edge: 0.4, light: 0.4 });
  plank(ctx, 182, 86, 38, 10, PINE);
  wash(ctx, rect(184, 88, 36, 4, 1), "#8fb7c2", { alpha: 0.9, edge: 0.2, soft: 0 });
  // The stone footing, then the timber mill on it.
  granite(ctx, r, 14, 128, 140, foot - 128, { course: 13, long: 22, tint: 0.06 });
  plank(ctx, 18, 70, 132, 60, "#7d5c40");
  for (let x = 26; x < 150; x += 9) line(ctx, curve(x, 72, x, 128, 0), "#5a3f2b", 0.8, 0.7);
  wash(ctx, rect(16, 126, 136, 5, 1.5), OAK_DEEP, { alpha: 1, edge: 0.4 });
  // Scorched: the boards black up the left, a few gone.
  ctx.save();
  ctx.clip(rect(18, 70, 132, 60, 2));
  const sg = ctx.createLinearGradient(18, 0, 92, 0);
  sg.addColorStop(0, "rgba(26,20,18,0.9)");
  sg.addColorStop(1, "rgba(26,20,18,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(18, 66, 76, 64);
  ctx.restore();
  for (const x of [30, 48]) wash(ctx, rect(x, 82, 7, 30, 1), "#1a1412", { alpha: 1, edge: 0.3 });
  // The roof: shingles, steep, one corner burned through.
  const roof = poly([
    [6, 76],
    [84, 18],
    [162, 76],
  ]);
  wash(ctx, roof, "#6e5a48", { alpha: 1, edge: 0.4, light: 0.25, grainAmt: 0.35 });
  ctx.save();
  ctx.clip(roof);
  for (let y = 24; y < 80; y += 7) {
    const off = (Math.round(y / 7) % 2) * 5;
    for (let x = off; x < 170; x += 10) wash(ctx, rect(x, y, 9, 6.5, 1.2), shade("#6e5a48", between(r, -0.1, 0.08)), { alpha: 0.85, edge: 0.3, soft: 0 });
  }
  const rg = ctx.createLinearGradient(0, 0, 70, 0);
  rg.addColorStop(0, "rgba(24,18,16,0.8)");
  rg.addColorStop(1, "rgba(24,18,16,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 18, 80, 60);
  ctx.restore();
  wash(ctx, poly([[22, 66], [40, 50], [46, 66]]), "#1a1412", { alpha: 1, edge: 0.3 });
  line(ctx, curve(30, 64, 46, 42, 0), "#241c18", 2.4, 1);
  // A window up under the eaves, and the door below.
  wash(ctx, rect(98, 84, 20, 18, 2), "#2a2420", { alpha: 1, edge: 0.4 });
  line(ctx, curve(108, 84, 108, 102, 0), OAK_DEEP, 1.6, 1);
  oakDoors(ctx, r, 70, foot - 2, 30, 46, { pair: false });
  // The wheel, turning in its water.
  wheel(ctx, 172, 142, 40, "#5a3d27", 10);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const px = 172 + Math.cos(a) * 41;
    const py = 142 + Math.sin(a) * 41;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a);
    wash(ctx, rect(-5, -3, 10, 6, 1), "#6a4a33", { alpha: 1, edge: 0.4, light: 0.3, soft: 0 });
    ctx.restore();
  }
  for (let k = 0; k < 4; k++) line(ctx, curve(196 + k * 3, 94, 204 + k * 4, 168, between(r, -3, 3)), "#cfe6ee", 1.4, 0.75);
  speckle(ctx, r, 150, foot - 14, 60, 12, 30, ["#ffffff", "#dff0f4"], [0.5, 1.4], 0.8);
  // A spare millstone, leaned by the door.
  wash(ctx, ellipse(40, foot - 14, 13, 13), "#a8a49b", { alpha: 1, edge: 0.45, light: 0.35 });
  wash(ctx, ellipse(40, foot - 14, 3, 3), "#5a5650", { alpha: 1, edge: 0.3 });
});

// ---------------------------------------------------------------------------------------------
// The Crossroads Inn

/** The Crossroads Inn: two storeys of timber over stone, a sign on its bracket, every window lit. Footprint 8 x 5; the door at the foot's middle. */
export const INN_FRONT: SpriteDef = spr(
  "tb-inn",
  380,
  320,
  190,
  306,
  (ctx) => {
    const r = rng(12800);
    const foot = 306;
    shadow(ctx, 190, foot + 2, 186, 12, 0.3);
    // The stone ground floor.
    granite(ctx, r, 26, 190, 328, foot - 190, { course: 14, long: 26, tint: 0.05, p: STONES.gold, rough: true });
    // The jettied upper storey: timber framing and plaster.
    wash(ctx, rect(14, 104, 352, 88, 2), "#e6d9bd", { alpha: 1, edge: 0.4, light: 0.25, grainAmt: 0.35, box: [14, 104, 352, 88] });
    for (let x = 14; x <= 366; x += 44) line(ctx, curve(x, 104, x, 192, 0), OAK_DEEP, 5, 1);
    for (let x = 14; x < 366; x += 88) {
      line(ctx, curve(x + 2, 190, x + 42, 108, 0), OAK_DEEP, 3.4, 1);
      line(ctx, curve(x + 86, 190, x + 46, 108, 0), OAK_DEEP, 3.4, 1);
    }
    line(ctx, curve(12, 106, 368, 106, 0), OAK_DEEP, 5, 1);
    line(ctx, curve(12, 148, 368, 148, 0), OAK_DEEP, 3, 1);
    wash(ctx, rect(8, 188, 364, 9, 2), OAK_DEEP, { alpha: 1, edge: 0.4, light: 0.2 });
    // The jetty's shadow on the stone below.
    ctx.save();
    const jg = ctx.createLinearGradient(0, 196, 0, 222);
    jg.addColorStop(0, "rgba(30,24,20,0.4)");
    jg.addColorStop(1, "rgba(30,24,20,0)");
    ctx.fillStyle = jg;
    ctx.fillRect(26, 196, 328, 26);
    ctx.restore();
    // Upstairs windows, lit.
    for (const x of [44, 132, 220, 308]) {
      wash(ctx, rect(x - 2, 118, 32, 26, 2), "#5a4030", { alpha: 1, edge: 0.4 });
      wash(ctx, rect(x + 1, 121, 26, 20, 1), GLASS_LIT, { alpha: 1, edge: 0.3 });
      ctx.save();
      ctx.clip(rect(x + 1, 121, 26, 20, 1));
      ctx.strokeStyle = "rgba(90,60,30,0.55)";
      ctx.lineWidth = 0.7;
      for (let d = -20; d < 46; d += 5) {
        ctx.beginPath();
        ctx.moveTo(x + d, 121);
        ctx.lineTo(x + d + 20, 141);
        ctx.moveTo(x + d + 20, 121);
        ctx.lineTo(x + d, 141);
        ctx.stroke();
      }
      ctx.restore();
      glow(ctx, x + 14, 131, 26, "#ffcf7a", 0.25);
    }
    // The roof: shingles, steep, and a dormer in the middle of it.
    const roof = poly([
      [0, 110],
      [62, 26],
      [318, 26],
      [380, 110],
    ]);
    wash(ctx, roof, "#6a5646", { alpha: 1, edge: 0.4, light: 0.25, grainAmt: 0.35 });
    ctx.save();
    ctx.clip(roof);
    for (let y = 30; y < 112; y += 7) {
      const off = (Math.round(y / 7) % 2) * 6;
      for (let x = off - 10; x < 390; x += 12) wash(ctx, rect(x, y, 11, 6.5, 1.2), shade("#6a5646", between(r, -0.1, 0.08)), { alpha: 0.85, edge: 0.3, soft: 0 });
    }
    ctx.restore();
    wash(ctx, rect(58, 21, 264, 8, 3), "#4f4034", { alpha: 1, edge: 0.4, light: 0.25 });
    wash(ctx, poly([[160, 92], [190, 52], [220, 92]]), "#e6d9bd", { alpha: 1, edge: 0.4, light: 0.3 });
    line(ctx, curve(158, 94, 190, 50, 0), OAK_DEEP, 3.4, 1);
    line(ctx, curve(222, 94, 190, 50, 0), OAK_DEEP, 3.4, 1);
    wash(ctx, rect(178, 66, 24, 22, 2), GLASS_LIT, { alpha: 1, edge: 0.3 });
    line(ctx, curve(190, 66, 190, 88, 0), "#5b544b", 1.2, 0.9);
    // Two chimneys, smoking.
    for (const x of [74, 290]) {
      granite(ctx, r, x, 0, 28, 56, { course: 10, long: 12, tint: -0.04 });
      wash(ctx, rect(x - 3, 0, 34, 6, 2), "#8f8c86", { alpha: 1, edge: 0.4 });
    }
    // Ground floor windows, wide and lit, the common room behind them.
    for (const x of [48, 112, 230, 294]) {
      stoneWindow(ctx, x, 222, 38, 40, { arch: false, lit: true, bars: 3 });
      glow(ctx, x + 19, 242, 34, "#ffb45a", 0.22);
    }
    // The door, and a lantern beside it.
    oakDoors(ctx, r, 190, foot - 4, 54, 82);
    line(ctx, curve(222, 214, 232, 214, 0), IRON, 1.6, 1);
    wash(ctx, rect(228, 214, 9, 14, 2), "#3a3030", { alpha: 1, edge: 0.3 });
    wash(ctx, rect(229.5, 216, 6, 10, 1), GLASS_LIT, { alpha: 1, edge: 0.2 });
    glow(ctx, 233, 221, 22, "#ffcf7a", 0.4);
    // The sign: a board on an iron bracket, two roads crossing on it.
    line(ctx, curve(140, 204, 106, 204, 0), IRON, 2.4, 1);
    line(ctx, curve(140, 214, 118, 204, 0), IRON, 1.4, 1);
    for (const x of [110, 136]) line(ctx, curve(x, 204, x, 212, 0), IRON, 1, 1);
    plank(ctx, 104, 212, 38, 30, "#6a4a33");
    wash(ctx, rect(108, 216, 30, 22, 2), "#5f7a46", { alpha: 1, edge: 0.4, light: 0.3 });
    line(ctx, curve(110, 218, 136, 236, 0), "#d8c49a", 3.4, 1);
    line(ctx, curve(136, 218, 110, 236, 0), "#d8c49a", 3.4, 1);
    // A bench by the door, barrels, a hitching rail.
    plank(ctx, 230, foot - 22, 48, 6, PINE);
    for (const x of [234, 272]) line(ctx, curve(x, foot - 16, x, foot - 2, 0), OAK_DEEP, 2.4, 1);
    for (const [x, y] of [
      [312, foot - 2],
      [336, foot - 2],
      [324, foot - 30],
    ] as const) {
      wash(ctx, rect(x - 11, y - 28, 22, 28, 6), OAK, { alpha: 1, edge: 0.45, light: 0.3 });
      for (const yy of [y - 22, y - 8]) line(ctx, curve(x - 11, yy, x + 11, yy, 0), IRON, 1.6, 1);
    }
    for (const x of [30, 82]) line(ctx, curve(x, foot - 26, x, foot - 2, 0), OAK_DEEP, 3, 1);
    line(ctx, curve(28, foot - 24, 84, foot - 24, 0), OAK, 3, 1);
  },
  { snow: 20, door: { x: 163, y: 220, w: 54, h: 82, round: true, pair: true } },
);
/** Where the inn's chimneys smoke (from its anchor). */
export const INN_CHIMNEYS = [
  { dx: 88 - 190, dy: 0 - 306 },
  { dx: 304 - 190, dy: 0 - 306 },
] as const;

// ---------------------------------------------------------------------------------------------
// On the roads

/** A covered wagon, its tilt grey canvas over hoops, a link of chain stenciled on the side. Footprint 3 x 1. */
export const WAGON: SpriteDef = spr("tb-wagon", 160, 120, 80, 112, (ctx) => {
  const r = rng(12900);
  const foot = 112;
  shadow(ctx, 80, foot, 72, 7, 0.3);
  // The shafts, down to the ground in front.
  line(ctx, curve(30, 80, 2, 98, 0), OAK_DEEP, 3, 1);
  line(ctx, curve(34, 84, 8, 104, 0), OAK_DEEP, 3, 1);
  // The bed.
  plank(ctx, 26, 64, 116, 22, PINE);
  for (let x = 30; x < 140; x += 11) line(ctx, curve(x, 66, x, 84, 0), OAK_DEEP, 0.8, 0.6);
  // The tilt: grey canvas over its hoops, lashed down.
  const tilt = new Path2D();
  tilt.moveTo(28, 66);
  tilt.lineTo(28, 40);
  tilt.bezierCurveTo(28, 10, 140, 10, 140, 40);
  tilt.lineTo(140, 66);
  tilt.closePath();
  wash(ctx, tilt, "#a3a39d", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4, box: [28, 14, 112, 52] });
  ctx.save();
  ctx.clip(tilt);
  for (const x of [46, 68, 90, 112, 132]) line(ctx, curve(x, 66, x, 14, (x - 84) * -0.08), "#7f7f7a", 2.2, 0.8);
  for (let i = 0; i < 5; i++) wash(ctx, blob(r, between(r, 36, 130), between(r, 26, 60), between(r, 8, 16), between(r, 4, 8), 0.3), "#8e8e89", { alpha: 0.35, edge: 0, soft: 4, grainAmt: 0 });
  ctx.restore();
  // The open back, and sacks inside it.
  wash(ctx, ellipse(132, 46, 8, 16), "#2e2a26", { alpha: 1, edge: 0.3 });
  wash(ctx, blob(r, 131, 56, 6, 5, 0.2), "#c8ab78", { alpha: 1, edge: 0.4, light: 0.3 });
  // The link of chain on its side, stenciled in a darker grey.
  ctx.save();
  ctx.strokeStyle = "#55575b";
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(76, 42, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(94, 42, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const x of [34, 136]) line(ctx, curve(x, 64, x + (x < 80 ? -3 : 3), 86, 0), "#6e6a60", 1.2, 0.9);
  // Wheels.
  wheel(ctx, 50, 92, 19);
  wheel(ctx, 118, 92, 19);
});

/** A tourney pavilion, striped in its house's colors, the pennant over it and a shield by the door. Footprint 3 x 2. */
export function pavilion(c: Colors, seed = 1): SpriteDef {
  return spr(`tb-pavilion-${seed}-${colorKey(c)}`, 170, 190, 85, 178, (ctx) => {
    const r = rng(13000 + seed);
    const foot = 178;
    shadow(ctx, 85, foot + 1, 76, 9, 0.3);
    // Guy ropes out to their pegs.
    for (const [x0, x1] of [
      [22, 4],
      [148, 166],
    ] as const) {
      line(ctx, curve(x0, 100, x1, foot - 2, 0), "#8a7a62", 0.9, 0.9);
      wash(ctx, rect(x1 - 1.5, foot - 6, 3, 7, 1), "#6a4a33", { alpha: 1, edge: 0.3 });
    }
    // The wall: a drum of canvas striped round.
    const wall = new Path2D();
    wall.moveTo(22, 98);
    wall.lineTo(22, foot - 8);
    wall.quadraticCurveTo(85, foot + 8, 148, foot - 8);
    wall.lineTo(148, 98);
    wall.closePath();
    wash(ctx, wall, c.field, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(wall);
    for (let k = 0; k < 8; k++) if (k % 2) {
      const x0 = 22 + (k / 8) * 126;
      wash(ctx, rect(x0, 90, 126 / 8 + 0.5, 100, 0), c.charge, { alpha: 0.95, edge: 0.15, soft: 0, grainAmt: 0.3 });
    }
    const g = ctx.createLinearGradient(22, 0, 148, 0);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(0.4, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(30,24,20,0.3)");
    ctx.fillStyle = g;
    ctx.fillRect(20, 90, 130, 100);
    ctx.restore();
    // The door: its flaps tied back, dark within.
    const door = poly([
      [70, foot - 3],
      [78, 112],
      [92, 112],
      [100, foot - 3],
    ]);
    wash(ctx, door, "#2a2220", { alpha: 1, edge: 0.3 });
    for (const s of [-1, 1]) wash(ctx, poly([[85 + s * 7, 112], [85 + s * 22, foot - 4], [85 + s * 15, foot - 4]]), shade(s < 0 ? c.field : c.charge, 0.1), { alpha: 1, edge: 0.4, light: 0.3 });
    // The roof: a cone, its seams in the other color, a scalloped valance round its foot.
    const roof = poly([
      [12, 102],
      [85, 22],
      [158, 102],
    ]);
    wash(ctx, roof, c.field, { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(roof);
    for (let k = -4; k <= 4; k++) line(ctx, curve(85, 22, 85 + k * 19, 104, 0), c.charge, 1.6, 0.8);
    ctx.restore();
    for (let x = 14; x < 156; x += 12) {
      const v = new Path2D();
      v.moveTo(x, 100);
      v.arc(x + 6, 100, 6, 0, Math.PI);
      v.closePath();
      wash(ctx, v, c.charge, { alpha: 1, edge: 0.4, light: 0.2, soft: 0 });
    }
    // The pole and its pennant.
    line(ctx, curve(85, 24, 85, 4, 0), "#6a4a33", 2, 1);
    const pen = new Path2D();
    pen.moveTo(85, 4);
    pen.quadraticCurveTo(104, 2 + between(r, -1, 1), 122, 7);
    pen.lineTo(110, 10);
    pen.lineTo(122, 14);
    pen.quadraticCurveTo(104, 13, 85, 13);
    pen.closePath();
    wash(ctx, pen, c.charge, { alpha: 1, edge: 0.4 });
    // A shield hung by the door.
    drawShield(ctx, 118, 136, c, true, 10);
  });
}

// ---------------------------------------------------------------------------------------------
// A dragon

/** A wing's membrane: from the shoulder up the arm to the wrist, out to each finger's tip, scalloped in between, back to the body. */
function wing(shoulder: readonly [number, number], wrist: readonly [number, number], tips: readonly (readonly [number, number])[], back: readonly [number, number]): Path2D {
  const p = new Path2D();
  p.moveTo(shoulder[0], shoulder[1]);
  p.lineTo(wrist[0], wrist[1]);
  let prev = wrist;
  tips.forEach((t, i) => {
    if (i === 0) p.lineTo(t[0], t[1]);
    else {
      const mx = (prev[0] + t[0]) / 2;
      const my = (prev[1] + t[1]) / 2;
      p.quadraticCurveTo(mx + (wrist[0] - mx) * 0.3, my + (wrist[1] - my) * 0.3, t[0], t[1]);
    }
    prev = t;
  });
  const mx = (prev[0] + back[0]) / 2;
  const my = (prev[1] + back[1]) / 2;
  p.quadraticCurveTo(mx + (wrist[0] - mx) * 0.25, my + (wrist[1] - my) * 0.25, back[0], back[1]);
  p.closePath();
  return p;
}

/** A great dragon asleep (nearly) on a black rock: coiled, wings folded, smoke curling up from its nostrils. Footprint 5 x 2. */
export const DRAGON: SpriteDef = spr("tb-dragon", 270, 225, 135, 214, (ctx) => {
  const r = rng(13100);
  const foot = 214;
  const SCALE = "#2b1f23";
  const SCALE_HI = "#4b3439";
  const MEMBRANE = "#6a2622";
  const BELLY = "#8a5a3a";
  shadow(ctx, 135, foot + 2, 126, 12, 0.35);
  // The rock: black basalt, faceted.
  const rock = closedCurve([
    [24, foot],
    [30, 176],
    [58, 156],
    [110, 150],
    [176, 152],
    [222, 160],
    [246, 184],
    [248, foot],
  ]);
  wash(ctx, rock, "#34333a", { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.35, box: [24, 150, 224, 64] });
  ctx.save();
  ctx.clip(rock);
  for (let i = 0; i < 12; i++) wash(ctx, blob(r, between(r, 30, 240), between(r, 158, 210), between(r, 14, 30), between(r, 8, 16), 0.25), pick(r, ["#3d3c44", "#2b2a30", "#45444c"]), { alpha: 0.9, edge: 0.4, light: 0.3 });
  ctx.restore();
  // The far wing, half hidden, behind the body.
  const farWrist = [198, 44] as const;
  const farTips = [
    [258, 92],
    [250, 118],
    [228, 126],
  ] as const;
  wash(ctx, wing([156, 116], farWrist, farTips, [206, 126]), shade(MEMBRANE, -0.3), { alpha: 1, edge: 0.4, light: 0.12 });
  for (const [x, y] of farTips) line(ctx, curve(farWrist[0], farWrist[1], x, y, 2), "#2a1c1e", 1.8, 1);
  line(ctx, curve(156, 116, farWrist[0], farWrist[1], -4), "#2a1c1e", 4, 1);
  // The tail: down off the rock and round its front, a spade at the end.
  const tail = taper(
    [
      [196, 150],
      [226, 168],
      [228, 190],
      [196, 202],
      [150, 204],
      [104, 200],
      [70, 196],
      [50, 186],
    ],
    30,
    6,
  );
  wash(ctx, tail, SCALE, { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.3 });
  wash(ctx, poly([[52, 186], [34, 176], [40, 192], [32, 200], [50, 194]]), SCALE, { alpha: 1, edge: 0.4, light: 0.3 });
  for (let k = 0; k < 9; k++) {
    const t = k / 8;
    const x = 214 - t * 160;
    const y = 166 + Math.sin(t * Math.PI) * 32 - t * 4;
    wash(ctx, poly([[x - 4, y - 8 + t * 4], [x, y - 16 + t * 8], [x + 4, y - 8 + t * 4]]), shade(SCALE, -0.1), { alpha: 1, edge: 0.3, soft: 0 });
  }
  // The body, coiled on the rock.
  const body = closedCurve([
    [70, 150],
    [86, 120],
    [126, 104],
    [176, 108],
    [210, 128],
    [214, 154],
    [176, 166],
    [120, 166],
  ]);
  wash(ctx, body, SCALE, { alpha: 1, edge: 0.4, light: 0.35, grainAmt: 0.3, box: [70, 104, 144, 62] });
  ctx.save();
  ctx.clip(body);
  for (let y = 108; y < 168; y += 6)
    for (let x = 70 + ((y / 6) % 2) * 4; x < 216; x += 8) {
      ctx.strokeStyle = SCALE_HI;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  ctx.globalAlpha = 1;
  wash(ctx, closedCurve([[84, 154], [120, 160], [176, 158], [204, 148], [176, 168], [110, 170]]), BELLY, { alpha: 0.8, edge: 0.3, soft: 1 });
  ctx.restore();
  // A foreleg gripping the edge of the rock, its talons over it.
  const leg = taper(
    [
      [104, 146],
      [96, 160],
      [90, 172],
    ],
    20,
    12,
  );
  wash(ctx, leg, SCALE, { alpha: 1, edge: 0.4, light: 0.35 });
  for (const dx of [-8, -2, 4]) wash(ctx, poly([[88 + dx, 172], [90 + dx, 172], [86 + dx, 182]]), "#d9d2c0", { alpha: 1, edge: 0.3, soft: 0 });
  // The near wing, folded: the arm up to the wrist and its thumb claw, the fingers back along the body, the membrane between.
  const wrist: [number, number] = [146, 34];
  const tips: [number, number][] = [
    [234, 92],
    [228, 116],
    [204, 134],
    [170, 136],
  ];
  const mem = wing([112, 116], wrist, tips, [126, 128]);
  wash(ctx, mem, MEMBRANE, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [110, 34, 126, 102] });
  ctx.save();
  ctx.clip(mem);
  for (const [x, y] of tips) {
    const vg = ctx.createLinearGradient(wrist[0], wrist[1], x, y);
    vg.addColorStop(0, "rgba(255,120,80,0.18)");
    vg.addColorStop(1, "rgba(20,8,8,0.25)");
    ctx.strokeStyle = vg;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(wrist[0], wrist[1]);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
  line(ctx, curve(112, 116, wrist[0], wrist[1], -6), SCALE, 7, 1);
  line(ctx, curve(112, 116, wrist[0], wrist[1], -6), SCALE_HI, 1.4, 0.7);
  for (const [x, y] of tips) line(ctx, curve(wrist[0], wrist[1], x, y, 3), "#3a2628", 2.2, 1);
  wash(ctx, poly([[wrist[0] - 2, wrist[1] + 2], [wrist[0] - 4, wrist[1] - 12], [wrist[0] + 4, wrist[1] - 2]]), "#d9d2c0", { alpha: 1, edge: 0.3, soft: 0 });
  // Spines down the back, from behind the head to the tail.
  for (let k = 0; k < 7; k++) {
    const x = 98 + k * 4;
    const y = 108 - k * 0.6;
    wash(ctx, poly([[x - 3, y + 4], [x - 1, y - 6], [x + 3, y + 4]]), shade(SCALE, -0.15), { alpha: 1, edge: 0.3, soft: 0 });
  }
  // The neck, up from the shoulder and round, and the head resting raised, looking out.
  const neck = taper(
    [
      [96, 126],
      [72, 112],
      [58, 94],
      [54, 76],
      [60, 64],
    ],
    30,
    16,
  );
  wash(ctx, neck, SCALE, { alpha: 1, edge: 0.4, light: 0.35, grainAmt: 0.3 });
  ctx.save();
  ctx.clip(neck);
  wash(ctx, closedCurve([[86, 130], [66, 116], [54, 96], [52, 78], [60, 82], [70, 104], [90, 120]]), BELLY, { alpha: 0.85, edge: 0.3, soft: 1 });
  for (let y = 70; y < 128; y += 6) line(ctx, curve(46, y, 96, y + 4, 0), shade(BELLY, -0.25), 0.8, 0.5);
  ctx.restore();
  for (let k = 0; k < 6; k++) {
    const t = k / 5;
    const x = 74 + (1 - t) * 20 - t * 10;
    const y = 112 - t * 46;
    wash(ctx, poly([[x + 2, y - 2], [x + 10, y - 8], [x + 6, y + 2]]), shade(SCALE, -0.15), { alpha: 1, edge: 0.3, soft: 0 });
  }
  ctx.save();
  ctx.translate(46, 66);
  ctx.scale(1.35, 1.35);
  ctx.translate(-46, -66);
  const head = closedCurve([
    [62, 74],
    [58, 58],
    [48, 52],
    [30, 54],
    [14, 60],
    [12, 66],
    [26, 70],
    [44, 76],
  ]);
  wash(ctx, head, SCALE, { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.3, box: [12, 50, 52, 28] });
  // The jaw line, horns swept back, a brow ridge over the ember of its eye.
  line(ctx, curve(14, 65, 46, 73, 2), "#1a1214", 1.2, 0.8);
  for (const [x0, y0, x1, y1] of [
    [54, 56, 78, 40],
    [48, 54, 66, 36],
  ] as const) {
    line(ctx, curve(x0, y0, x1, y1, -4), "#d9d2c0", 3.4, 1);
    line(ctx, curve(x0, y0, x1, y1, -4), "#8a8070", 1, 0.6);
  }
  wash(ctx, poly([[34, 55], [46, 52], [44, 57]]), shade(SCALE, -0.2), { alpha: 1, edge: 0.3, soft: 0 });
  wash(ctx, ellipse(40, 58.5, 2.6, 1.5), "#ffb347", { alpha: 1, edge: 0.3, soft: 0 });
  glow(ctx, 40, 58.5, 8, "#ff9a3a", 0.55);
  wash(ctx, ellipse(16, 61, 1.4, 1), "#120c0e", { alpha: 1, edge: 0, soft: 0 });
  ctx.restore();
  // Smoke curling up from the nostrils.
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    const x = 6 - Math.sin(t * 3.2) * 6 + t * 8;
    const y = 52 - t * 48;
    wash(ctx, blob(r, x, y, 4 + t * 7, 3 + t * 5, 0.3), "#9a9592", { alpha: 0.32 * (1 - t * 0.7), edge: 0, soft: 4, grainAmt: 0 });
  }
  // The glint of scales, and the heat of it.
  speckle(ctx, r, 60, 100, 160, 70, 40, ["#7a5a5e", "#a0444a"], [0.4, 1], 0.5);
});
/** Where the dragon's nostrils are, for live smoke (from its anchor). */
export const DRAGON_SMOKE = { dx: 8 - 135, dy: 58 - 214 };
