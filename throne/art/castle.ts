/*
 * Winterfell's stone, in Bloom's watercolor hand: grey granite laid in courses, crenellations
 * along the tops, arrow slits and warm-lit windows, oak doors bound in iron, the direwolf on long
 * banners. The Great Keep, the Great Hall, the curtain wall, round towers, the gatehouse, the
 * forge, the maester's turret and the glass gardens' end. Snow settles on every top (the game's
 * winter finish does that), and icicles hang from the ledges.
 */
import { between, pick, rng, shade } from "../../bloom/engine/core";
import { blob, closedCurve, curve, ellipse, glow, line, poly, rect, shadow, speckle, wash, type Ctx } from "../../bloom/engine/paint";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { flames } from "../../bloom/art/hearth";
import { drawSigil, type Colors } from "./garb";

export const STARK: Colors = { field: "#e9e6df", charge: "#6f757d", sigil: "wolf" };

const GRANITE = ["#a9a7a0", "#b6b3ab", "#9e9c95", "#afaca4", "#bcb9b1", "#a3a199"];
const MORTAR = "#8b8983";
const SLATE = "#5d6470";
const SLATE_DEEP = "#454b55";
const OAK = "#6a4a33";
const OAK_DEEP = "#4b3424";
const IRON = "#3c3c3e";
const GLASS_LIT = "#f6cf7e";

/**
 * What a castle is built of, and how the weather has had at it: the stone and its mortar, the
 * dressed stone of the trims, the roofs, what grows on it, whether icicles hang from it. Winterfell's
 * grey granite is the first (GRANITE_STONE); the south's stones are in realm.ts.
 */
export type Palette = {
  key: string;
  stones: readonly string[];
  mortar: string;
  /** The dark of a slit, a passage. */
  dark: string;
  /** Dressed stone: string courses, a window's frame and sill, a corbelled ring, a door's arch and steps. */
  course: string;
  frame: string;
  sill: string;
  corbel: string;
  arch: string;
  step: string;
  /** The top of a wall-walk, and a chimney's cap. */
  walk: string;
  cap: string;
  /** A gable's plaster and its timbers. */
  plaster: string;
  timber: string;
  door: string;
  roof: string;
  roofDeep: string;
  roofKind: "slate" | "tile" | "copper";
  /** A dome's color (Sunspear's are gilded). */
  dome?: string;
  pennant: string;
  moss: readonly string[];
  /** Shade, as "r,g,b": what the stone darkens toward in its own shadow. */
  dim: string;
  ice: boolean;
  /** Laid in courses, black and fused without a joint (Dragonstone), or rendered in plaster with the stone showing through. */
  finish: "courses" | "fused" | "plaster";
  merlon: "square" | "fin" | "round";
  /** What caps a keep's corner turrets. */
  turret: "merlons" | "cone" | "dome";
  /** Salt and weed about the foot (Pyke), or roses climbing (Highgarden). */
  stains?: "salt";
  climb?: "rose";
  /** The house whose banners hang on it, unless they're named. */
  banner: Colors;
  /** How deep snow settles on it (some stone never sees snow). */
  snow: number;
};

export const GRANITE_STONE: Palette = {
  key: "granite",
  stones: GRANITE,
  mortar: MORTAR,
  dark: "#24272c",
  course: "#c1bdb3",
  frame: "#c8c4bb",
  sill: "#bdb8ae",
  corbel: "#bdb9b0",
  arch: "#b4b0a7",
  step: "#a9a59c",
  walk: "#8f8d87",
  cap: "#8f8c86",
  plaster: "#cfc6b4",
  timber: OAK_DEEP,
  door: OAK,
  roof: SLATE,
  roofDeep: SLATE_DEEP,
  roofKind: "slate",
  pennant: "#e9e6df",
  moss: ["#6f7a5c", "#7d8a66", "#5e6a4e", "#8a8f7d"],
  dim: "30,34,40",
  ice: true,
  finish: "courses",
  merlon: "square",
  turret: "merlons",
  banner: STARK,
  snow: 1,
};
const GP = GRANITE_STONE;
/** A sprite's key, kept as it always was for granite and marked with the stone for the rest. */
const keyed = (base: string, p: Palette) => (p.key === "granite" ? base : `${base}-${p.key}`);
const colorKey = (c: Colors) => `${c.field}${c.charge}${c.sigil}`;

/** Stone in courses, each stone a little different: a face `w` by `h` from (x, y). */
export function granite(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, o: { course?: number; long?: number; tint?: number; radius?: number; rough?: boolean; p?: Palette } = {}) {
  const { course = 13, long = 26, tint = 0, radius = 2, p = GP } = o;
  if (p.finish === "plaster") {
    render(ctx, r, x, y, w, h, tint, radius, p);
    return;
  }
  const fused = p.finish === "fused";
  wash(ctx, rect(x, y, w, h, radius), shade(p.mortar, tint), { alpha: 1, edge: fused ? 0.2 : 0.35, grainAmt: 0.3, soft: 0.4 });
  const rows = Math.max(1, Math.round(h / course));
  const rh = h / rows;
  for (let j = 0; j < rows; j++) {
    const end = x + w - 0.8;
    let cx = x + 0.8;
    let first = true;
    while (cx < end - 3) {
      let sw = between(r, long * 0.7, long * 1.45);
      if (first && j % 2) sw *= 0.5;
      first = false;
      if (end - (cx + sw) < long * 0.4) sw = end - cx;
      const col = shade(pick(r, p.stones), tint + between(r, -0.035, 0.035));
      if (fused) wash(ctx, rect(cx - 0.6, y + j * rh, sw + 0.6, rh + 0.4, 4), col, { alpha: 0.9, edge: 0.08, light: 0.2, grainAmt: 0.2, soft: 1.6, box: [cx, y + j * rh, sw, rh] });
      else wash(ctx, rect(cx, y + j * rh + 0.8, sw - 1.4, rh - 1.6, o.rough ? 3.5 : 2.2), col, { alpha: 1, edge: 0.36, light: 0.22, grainAmt: 0.34, soft: 0.2, box: [cx, y + j * rh, sw, rh] });
      cx += sw;
    }
  }
  if (fused) sheen(ctx, r, x, y, w, h, radius);
  // Damp and shadow toward the foot, a little light up top.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "rgba(255,255,255,0.08)");
  g.addColorStop(0.7, p.key === "granite" ? "rgba(40,44,50,0)" : `rgba(${p.dim},0)`);
  g.addColorStop(1, p.key === "granite" ? "rgba(40,44,50,0.22)" : `rgba(${p.dim},0.22)`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** Dragonstone's black stone: poured and fused, no joint in it, glassy where the light catches it. */
function sheen(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, radius: number) {
  ctx.save();
  ctx.clip(rect(x, y, w, h, radius));
  // Lobes where it ran and set, a little lighter or darker than the rest.
  const lobes = Math.max(2, Math.round((w * h) / 2600));
  for (let i = 0; i < lobes; i++) {
    const cx = between(r, x, x + w);
    const cy = between(r, y, y + h);
    wash(ctx, blob(r, cx, cy, between(r, 12, 34), between(r, 9, 22), 0.25), r() < 0.5 ? "#45434b" : "#1e1d22", { alpha: 0.35, edge: 0, soft: 6, grainAmt: 0 });
  }
  // Long glassy runs, where it flowed down as it cooled.
  const runs = Math.max(2, Math.round(w / 18));
  for (let i = 0; i < runs; i++) {
    const sx = between(r, x + 2, x + w - 2);
    const sy = between(r, y, y + h * 0.6);
    const len = between(r, h * 0.2, h * 0.6);
    line(ctx, curve(sx, sy, sx + between(r, -6, 6), sy + len, between(r, -4, 4)), "#8c8a98", between(r, 0.6, 1.6), between(r, 0.18, 0.4));
  }
  speckle(ctx, r, x, y, w, h, Math.round((w * h) / 260), ["#9a98a8", "#6d6b7a", "#b23a2a"], [0.3, 0.9], 0.45);
  ctx.restore();
}

/** Sunspear's walls: sandstone under a render of ochre plaster, sun-faded, fallen away here and there. */
function render(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, tint: number, radius: number, p: Palette) {
  const face = rect(x, y, w, h, radius);
  wash(ctx, face, shade(p.plaster, tint), { alpha: 1, edge: 0.3, light: 0.18, grainAmt: 0.32, soft: 0.4, box: [x, y, w, h] });
  ctx.save();
  ctx.clip(face);
  // Sun-faded patches and damp ones, soft.
  const n = Math.max(2, Math.round((w * h) / 1800));
  for (let i = 0; i < n; i++) wash(ctx, blob(r, between(r, x, x + w), between(r, y, y + h), between(r, 10, 30), between(r, 8, 20), 0.3), r() < 0.6 ? shade(p.plaster, 0.12 + tint) : shade(p.plaster, -0.1 + tint), { alpha: 0.35, edge: 0, soft: 5, grainAmt: 0 });
  // Where the render has fallen away: the sandstone courses behind it.
  const holes = Math.max(0, Math.round((w * h) / 5200));
  for (let i = 0; i < holes; i++) {
    const hx = between(r, x + 6, x + w - 30);
    const hy = between(r, y + 6, y + h - 22);
    const hw = between(r, 16, 30);
    const hh = between(r, 10, 18);
    const hole = blob(r, hx + hw / 2, hy + hh / 2, hw / 2, hh / 2, 0.3);
    wash(ctx, hole, p.mortar, { alpha: 1, edge: 0.4, soft: 0 });
    ctx.save();
    ctx.clip(hole);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) wash(ctx, rect(hx + k * 12 - (j % 2) * 6, hy + j * 7, 11, 6, 1.4), shade(pick(r, p.stones), tint), { alpha: 1, edge: 0.3, light: 0.2, soft: 0 });
    ctx.restore();
  }
  // Hairline cracks.
  for (let i = 0; i < Math.round(w / 70); i++) {
    const cx = between(r, x + 4, x + w - 4);
    const cy = between(r, y + 4, y + h * 0.7);
    line(ctx, curve(cx, cy, cx + between(r, -8, 8), cy + between(r, 8, 22), between(r, -3, 3)), shade(p.plaster, -0.28), 0.6, 0.5);
  }
  // Dust toward the foot.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "rgba(255,250,235,0.1)");
  g.addColorStop(0.7, `rgba(${p.dim},0)`);
  g.addColorStop(1, `rgba(${p.dim},0.2)`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** Crenellations along a wall top at `y`: merlons `mw` wide with gaps of `gap`, `h` tall. */
export function merlons(ctx: Ctx, r: () => number, x: number, y: number, w: number, o: { h?: number; mw?: number; gap?: number; tint?: number; p?: Palette } = {}) {
  const { h = 20, mw = 22, gap = 13, tint = 0, p = GP } = o;
  // The wall-walk's parapet line under them.
  wash(ctx, rect(x - 3, y - 4, w + 6, 9, 2), p.finish === "plaster" ? shade(p.plaster, tint - 0.06) : shade(p.stones[2]!, tint - 0.06), { alpha: 1, edge: 0.4, light: 0.25 });
  const n = Math.max(1, Math.floor((w + gap) / (mw + gap)));
  const used = n * mw + (n - 1) * gap;
  let mx = x + (w - used) / 2;
  for (let i = 0; i < n; i++) {
    if (p.merlon === "fin") fin(ctx, r, mx, y - 3, mw, h, tint, p);
    else if (p.merlon === "round") {
      const top = y - h - 3;
      const m = new Path2D();
      m.moveTo(mx, y - 3);
      m.lineTo(mx, top + mw / 2);
      m.arc(mx + mw / 2, top + mw / 2, mw / 2, Math.PI, 0);
      m.lineTo(mx + mw, y - 3);
      m.closePath();
      wash(ctx, m, shade(p.plaster, tint + 0.03), { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.3, box: [mx, top, mw, h] });
    } else granite(ctx, r, mx, y - h - 3, mw, h, { course: h / 2, long: mw * 0.9, tint: tint + 0.02, p });
    mx += mw + gap;
  }
}

/** A dragon's fin along a wall top (Dragonstone's crests): a curved spike of black stone. */
function fin(ctx: Ctx, r: () => number, x: number, foot: number, w: number, h: number, tint: number, p: Palette) {
  const lean = between(r, 0.2, 0.45) * w;
  const tip: [number, number] = [x + w * 0.5 + lean, foot - h * 1.35];
  const f = new Path2D();
  f.moveTo(x, foot);
  f.quadraticCurveTo(x + w * 0.1, foot - h * 0.7, tip[0], tip[1]);
  f.quadraticCurveTo(x + w * 0.78, foot - h * 0.55, x + w, foot);
  f.closePath();
  wash(ctx, f, shade(p.stones[3]!, tint + 0.02), { alpha: 1, edge: 0.3, light: 0.35, grainAmt: 0.25, box: [x, tip[1], w, h * 1.4] });
  line(ctx, curve(x + w * 0.22, foot - h * 0.3, tip[0] - 1, tip[1] + 3, -2), "#7d7b88", 0.9, 0.55);
}

/** A narrow arrow slit. */
export function slit(ctx: Ctx, x: number, y: number, h: number, p: Palette = GP) {
  wash(ctx, rect(x - 4, y - 3, 8, h + 6, 2), p.finish === "plaster" ? shade(p.plaster, -0.08) : shade(p.stones[1]!, -0.08), { alpha: 1, edge: 0.4, light: 0.3 });
  wash(ctx, rect(x - 1.6, y, 3.2, h, 1.2), p.dark, { alpha: 1, edge: 0.2 });
}

/** A window in the stone, its glass leaded, warm with firelight within (or dark), arched or square. */
export function stoneWindow(ctx: Ctx, x: number, y: number, w: number, h: number, o: { arch?: boolean; lit?: boolean; bars?: number; p?: Palette } = {}) {
  const { arch = true, lit = true, bars = 2, p = GP } = o;
  const frame = new Path2D();
  frame.moveTo(x - 5, y + h + 4);
  frame.lineTo(x - 5, y + (arch ? w / 2 : 0) - 2);
  if (arch) frame.arc(x + w / 2, y + w / 2 - 2, w / 2 + 5, Math.PI, 0);
  else frame.lineTo(x + w + 5, y - 5);
  frame.lineTo(x + w + 5, y + h + 4);
  frame.closePath();
  wash(ctx, frame, p.frame, { alpha: 1, edge: 0.4, light: 0.35 });
  const glass = new Path2D();
  glass.moveTo(x, y + h);
  glass.lineTo(x, y + (arch ? w / 2 : 0));
  if (arch) glass.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  else glass.lineTo(x + w, y);
  glass.lineTo(x + w, y + h);
  glass.closePath();
  wash(ctx, glass, lit ? GLASS_LIT : "#3a4049", { alpha: 1, edge: 0.3, soft: 0.2 });
  if (lit) {
    ctx.save();
    ctx.clip(glass);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(255,240,190,0.7)");
    g.addColorStop(1, "rgba(214,120,50,0.45)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y - 2, w, h + 4);
    ctx.restore();
  }
  // Leading: diamonds, and the mullion and transom.
  ctx.save();
  ctx.clip(glass);
  ctx.strokeStyle = lit ? "rgba(90,60,30,0.55)" : "rgba(20,22,26,0.6)";
  ctx.lineWidth = 0.7;
  for (let d = -h; d < w + h; d += 6) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d + h, y + h);
    ctx.moveTo(x + d + h, y);
    ctx.lineTo(x + d, y + h);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 1; i < bars; i++) line(ctx, curve(x + (w * i) / bars, y + 2, x + (w * i) / bars, y + h, 0), "#5b544b", 1.4, 0.9);
  line(ctx, curve(x, y + h * 0.55, x + w, y + h * 0.55, 0), "#5b544b", 1.2, 0.85);
  // The sill, with its shadow.
  wash(ctx, rect(x - 7, y + h + 2, w + 14, 6, 2), p.sill, { alpha: 1, edge: 0.45, light: 0.3 });
}

/** A long hanging banner, its sigil large, swallow-tailed at the foot, on a little iron rod. */
export function banner(ctx: Ctx, x: number, y: number, w: number, h: number, c: Colors, sway = 0) {
  line(ctx, curve(x - 4, y, x + w + 4, y, 0), IRON, 2.2, 1);
  const p = new Path2D();
  p.moveTo(x, y);
  p.lineTo(x + w, y);
  p.quadraticCurveTo(x + w + sway, y + h * 0.5, x + w + sway * 1.4, y + h);
  p.lineTo(x + w / 2 + sway * 1.2, y + h - w * 0.42);
  p.lineTo(x + sway * 1.4, y + h);
  p.quadraticCurveTo(x + sway, y + h * 0.5, x, y);
  p.closePath();
  wash(ctx, p, c.field, { alpha: 1, edge: 0.42, light: 0.3, grainAmt: 0.22 });
  ctx.save();
  ctx.clip(p);
  // Folds.
  for (const k of [0.25, 0.6, 0.85]) line(ctx, curve(x + w * k, y + 4, x + w * k + sway, y + h - 4, sway * 0.2), shade(c.field, -0.16), 1.4, 0.5);
  ctx.restore();
  // A border.
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = shade(c.charge, 0.1);
  ctx.lineWidth = 1.2;
  ctx.stroke(p);
  ctx.restore();
  if (c.sigil !== "none") drawSigil(ctx, c.sigil, x + w / 2 + sway * 0.5, y + h * 0.4, c.charge, w / 9);
}

/** Great oak doors, bound in iron, in a round-arched stone doorway; foot at `foot`, centered on `cx`. */
export function oakDoors(ctx: Ctx, r: () => number, cx: number, foot: number, w: number, h: number, o: { pair?: boolean; open?: boolean; p?: Palette } = {}) {
  const p = o.p ?? GP;
  const deep = p.key === "granite" ? OAK_DEEP : shade(p.door, -0.3);
  const x = cx - w / 2;
  const top = foot - h;
  // The arch's voussoirs.
  const arch = new Path2D();
  arch.moveTo(x - 14, foot);
  arch.lineTo(x - 14, top + w / 2);
  arch.arc(cx, top + w / 2, w / 2 + 14, Math.PI, 0);
  arch.lineTo(x + w + 14, foot);
  arch.closePath();
  wash(ctx, arch, p.finish === "plaster" ? shade(p.plaster, -0.04) : p.arch, { alpha: 1, edge: 0.45, light: 0.3 });
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    line(ctx, curve(cx + Math.cos(a) * (w / 2 + 1), top + w / 2 + Math.sin(a) * (w / 2 + 1), cx + Math.cos(a) * (w / 2 + 13), top + w / 2 + Math.sin(a) * (w / 2 + 13), 0), p.mortar, 1, 0.6);
  }
  const door = new Path2D();
  door.moveTo(x, foot);
  door.lineTo(x, top + w / 2);
  door.arc(cx, top + w / 2, w / 2, Math.PI, 0);
  door.lineTo(x + w, foot);
  door.closePath();
  if (o.open) {
    wash(ctx, door, "#2b2622", { alpha: 1, edge: 0.3 });
    glow(ctx, cx, foot - h * 0.3, w * 0.6, "#ffb45a", 0.3);
    return;
  }
  wash(ctx, door, p.door, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
  ctx.save();
  ctx.clip(door);
  // Planks.
  for (let px = x + 7; px < x + w; px += 7) line(ctx, curve(px, top, px, foot, 0), deep, 0.9, 0.6);
  // Iron straps with studs.
  for (const sy of [top + h * 0.3, top + h * 0.62, foot - 10]) {
    wash(ctx, rect(x - 2, sy, w + 4, 4.5, 1), IRON, { alpha: 1, edge: 0.3, light: 0.3 });
    ctx.fillStyle = "#77767a";
    for (let sx = x + 3; sx < x + w; sx += 6) {
      ctx.beginPath();
      ctx.arc(sx, sy + 2.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (o.pair !== false) line(ctx, curve(cx, top + 2, cx, foot, 0), deep, 1.6, 0.9);
  // Ring handles.
  for (const s of o.pair !== false ? [-1, 1] : [1]) {
    ctx.strokeStyle = "#2c2b2d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + s * 7, foot - h * 0.45, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Worn steps.
  wash(ctx, rect(x - 18, foot - 2, w + 36, 8, 2), p.step, { alpha: 1, edge: 0.4, light: 0.3 });
  void r;
}

/** Icicles hanging from a ledge. */
export function icicles(ctx: Ctx, r: () => number, x0: number, x1: number, y: number, n = 6) {
  for (let i = 0; i < n; i++) {
    const x = between(r, x0, x1);
    const len = between(r, 4, 13);
    const p = poly([
      [x - 1.4, y],
      [x + 1.4, y],
      [x, y + len],
    ]);
    wash(ctx, p, "#e9f2f7", { alpha: 0.95, edge: 0.4, soft: 0 });
  }
}

/** Moss and lichen about the foot of stone. */
function grime(ctx: Ctx, r: () => number, x: number, y: number, w: number, p: Palette = GP) {
  speckle(ctx, r, x, y - 14, w, 14, Math.round(w / 3), p.moss, [0.6, 1.8], 0.45);
  if (p.stains !== "salt") return;
  // Pyke: the sea's own tidemark. Wet dark stone at the foot, weed hanging in it, salt crusted over.
  ctx.save();
  const g = ctx.createLinearGradient(0, y - 46, 0, y);
  g.addColorStop(0, "rgba(20,30,28,0)");
  g.addColorStop(1, "rgba(20,30,28,0.38)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y - 46, w, 46);
  ctx.restore();
  for (let i = 0; i < Math.round(w / 9); i++) {
    const sx = between(r, x + 2, x + w - 2);
    line(ctx, curve(sx, y - between(r, 26, 44), sx + between(r, -2, 2), y - 2, between(r, -2, 2)), pick(r, ["#3f4a2c", "#4f5a34", "#2f3a26"]), between(r, 1.2, 2.6), 0.7);
  }
  speckle(ctx, r, x, y - 60, w, 26, Math.round(w / 2), ["#e8ece6", "#d6dcd4", "#f4f6f2"], [0.4, 1.3], 0.6);
}

/** Roses climbing stone (Highgarden): a thorny stem up from the foot, leaves, the flowers open. */
function climbingRose(ctx: Ctx, r: () => number, x: number, foot: number, top: number) {
  let px = x;
  let py = foot;
  const stem = new Path2D();
  stem.moveTo(px, py);
  while (py > top) {
    const ny = py - between(r, 14, 22);
    const nx = px + between(r, -9, 9);
    stem.quadraticCurveTo(px + between(r, -8, 8), (py + ny) / 2, nx, ny);
    px = nx;
    py = ny;
  }
  line(ctx, stem, "#4d5f38", 1.6, 0.9);
  for (let y = foot - 6; y > top; y -= between(r, 6, 10)) {
    const lx = x + between(r, -12, 12);
    wash(ctx, ellipse(lx, y, 3.4, 2.2), pick(r, ["#56713f", "#668449", "#48603a"]), { alpha: 0.9, edge: 0.3, soft: 0 });
  }
  for (let i = 0; i < 9; i++) {
    const fx = x + between(r, -12, 12);
    const fy = between(r, top, foot - 10);
    wash(ctx, ellipse(fx, fy, 3.4, 3), pick(r, ["#c8474f", "#d9606a", "#b8323e", "#e9a0a8"]), { alpha: 1, edge: 0.4, light: 0.4, soft: 0 });
    wash(ctx, ellipse(fx - 0.6, fy - 0.6, 1.3, 1.1), "#f2c9cc", { alpha: 0.7, edge: 0, soft: 0 });
  }
}

const spr = (key: string, w: number, h: number, ax: number, ay: number, draw: (ctx: Ctx) => void, extra: Partial<SpriteDef> = {}): SpriteDef => ({ key, w, h, ax, ay, draw, ...extra });

// ---------------------------------------------------------------------------
// Roofs, cones and domes

/** A roof face laid the stone's way: barrel tiles in runs, or copper gone green in standing seams (slate is laid where it's used). */
function roofFace(ctx: Ctx, r: () => number, face: Path2D, p: Palette, box: readonly [number, number, number, number]) {
  const [bx, by, bw, bh] = box;
  wash(ctx, face, p.roof, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3 });
  ctx.save();
  ctx.clip(face);
  if (p.roofKind === "tile") {
    // Barrel tiles: runs from the ridge down, each catching the light on its left, a dark channel between.
    for (let x = bx - 6; x < bx + bw + 6; x += 11) {
      wash(ctx, rect(x, by - 2, 9, bh + 6, 4), shade(p.roof, between(r, -0.06, 0.08)), { alpha: 0.95, edge: 0.25, light: 0.35, soft: 0, grainAmt: 0.25, box: [x, by, 9, bh] });
      line(ctx, curve(x + 10, by - 2, x + 10, by + bh + 4, 0), p.roofDeep, 1.2, 0.55);
    }
    for (let y = by + 12; y < by + bh; y += 12) line(ctx, curve(bx - 6, y, bx + bw + 6, y, 0), shade(p.roofDeep, -0.1), 0.8, 0.35);
  } else {
    // Copper, long gone green: standing seams, streaked where the rain runs.
    for (let i = 0; i < 16; i++) wash(ctx, blob(r, between(r, bx, bx + bw), between(r, by, by + bh), between(r, 14, 40), between(r, 6, 14), 0.3), r() < 0.5 ? shade(p.roof, 0.14) : shade(p.roof, -0.1), { alpha: 0.35, edge: 0, soft: 5, grainAmt: 0 });
    for (let x = bx - 4; x < bx + bw + 4; x += 14) line(ctx, curve(x, by - 2, x, by + bh + 4, 0), shade(p.roof, 0.24), 1.1, 0.6);
    for (let i = 0; i < Math.round(bw / 10); i++) {
      const sx = between(r, bx, bx + bw);
      line(ctx, curve(sx, by + between(r, 0, bh * 0.4), sx, by + bh, 0), shade(p.roof, 0.3), 0.7, 0.3);
    }
  }
  ctx.restore();
}

/** A cone of roof from (L..R at `base`) to an apex: slates in rings, tiles in scalloped rows, or green copper seams. */
function cone(ctx: Ctx, r: () => number, L: number, R: number, base: number, apex: number, p: Palette) {
  const cx = (L + R) / 2;
  const c = poly([
    [L, base],
    [cx, apex],
    [R, base],
  ]);
  wash(ctx, c, p.roof, { alpha: 1, edge: 0.4, light: 0.25 });
  ctx.save();
  ctx.clip(c);
  if (p.roofKind === "slate") for (let y = apex + 8; y < base + 6; y += 8) line(ctx, curve(L, y + 4, R, y + 4, 4), p.roofDeep, 0.8, 0.5);
  else if (p.roofKind === "tile") {
    for (let y = apex + 8; y < base + 6; y += 7) {
      const half = ((y - apex) / (base - apex)) * ((R - L) / 2);
      for (let x = cx - half; x < cx + half; x += 7) {
        ctx.strokeStyle = shade(p.roofDeep, between(r, -0.1, 0.05));
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(x + 3.5, y, 3.5, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else {
    for (let k = -4; k <= 4; k++) line(ctx, curve(cx, apex, cx + (k / 4) * ((R - L) / 2), base, 0), shade(p.roof, 0.24), 1, 0.55);
    for (let i = 0; i < 8; i++) wash(ctx, blob(r, between(r, L, R), between(r, apex + 20, base), between(r, 6, 14), between(r, 4, 8), 0.3), shade(p.roof, between(r, -0.12, 0.16)), { alpha: 0.35, edge: 0, soft: 3, grainAmt: 0 });
  }
  // Shade on the right side of it (Winterfell's cones were always painted without).
  if (p.key === "granite") {
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(L, 0, R, 0);
  g.addColorStop(0, "rgba(255,255,255,0.12)");
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(${p.dim},0.3)`);
  ctx.fillStyle = g;
  ctx.fillRect(L, apex, R - L, base - apex);
  ctx.restore();
}

/** A dome from (cx - rx .. cx + rx at `base`), `h` high: ribbed, lit from the left, a finial on top. */
function dome(ctx: Ctx, r: () => number, cx: number, base: number, rx: number, h: number, p: Palette) {
  const col = p.dome ?? p.roof;
  const d = new Path2D();
  d.moveTo(cx - rx, base);
  d.bezierCurveTo(cx - rx, base - h * 0.75, cx - rx * 0.4, base - h, cx, base - h);
  d.bezierCurveTo(cx + rx * 0.4, base - h, cx + rx, base - h * 0.75, cx + rx, base);
  d.closePath();
  wash(ctx, d, col, { alpha: 1, edge: 0.4, light: 0.45, grainAmt: 0.25, box: [cx - rx, base - h, rx * 2, h] });
  ctx.save();
  ctx.clip(d);
  for (let k = -3; k <= 3; k++) {
    const bx = cx + (k / 3.4) * rx;
    line(ctx, curve(cx, base - h, bx, base, k * rx * 0.12), shade(col, -0.22), 0.9, 0.5);
  }
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, "rgba(255,250,230,0.25)");
  g.addColorStop(0.45, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(${p.dim},0.32)`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx, base - h, rx * 2, h);
  speckle(ctx, r, cx - rx, base - h, rx * 2, h, Math.round(rx), [shade(col, 0.3), shade(col, -0.2)], [0.3, 0.9], 0.4);
  ctx.restore();
  // A ring at its foot, the finial at its top.
  wash(ctx, rect(cx - rx - 3, base - 4, rx * 2 + 6, 7, 3), p.finish === "plaster" ? shade(p.plaster, -0.04) : p.corbel, { alpha: 1, edge: 0.4, light: 0.3 });
  line(ctx, curve(cx, base - h - 1, cx, base - h - 16, 0), "#b08a3a", 1.6, 1);
  wash(ctx, ellipse(cx, base - h - 6, 3, 3), "#e0bb5a", { alpha: 1, edge: 0.4, light: 0.5 });
  wash(ctx, ellipse(cx, base - h - 16, 1.8, 1.8), "#e0bb5a", { alpha: 1, edge: 0.3, light: 0.5 });
}

/** A little pointed roof on a corner turret `w` wide at `top`, with a pennant. */
function turretCone(ctx: Ctx, r: () => number, x: number, top: number, w: number, p: Palette) {
  wash(ctx, rect(x - 6, top - 8, w + 12, 11, 4), p.corbel, { alpha: 1, edge: 0.4, light: 0.3 });
  cone(ctx, r, x - 10, x + w + 10, top - 4, top - 72, p);
  const cx = x + w / 2;
  line(ctx, curve(cx, top - 72, cx, top - 88, 0), IRON, 1.5, 1);
  wash(ctx, poly([[cx, top - 88], [cx + 15, top - 84], [cx, top - 80]]), p.pennant, { alpha: 1, edge: 0.4 });
}

/** Roses up the face of it, if it's a stone roses grow on. */
function roses(ctx: Ctx, p: Palette, seed: number, foot: number, spots: readonly (readonly [number, number])[]) {
  if (p.climb !== "rose") return;
  const r = rng(9070 + seed);
  for (const [x, up] of spots) climbingRose(ctx, r, x, foot, foot - up);
}

// ---------------------------------------------------------------------------
// The Great Keep

function keepSprite(p: Palette, c: Colors, seed: number, key: string): SpriteDef {
  return spr(
    key,
    440,
    500,
    220,
    484,
    (ctx) => {
      const r = rng(9001 + seed * 131);
      const foot = 484;
      shadow(ctx, 220, foot + 2, 210, 16, 0.3);
      // The main block.
      granite(ctx, r, 40, 150, 360, foot - 150, { course: 16, long: 32, p });
      // Corner turrets, standing proud and higher.
      for (const tx of [14, 356]) {
        granite(ctx, r, tx, 92, 70, foot - 92, { course: 16, long: 24, tint: 0.04, p });
        if (p.turret === "cone") turretCone(ctx, r, tx, 92, 70, p);
        else if (p.turret === "dome") dome(ctx, r, tx + 35, 90, 39, 46, p);
        else merlons(ctx, r, tx, 92, 70, { h: 18, mw: 16, gap: 11, tint: 0.04, p });
        slit(ctx, tx + 35, 150, 30, p);
        slit(ctx, tx + 35, 250, 30, p);
        slit(ctx, tx + 35, 350, 26, p);
        // Their own shade on the main block beside them.
        const sx = tx === 14 ? 84 : 356;
        const g = ctx.createLinearGradient(sx, 0, sx + (tx === 14 ? 26 : -26), 0);
        g.addColorStop(0, `rgba(${p.dim},0.28)`);
        g.addColorStop(1, `rgba(${p.dim},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(Math.min(sx, sx + (tx === 14 ? 26 : -26)), 150, 26, foot - 150);
      }
      merlons(ctx, r, 84, 150, 272, { h: 20, mw: 22, gap: 14, p });
      // A string course.
      for (const y of [250, 360]) wash(ctx, rect(84, y, 272, 7, 2), p.finish === "plaster" ? shade(p.plaster, 0.08) : p.course, { alpha: 1, edge: 0.4, light: 0.3 });
      // Windows: the lord's solar up high, lit; slits below.
      for (const wx of [112, 202, 292]) stoneWindow(ctx, wx, 176, 36, 52, { lit: true, p });
      for (const wx of [122, 302]) stoneWindow(ctx, wx, 282, 26, 44, { lit: wx === 122, p });
      // The banners either side of the door.
      banner(ctx, 106, 278, 38, 150, c, 1.5);
      banner(ctx, 296, 278, 38, 150, c, -1.5);
      // The great door.
      oakDoors(ctx, r, 220, foot - 4, 68, 104, { p });
      roses(ctx, p, seed, foot - 4, [
        [58, 150],
        [92, 90],
        [352, 110],
        [384, 160],
      ]);
      grime(ctx, r, 40, foot, 360, p);
      if (p.ice)
        for (const [a, b, y] of [
          [84, 356, 252],
          [84, 356, 362],
          [14, 84, 92],
          [356, 426, 92],
        ] as const)
          icicles(ctx, r, a + 4, b - 4, y + 7, 5);
    },
    { snow: 12 * p.snow, door: { x: 186, y: 376, w: 68, h: 104, round: true, pair: true } },
  );
}

/** The Great Keep: a tall square block of grey granite, corner turrets, the lord's door. */
export const GREAT_KEEP: SpriteDef = keepSprite(GP, STARK, 0, "tb-great-keep");
/** A great keep in any stone, under any house's banners. */
export function greatKeep(p: Palette, c: Colors = p.banner, seed = 0): SpriteDef {
  if (p.key === "granite" && seed === 0 && c === STARK) return GREAT_KEEP;
  return keepSprite(p, c, seed, `tb-great-keep-${p.key}-${seed}-${colorKey(c)}`);
}

// ---------------------------------------------------------------------------
// The Great Hall

function hallSprite(p: Palette, c: Colors, seed: number, key: string): SpriteDef {
  const dorne = p.finish === "plaster";
  return spr(
    key,
    480,
    360,
    240,
    346,
    (ctx) => {
      const r = rng(9101 + seed * 131);
      const foot = 346;
      shadow(ctx, 240, foot + 2, 232, 14, 0.3);
      // Walls.
      granite(ctx, r, 18, 150, 444, foot - 150, { course: 14, long: 30, p });
      if (!dorne) {
        // The steep roof, its ridge long.
        const roof = poly([
          [4, 158],
          [60, 40],
          [420, 40],
          [476, 158],
        ]);
        if (p.roofKind === "slate") {
          wash(ctx, roof, p.roof, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3 });
          ctx.save();
          ctx.clip(roof);
          for (let y = 46; y < 160; y += 9) {
            const off = ((y / 9) % 2) * 9;
            for (let x = -20 + off; x < 490; x += 18) wash(ctx, rect(x, y, 16.5, 8, 1.4), shade(p.roof, between(r, -0.08, 0.06)), { alpha: 0.85, edge: 0.3, soft: 0, grainAmt: 0.2 });
          }
          ctx.restore();
        } else roofFace(ctx, r, roof, p, [4, 40, 472, 118]);
        wash(ctx, rect(56, 34, 368, 9, 3), p.roofDeep, { alpha: 1, edge: 0.4, light: 0.25 });
        // The gable over the doors: timber and plaster, a round window.
        const gable = poly([
          [176, 196],
          [240, 92],
          [304, 196],
        ]);
        wash(ctx, gable, p.plaster, { alpha: 1, edge: 0.4, light: 0.3 });
        for (const [a, b, c2, d] of [
          [176, 196, 240, 92],
          [240, 92, 304, 196],
          [200, 158, 280, 158],
        ] as const)
          line(ctx, curve(a, b, c2, d, 0), p.timber, 4.5, 1);
        line(ctx, curve(240, 96, 240, 196, 0), p.timber, 3.5, 1);
        wash(ctx, ellipse(240, 140, 11, 11), GLASS_LIT, { alpha: 1, edge: 0.4 });
        line(ctx, curve(229, 140, 251, 140, 0), "#5b544b", 1, 0.9);
        line(ctx, curve(240, 129, 240, 151, 0), "#5b544b", 1, 0.9);
      } else {
        // Dorne: a low roof of barrel tiles behind a parapet, and a curved gable over the doors.
        const roof = poly([
          [10, 152],
          [52, 112],
          [428, 112],
          [470, 152],
        ]);
        roofFace(ctx, r, roof, p, [10, 112, 460, 40]);
        merlons(ctx, r, 18, 156, 444, { h: 14, mw: 18, gap: 12, p });
        const gable = new Path2D();
        gable.moveTo(168, 204);
        gable.lineTo(168, 150);
        gable.bezierCurveTo(168, 120, 206, 118, 214, 100);
        gable.bezierCurveTo(222, 82, 232, 74, 240, 66);
        gable.bezierCurveTo(248, 74, 258, 82, 266, 100);
        gable.bezierCurveTo(274, 118, 312, 120, 312, 150);
        gable.lineTo(312, 204);
        gable.closePath();
        wash(ctx, gable, shade(p.plaster, 0.05), { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.3, box: [168, 66, 144, 138] });
        line(ctx, gable, shade(p.plaster, -0.2), 1.2, 0.5);
        // A pointed window, latticed, and a tile-lined niche over it.
        const pw = new Path2D();
        pw.moveTo(226, 176);
        pw.lineTo(226, 138);
        pw.quadraticCurveTo(226, 120, 240, 108);
        pw.quadraticCurveTo(254, 120, 254, 138);
        pw.lineTo(254, 176);
        pw.closePath();
        wash(ctx, pw, "#3a2a22", { alpha: 1, edge: 0.3 });
        ctx.save();
        ctx.clip(pw);
        glow(ctx, 240, 150, 30, "#ffb45a", 0.45);
        for (let d = -40; d < 60; d += 6) {
          line(ctx, curve(220 + d, 100, 260 + d, 180, 0), "#6a4a2e", 1.1, 0.8);
          line(ctx, curve(260 - d, 100, 220 - d, 180, 0), "#6a4a2e", 1.1, 0.8);
        }
        ctx.restore();
        line(ctx, pw, "#e9cf9f", 2.2, 0.9);
        for (const dx of [-30, 30]) wash(ctx, ellipse(240 + dx, 120, 6, 6), "#3f7d86", { alpha: 0.9, edge: 0.4, light: 0.4 });
      }
      // Tall windows along the hall, all lit for the feast.
      for (const wx of [48, 106, 344, 402]) stoneWindow(ctx, wx, 206, 30, 72, { lit: true, p });
      // Buttresses between them.
      for (const bx of [36, 92, 150, 322, 380, 438]) granite(ctx, r, bx - 7, 200, 14, foot - 200, { course: 12, long: 12, tint: -0.02, p });
      // The doors, under the gable.
      banner(ctx, 182, 210, 26, 98, c, 1);
      banner(ctx, 272, 210, 26, 98, c, -1);
      oakDoors(ctx, r, 240, foot - 4, 60, 92, { p });
      // The chimney stack at the far end (Dorne has no need of one).
      if (!dorne) {
        granite(ctx, r, 384, 6, 36, 60, { course: 10, long: 14, p });
        wash(ctx, rect(380, 2, 44, 8, 2), p.cap, { alpha: 1, edge: 0.4 });
      }
      roses(ctx, p, seed + 1, foot - 4, [
        [64, 120],
        [160, 100],
        [318, 104],
        [430, 130],
      ]);
      grime(ctx, r, 18, foot, 444, p);
      if (p.ice) icicles(ctx, r, 8, 470, 160, 16);
    },
    { snow: 26 * p.snow, door: { x: 210, y: 250, w: 60, h: 92, round: true, pair: true } },
  );
}

export const GREAT_HALL: SpriteDef = hallSprite(GP, STARK, 0, "tb-great-hall");
/** A great hall in any stone, under any house's banners. */
export function greatHall(p: Palette, c: Colors = p.banner, seed = 0): SpriteDef {
  if (p.key === "granite" && seed === 0 && c === STARK) return GREAT_HALL;
  return hallSprite(p, c, seed, `tb-great-hall-${p.key}-${seed}-${colorKey(c)}`);
}
/** Where the hall's chimney smokes (from its anchor). */
export const HALL_CHIMNEY = { dx: 402 - 240, dy: 0 - 346 };

// ---------------------------------------------------------------------------
// The curtain wall

/** A run of the curtain wall, seen from the yard, `tiles` long: walkway, merlons, buttresses. */
export function curtainWall(tiles: number, seed = 1, tall = 210, p: Palette = GP): SpriteDef {
  const W = tiles * 44;
  const H = tall + 30;
  return spr(keyed(`tb-wall-${tiles}-${seed}-${tall}`, p), W, H, W / 2, H - 6, (ctx) => {
    const r = rng(9200 + seed);
    const foot = H - 6;
    const top = foot - tall + 26;
    shadow(ctx, W / 2, foot + 1, W / 2, 10, 0.25);
    granite(ctx, r, 0, top, W, foot - top, { course: 17, long: 36, tint: -0.02, rough: true, p });
    merlons(ctx, r, 0, top, W, { h: 22, mw: 24, gap: 15, tint: -0.02, p });
    // Buttresses and drain stains.
    for (let bx = 66; bx < W - 20; bx += 176) {
      granite(ctx, r, bx - 11, top + 40, 22, foot - top - 40, { course: 14, long: 12, tint: 0.03, p });
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = p.key === "granite" ? "#3f4a44" : `rgb(${p.dim})`;
      ctx.fillRect(bx + 40, top + 6, 5, foot - top - 30);
      ctx.restore();
    }
    for (let sx = 120; sx < W - 40; sx += 176) slit(ctx, sx, top + 60, 34, p);
    if (p.climb === "rose") {
      const rr = rng(9260 + seed);
      for (let x = 30; x < W - 20; x += 150) climbingRose(ctx, rr, x + between(rr, -10, 10), foot - 2, foot - between(rr, 60, 120));
    }
    grime(ctx, r, 0, foot, W, p);
    if (p.ice) icicles(ctx, r, 4, W - 4, top + 3, Math.round(W / 40));
  }, { snow: 14 * p.snow });
}

/** A run of wall seen end-on down the side of the map, `tiles` tall: the top of the wall-walk. */
export function wallTop(tiles: number, seed = 1, p: Palette = GP): SpriteDef {
  const W = 64;
  const H = tiles * 44 + 40;
  return spr(keyed(`tb-walltop-${tiles}-${seed}`, p), W, H, W / 2, H - 4, (ctx) => {
    const r = rng(9300 + seed);
    granite(ctx, r, 2, 30, W - 4, H - 34, { course: 22, long: 30, tint: -0.04, rough: true, p });
    wash(ctx, rect(14, 30, W - 28, H - 40, 3), p.walk, { alpha: 1, edge: 0.3, grainAmt: 0.3 });
    for (let y = 36; y < H - 20; y += 34) granite(ctx, r, 2, y, 12, 20, { course: 10, long: 12, p });
    for (let y = 36; y < H - 20; y += 34) granite(ctx, r, W - 14, y, 12, 20, { course: 10, long: 12, p });
    grime(ctx, r, 2, H - 4, W - 4, p);
  }, { snow: 10 * p.snow });
}

// ---------------------------------------------------------------------------
// Towers

/** A round drum tower with a conical roof (or crenellated, or broken off at the top, or domed). */
export function roundTower(kind: "cone" | "crenel" | "broken" | "dome", seed = 1, tall = 360, door = false, p: Palette = GP): SpriteDef {
  const W = 170;
  const H = tall + (kind === "cone" ? 120 : kind === "dome" ? 104 : 40);
  return spr(keyed(`tb-tower-${kind}-${seed}-${tall}${door ? "-door" : ""}`, p), W, H, W / 2, H - 8, (ctx) => {
    const r = rng(9400 + seed);
    const foot = H - 8;
    const top = foot - tall;
    const L = 20;
    const R = 150;
    shadow(ctx, W / 2, foot + 2, 74, 13, 0.3);
    // The drum: courses curving round it, shade on the right.
    const drum = new Path2D();
    drum.moveTo(L, top);
    drum.lineTo(L, foot - 6);
    drum.quadraticCurveTo(W / 2, foot + 12, R, foot - 6);
    drum.lineTo(R, top);
    drum.closePath();
    if (p.finish === "plaster") {
      ctx.save();
      ctx.clip(drum);
      granite(ctx, r, L, top - 2, R - L, foot - top + 14, { p, radius: 0 });
      ctx.restore();
    } else {
      wash(ctx, drum, p.mortar, { alpha: 1, edge: 0.35 });
      ctx.save();
      ctx.clip(drum);
      for (let y = top; y < foot + 10; y += 15) {
        let x = L;
        let i = 0;
        while (x < R) {
          const sw = between(r, 18, 30) * (1 - Math.abs((x - W / 2) / 80) * 0.45);
          const col = shade(pick(r, p.stones), between(r, -0.04, 0.04));
          const bow = 4 * Math.sin(((x - L) / (R - L)) * Math.PI);
          if (p.finish === "fused") wash(ctx, rect(x - 0.6, y + bow, sw + 0.6, 15, 4), col, { alpha: 0.9, edge: 0.08, light: 0.2, grainAmt: 0.2, soft: 1.6 });
          else wash(ctx, rect(x, y + bow + 0.8, sw - 1.3, 13.4, 2.4), col, { alpha: 1, edge: 0.34, light: 0.2, grainAmt: 0.3, soft: 0.2 });
          x += sw;
          i++;
        }
      }
      if (p.finish === "fused") sheen(ctx, r, L, top, R - L, foot - top, 0);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(drum);
    const g = ctx.createLinearGradient(L, 0, R, 0);
    g.addColorStop(0, "rgba(255,255,255,0.14)");
    g.addColorStop(0.45, "rgba(255,255,255,0)");
    g.addColorStop(1, p.key === "granite" ? "rgba(30,34,42,0.34)" : `rgba(${p.dim},0.34)`);
    ctx.fillStyle = g;
    ctx.fillRect(L, top - 10, R - L, foot - top + 20);
    ctx.restore();
    for (const y of [top + 60, top + 150, top + 240]) if (y < foot - 60) slit(ctx, W / 2 + between(r, -12, 12), y, 30, p);
    if (tall > 300) stoneWindow(ctx, W / 2 - 13, top + 96, 26, 38, { lit: seed % 2 === 0, p });
    if (kind === "cone") {
      // A corbelled ring, then the cone.
      wash(ctx, rect(L - 8, top - 10, R - L + 16, 14, 4), p.finish === "plaster" ? shade(p.plaster, -0.04) : p.corbel, { alpha: 1, edge: 0.4, light: 0.3 });
      cone(ctx, r, L - 12, R + 12, top - 6, top - 118, p);
      line(ctx, curve(W / 2, top - 118, W / 2, top - 136, 0), IRON, 1.6, 1);
      // A little pennant on top.
      const pen = poly([
        [W / 2, top - 136],
        [W / 2 + 18, top - 131],
        [W / 2, top - 126],
      ]);
      wash(ctx, pen, p.pennant, { alpha: 1, edge: 0.4 });
    } else if (kind === "dome") {
      merlons(ctx, r, L - 6, top + 2, R - L + 12, { h: 14, mw: 14, gap: 10, p });
      dome(ctx, r, W / 2, top - 10, (R - L) / 2 - 4, 76, p);
    } else if (kind === "crenel") {
      merlons(ctx, r, L - 6, top + 2, R - L + 12, { h: 18, mw: 18, gap: 11, p });
    } else {
      // Broken off: a jagged top, scorched.
      const jag = poly([
        [L, top + 30],
        [L + 18, top + 4],
        [L + 34, top + 22],
        [L + 52, top - 10],
        [L + 70, top + 18],
        [L + 92, top + 2],
        [R - 14, top + 26],
        [R, top + 12],
        [R, top - 30],
        [L, top - 30],
      ]);
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fill(jag);
      ctx.restore();
      speckle(ctx, r, L, top, R - L, 40, 30, ["#4a4a4c", "#5b5a58"], [1, 3], 0.5);
    }
    if (p.climb === "rose") climbingRose(ctx, rng(9480 + seed), L + 22, foot - 4, foot - 120);
    grime(ctx, r, L, foot, R - L, p);
    // A door at its foot (somebody lives in it).
    if (door) {
      const rr = rng(9450 + seed);
      oakDoors(ctx, rr, W / 2, H - 12, 34, 58, { pair: false, p });
    }
  }, { snow: (kind === "cone" ? 6 : kind === "dome" ? 4 : 12) * p.snow, ...(door ? { door: { x: W / 2 - 17, y: H - 12 - 58, w: 34, h: 58, round: true } } : {}) });
}

// ---------------------------------------------------------------------------
// The gatehouse

function gateSprite(p: Palette, c: Colors, key: string): SpriteDef {
  return spr(
    key,
    330,
    380,
    165,
    368,
    (ctx) => {
      const r = rng(9500);
      const foot = 368;
      shadow(ctx, 165, foot + 2, 160, 12, 0.3);
      granite(ctx, r, 80, 120, 170, foot - 120, { course: 16, long: 30, p });
      for (const tx of [6, 238]) {
        granite(ctx, r, tx, 70, 86, foot - 70, { course: 16, long: 26, tint: 0.04, p });
        if (p.turret === "dome") dome(ctx, r, tx + 43, 68, 46, 50, p);
        else if (p.turret === "cone") turretCone(ctx, r, tx, 70, 86, p);
        else merlons(ctx, r, tx, 70, 86, { h: 18, mw: 18, gap: 12, tint: 0.04, p });
        slit(ctx, tx + 43, 130, 34, p);
        slit(ctx, tx + 43, 230, 28, p);
      }
      merlons(ctx, r, 92, 120, 146, { h: 18, mw: 20, gap: 12, p });
      // The arch, the dark passage through, and the portcullis teeth up in it.
      const arch = new Path2D();
      arch.moveTo(118, foot);
      arch.lineTo(118, 236);
      arch.arc(165, 236, 47, Math.PI, 0);
      arch.lineTo(212, foot);
      arch.closePath();
      wash(ctx, arch, "#2c2a28", { alpha: 1, edge: 0.3 });
      ctx.save();
      ctx.clip(arch);
      const g = ctx.createLinearGradient(0, 200, 0, foot);
      g.addColorStop(0, "rgba(0,0,0,0.4)");
      g.addColorStop(1, "rgba(220,230,240,0.25)");
      ctx.fillStyle = g;
      ctx.fillRect(110, 180, 110, foot - 180);
      for (let x = 124; x < 210; x += 10) line(ctx, curve(x, 186, x, 214, 0), "#4a4846", 2.2, 1);
      for (const y of [196, 208]) line(ctx, curve(116, y, 214, y, 0), "#4a4846", 2, 1);
      for (let x = 124; x < 210; x += 10) wash(ctx, poly([[x - 2, 214], [x + 2, 214], [x, 222]]), "#4a4846", { alpha: 1, edge: 0.2 });
      ctx.restore();
      for (let i = 0; i <= 9; i++) {
        const a = Math.PI + (i / 9) * Math.PI;
        line(ctx, curve(165 + Math.cos(a) * 48, 236 + Math.sin(a) * 48, 165 + Math.cos(a) * 62, 236 + Math.sin(a) * 62, 0), p.mortar, 1.2, 0.7);
      }
      banner(ctx, 146, 132, 38, 50, c, 0);
      roses(ctx, p, 3, foot - 2, [
        [30, 120],
        [96, 80],
        [234, 90],
        [300, 130],
      ]);
      grime(ctx, r, 6, foot, 318, p);
      if (p.ice) icicles(ctx, r, 96, 234, 122, 7);
    },
    { snow: 12 * p.snow },
  );
}

/** The gatehouse: two square towers, the arch between, its portcullis drawn up, the banner over it. */
export const GATEHOUSE: SpriteDef = gateSprite(GP, STARK, "tb-gatehouse");
/** A gatehouse in any stone, under any house's banner. */
export function gatehouse(p: Palette, c: Colors = p.banner): SpriteDef {
  if (p.key === "granite" && c === STARK) return GATEHOUSE;
  return gateSprite(p, c, `tb-gatehouse-${p.key}-${colorKey(c)}`);
}

// ---------------------------------------------------------------------------
// The forge

/** The forge: an open-fronted smithy of stone and timber, the fire glowing, the anvil before it. */
export const FORGE: SpriteDef = spr(
  "tb-forge",
  280,
  250,
  140,
  238,
  (ctx) => {
    const r = rng(9600);
    const foot = 238;
    shadow(ctx, 140, foot + 2, 136, 12, 0.3);
    // Back wall of stone, the hearth in it.
    granite(ctx, r, 16, 86, 248, foot - 86, { course: 13, long: 24, tint: -0.06 });
    // The roof: timber posts holding a slate pentice.
    const roof = poly([
      [0, 100],
      [24, 40],
      [256, 40],
      [280, 100],
    ]);
    wash(ctx, roof, SLATE, { alpha: 1, edge: 0.4, light: 0.2 });
    ctx.save();
    ctx.clip(roof);
    for (let y = 44; y < 100; y += 8) line(ctx, curve(0, y, 280, y, 0), SLATE_DEEP, 0.9, 0.55);
    ctx.restore();
    // The open front: dark inside.
    wash(ctx, rect(24, 104, 232, foot - 110, 3), "#3b3330", { alpha: 1, edge: 0.3 });
    // The hearth, red-hot.
    granite(ctx, r, 84, 130, 112, 74, { course: 12, long: 18, tint: -0.1 });
    wash(ctx, rect(104, 150, 72, 40, 10), "#2a1f1a", { alpha: 1, edge: 0.3 });
    glow(ctx, 140, 178, 60, "#ff9a40", 0.7);
    wash(ctx, ellipse(140, 184, 30, 7), "#f08a3a", { alpha: 0.95, edge: 0.2, light: 0.6 });
    wash(ctx, ellipse(140, 183, 16, 4), "#ffd27a", { alpha: 0.95, edge: 0.1 });
    // The hood and flue going up.
    wash(ctx, poly([[90, 132], [190, 132], [166, 96], [114, 96]]), "#6e6a64", { alpha: 1, edge: 0.4, light: 0.25 });
    granite(ctx, r, 120, 4, 40, 94, { course: 11, long: 16, tint: -0.04 });
    // Posts.
    for (const px of [24, 252]) wash(ctx, rect(px - 6, 96, 12, foot - 96, 2), OAK, { alpha: 1, edge: 0.45, light: 0.3 });
    // Tools hanging: tongs, hammers, horseshoes.
    for (const [hx, len] of [
      [40, 34],
      [52, 28],
      [64, 30],
      [214, 26],
      [226, 32],
    ] as const)
      line(ctx, curve(hx, 112, hx + 1, 112 + len, 0.5), "#3d3c3e", 1.6, 1);
    for (const hx of [208, 232]) {
      ctx.strokeStyle = "#4a4948";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, 150, 5, 0.3, Math.PI - 0.3, true);
      ctx.stroke();
    }
    // A blade on the rack, finished.
    line(ctx, curve(46, 160, 46, 214, 0), "#cfd3d8", 2.4, 1);
    // The quench barrel, and coal heaped.
    wash(ctx, rect(196, 196, 30, 36, 5), OAK, { alpha: 1, edge: 0.45, light: 0.3 });
    for (const y of [202, 222]) line(ctx, curve(195, y, 227, y, 0), IRON, 1.8, 1);
    wash(ctx, blob(r, 64, 226, 24, 10, 0.2), "#2d2b2b", { alpha: 1, edge: 0.3 });
  },
  { snow: 18 },
);
/** Where the forge's fire glows and its flue smokes (from the anchor). */
export const FORGE_FIRE = { dx: 0, dy: 184 - 238 };
export const FORGE_FLUE = { dx: 0, dy: 4 - 238 };

/** An anvil on its stump. */
export const ANVIL: SpriteDef = spr("tb-anvil", 60, 50, 30, 46, (ctx) => {
  shadow(ctx, 30, 46, 24, 5, 0.3);
  wash(ctx, rect(20, 26, 20, 20, 3), OAK, { alpha: 1, edge: 0.45, light: 0.3 });
  const a = new Path2D();
  a.moveTo(6, 14);
  a.quadraticCurveTo(10, 20, 22, 20);
  a.lineTo(24, 26);
  a.lineTo(36, 26);
  a.lineTo(38, 20);
  a.lineTo(54, 20);
  a.lineTo(54, 12);
  a.lineTo(14, 12);
  a.closePath();
  wash(ctx, a, "#4b4c50", { alpha: 1, edge: 0.45, light: 0.4 });
  line(ctx, curve(16, 12.6, 53, 12.6, 0), "#8a8d93", 1.2, 0.9);
});

// ---------------------------------------------------------------------------
// The maester's turret

/** The maester's turret: a slim round tower with a rookery up top, ravens about it. */
export const MAESTER_TURRET: SpriteDef = spr(
  "tb-maester",
  180,
  420,
  90,
  408,
  (ctx) => {
    const r = rng(9700);
    const foot = 408;
    const tower = roundTower("cone", 7, 300);
    ctx.save();
    ctx.translate(90 - tower.ax, foot - tower.ay);
    tower.draw(ctx);
    ctx.restore();
    // A small door at its foot, and a lantern.
    oakDoors(ctx, r, 90, foot - 4, 34, 58, { pair: false });
    // Ravens on the corbel.
    for (const [bx, by] of [
      [52, 102],
      [120, 104],
      [134, 98],
    ] as const) {
      wash(ctx, ellipse(bx, by, 5, 3.5), "#1f1d22", { alpha: 1, edge: 0.3 });
      wash(ctx, ellipse(bx - 4, by - 3, 2.6, 2.4), "#1f1d22", { alpha: 1, edge: 0.3 });
      line(ctx, curve(bx - 6.5, by - 3, bx - 9, by - 2, 0), "#3b3a3f", 1, 1);
    }
  },
  { snow: 8, door: { x: 73, y: 346, w: 34, h: 58, round: true } },
);

// ---------------------------------------------------------------------------
// The godswood gate and the weirwood

/** An arched gate in a wall, through to the godswood (or a garden, anywhere south): old stone, ivy, an iron gate swung open. */
export function archGate(seed = 1, w = 150, p: Palette = GP): SpriteDef {
  return spr(keyed(`tb-archgate-${seed}-${w}`, p), w, 200, w / 2, 190, (ctx) => {
    const r = rng(9800 + seed);
    const foot = 190;
    granite(ctx, r, 0, 40, w, foot - 40, { course: 14, long: 22, tint: 0.02, rough: true, p });
    merlons(ctx, r, 0, 40, w, { h: 16, mw: 18, gap: 12, tint: 0.02, p });
    const cx = w / 2;
    const arch = new Path2D();
    arch.moveTo(cx - 30, foot);
    arch.lineTo(cx - 30, 104);
    arch.arc(cx, 104, 30, Math.PI, 0);
    arch.lineTo(cx + 30, foot);
    arch.closePath();
    if (p.key === "granite") {
      wash(ctx, arch, "#3e4a3b", { alpha: 1, edge: 0.3 });
      ctx.save();
      ctx.clip(arch);
      // Trees beyond: dark green and the white of a weirwood trunk.
      for (let i = 0; i < 6; i++) wash(ctx, blob(r, cx + between(r, -30, 30), between(r, 80, 150), 18, 22), pick(r, ["#304636", "#3b5640", "#2a3d30"]), { alpha: 0.9, edge: 0.2 });
      wash(ctx, rect(cx + 6, 110, 8, 80, 3), "#e8e2d6", { alpha: 0.9, edge: 0.3 });
      wash(ctx, blob(r, cx + 12, 104, 16, 10), "#b33a2e", { alpha: 0.85, edge: 0.3 });
      ctx.restore();
    } else {
      // A garden beyond, in the sun: sky, green, a path running away into it.
      wash(ctx, arch, "#a9c4cf", { alpha: 1, edge: 0.3 });
      ctx.save();
      ctx.clip(arch);
      const sky = ctx.createLinearGradient(0, 74, 0, foot);
      sky.addColorStop(0, "rgba(255,250,235,0.5)");
      sky.addColorStop(1, "rgba(255,250,235,0)");
      ctx.fillStyle = sky;
      ctx.fillRect(cx - 32, 70, 64, foot - 70);
      for (let i = 0; i < 6; i++) wash(ctx, blob(r, cx + between(r, -30, 30), between(r, 120, 160), 18, 16), pick(r, p.finish === "plaster" ? ["#7d8a4c", "#8f9a58", "#6c7a42"] : ["#5f8a4e", "#6f9a58", "#4f7a44"]), { alpha: 0.9, edge: 0.2 });
      if (p.finish === "plaster")
        for (const dx of [-16, 14]) wash(ctx, closedCurve([[cx + dx, 160], [cx + dx - 6, 132], [cx + dx, 96], [cx + dx + 6, 132]]), "#3d5232", { alpha: 0.95, edge: 0.3 });
      wash(ctx, poly([[cx - 8, foot], [cx - 2, 150], [cx + 2, 150], [cx + 8, foot]]), "#d8c7a0", { alpha: 0.9, edge: 0.2 });
      ctx.restore();
    }
    // The iron gate leaves, swung back.
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = "#2f2f31";
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) {
        const x = cx + s * (31 + k * 2.5);
        ctx.beginPath();
        ctx.moveTo(x, 100);
        ctx.lineTo(x, foot);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Ivy over the stone (bougainvillea in Dorne, and roses in the Reach).
    const leaves = p.finish === "plaster" ? ["#5f7a3f", "#c2307a", "#d94f96", "#6f8a4a"] : p.climb === "rose" ? ["#4f6b43", "#5f7b4f", "#c8474f", "#3f5a3a"] : ["#4f6b43", "#5f7b4f", "#3f5a3a"];
    for (let i = 0; i < 40; i++) {
      const x = between(r, 0, w);
      const y = between(r, 44, 120);
      if (Math.abs(x - cx) < 34 && y > 70) continue;
      wash(ctx, ellipse(x, y, 3.2, 2.4), pick(r, leaves), { alpha: 0.85, edge: 0.3, soft: 0 });
    }
  }, { snow: 10 * p.snow });
}

/** A weirwood: bone-white bark, blood-red leaves, and a face carved in the trunk, weeping red sap. */
export const WEIRWOOD: SpriteDef = spr(
  "tb-weirwood",
  300,
  320,
  150,
  306,
  (ctx) => {
    const r = rng(9900);
    const foot = 306;
    shadow(ctx, 150, foot + 2, 110, 16, 0.3);
    // Roots, spreading.
    for (const [x1, y1] of [
      [70, 300],
      [100, 312],
      [200, 312],
      [236, 298],
    ] as const)
      line(ctx, curve(150, 270, x1, y1, (x1 - 150) * 0.1), "#ddd6c8", 13, 1);
    // The trunk, thick and pale, twisting.
    const trunk = closedCurve([
      [118, 300],
      [124, 230],
      [112, 170],
      [128, 120],
      [150, 104],
      [176, 120],
      [190, 170],
      [178, 230],
      [184, 300],
    ]);
    wash(ctx, trunk, "#ebe6db", { alpha: 1, edge: 0.4, light: 0.4, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(trunk);
    for (let i = 0; i < 14; i++) {
      const x = between(r, 112, 190);
      line(ctx, curve(x, between(r, 110, 160), x + between(r, -8, 8), between(r, 220, 300), between(r, -6, 6)), "#cfc6b5", 1.2, 0.6);
    }
    const g = ctx.createLinearGradient(110, 0, 192, 0);
    g.addColorStop(0, "rgba(255,255,255,0.15)");
    g.addColorStop(1, "rgba(90,80,70,0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(100, 100, 100, 210);
    ctx.restore();
    // The face: deep eyes, a long sorrowful mouth, red sap running from the eyes.
    for (const ex of [138, 164]) {
      wash(ctx, ellipse(ex, 196, 6.5, 4), "#5a2b24", { alpha: 1, edge: 0.4 });
      line(ctx, curve(ex, 200, ex + between(r, -2, 2), 226, 1.5), "#a3251f", 2, 0.9);
    }
    line(ctx, curve(140, 182, 148, 186, -1), "#7a6a5a", 1.4, 0.8);
    line(ctx, curve(160, 186, 168, 182, -1), "#7a6a5a", 1.4, 0.8);
    line(ctx, curve(151, 200, 151, 216, 0.5), "#7a6a5a", 1.6, 0.8);
    wash(ctx, ellipse(151, 236, 10, 5), "#5a2b24", { alpha: 1, edge: 0.4 });
    // Branches and the red crown of five-fingered leaves.
    for (const [x1, y1] of [
      [60, 80],
      [96, 40],
      [150, 24],
      [210, 40],
      [246, 86],
    ] as const)
      line(ctx, curve(150, 120, x1, y1, 10), "#e2dbcd", 7, 1);
    for (let i = 0; i < 70; i++) {
      const a = between(r, Math.PI * 1.05, Math.PI * 1.95);
      const d = between(r, 40, 125);
      const x = 150 + Math.cos(a) * d * 1.2;
      const y = 118 + Math.sin(a) * d * 0.82;
      wash(ctx, blob(r, x, y, between(r, 11, 22), between(r, 9, 16), 0.2), pick(r, ["#b2322a", "#c4402e", "#9b2622", "#d0502f", "#a92d26"]), { alpha: 0.92, edge: 0.3, light: 0.3, soft: 0.6 });
    }
    speckle(ctx, r, 40, 20, 220, 140, 50, ["#e07055", "#8a1e1c"], [1, 2.4], 0.6);
  },
  { snow: 4 },
);

// ---------------------------------------------------------------------------
// The glass gardens

/** The glass gardens: an iron-framed glasshouse, steamy, green within, against the cold. */
export const GLASS_GARDEN: SpriteDef = spr(
  "tb-glass",
  300,
  210,
  150,
  198,
  (ctx) => {
    const r = rng(9950);
    const foot = 198;
    shadow(ctx, 150, foot + 2, 146, 10, 0.25);
    granite(ctx, r, 6, foot - 30, 288, 30, { course: 10, long: 20 });
    const glass = poly([
      [10, foot - 30],
      [10, 90],
      [150, 30],
      [290, 90],
      [290, foot - 30],
    ]);
    wash(ctx, glass, "#b8d0cc", { alpha: 0.85, edge: 0.4, light: 0.5 });
    ctx.save();
    ctx.clip(glass);
    for (let i = 0; i < 26; i++) wash(ctx, blob(r, between(r, 20, 280), between(r, 100, foot - 34), between(r, 10, 22), between(r, 8, 16)), pick(r, ["#5f8a5a", "#76a06a", "#4f7a4b", "#d98a8a", "#e8c66a"]), { alpha: 0.55, edge: 0.2 });
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(0, 0, 300, 210);
    ctx.restore();
    ctx.strokeStyle = "#3e4245";
    ctx.lineWidth = 2;
    ctx.stroke(glass);
    for (let x = 34; x < 290; x += 24) line(ctx, curve(x, foot - 30, x, x < 150 ? 90 - ((x - 10) / 140) * 60 : 90 - ((290 - x) / 140) * 60, 0), "#3e4245", 1.3, 0.9);
    line(ctx, curve(10, 120, 290, 120, 0), "#3e4245", 1.2, 0.8);
  },
  { snow: 20 },
);

// ---------------------------------------------------------------------------
// The flames, drawn live

/** A fire burning in a brazier's bowl, a hearth or the forge (live, not kept: it moves). */
export function drawFire(ctx: Ctx, x: number, y: number, w: number, h: number, t: number) {
  const k = 1 + Math.sin(t * 9 + x) * 0.08 + Math.sin(t * 15.3 + y) * 0.05;
  flames(ctx, x, y, w, h * k, Math.sin(t * 2.3 + x * 0.1) * 0.12);
}
