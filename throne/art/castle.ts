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

/** Granite in courses, each stone a little different: a face `w` by `h` from (x, y). */
export function granite(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, o: { course?: number; long?: number; tint?: number; radius?: number; rough?: boolean } = {}) {
  const { course = 13, long = 26, tint = 0, radius = 2 } = o;
  wash(ctx, rect(x, y, w, h, radius), shade(MORTAR, tint), { alpha: 1, edge: 0.35, grainAmt: 0.3, soft: 0.4 });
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
      const col = shade(pick(r, GRANITE), tint + between(r, -0.035, 0.035));
      wash(ctx, rect(cx, y + j * rh + 0.8, sw - 1.4, rh - 1.6, o.rough ? 3.5 : 2.2), col, { alpha: 1, edge: 0.36, light: 0.22, grainAmt: 0.34, soft: 0.2, box: [cx, y + j * rh, sw, rh] });
      cx += sw;
    }
  }
  // Damp and shadow toward the foot, a little light up top.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "rgba(255,255,255,0.08)");
  g.addColorStop(0.7, "rgba(40,44,50,0)");
  g.addColorStop(1, "rgba(40,44,50,0.22)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** Crenellations along a wall top at `y`: merlons `mw` wide with gaps of `gap`, `h` tall. */
export function merlons(ctx: Ctx, r: () => number, x: number, y: number, w: number, o: { h?: number; mw?: number; gap?: number; tint?: number } = {}) {
  const { h = 20, mw = 22, gap = 13, tint = 0 } = o;
  // The wall-walk's parapet line under them.
  wash(ctx, rect(x - 3, y - 4, w + 6, 9, 2), shade(GRANITE[2]!, tint - 0.06), { alpha: 1, edge: 0.4, light: 0.25 });
  const n = Math.max(1, Math.floor((w + gap) / (mw + gap)));
  const used = n * mw + (n - 1) * gap;
  let mx = x + (w - used) / 2;
  for (let i = 0; i < n; i++) {
    granite(ctx, r, mx, y - h - 3, mw, h, { course: h / 2, long: mw * 0.9, tint: tint + 0.02 });
    mx += mw + gap;
  }
}

/** A narrow arrow slit. */
export function slit(ctx: Ctx, x: number, y: number, h: number) {
  wash(ctx, rect(x - 4, y - 3, 8, h + 6, 2), shade(GRANITE[1]!, -0.08), { alpha: 1, edge: 0.4, light: 0.3 });
  wash(ctx, rect(x - 1.6, y, 3.2, h, 1.2), "#24272c", { alpha: 1, edge: 0.2 });
}

/** A window in the stone, its glass leaded, warm with firelight within (or dark), arched or square. */
export function stoneWindow(ctx: Ctx, x: number, y: number, w: number, h: number, o: { arch?: boolean; lit?: boolean; bars?: number } = {}) {
  const { arch = true, lit = true, bars = 2 } = o;
  const frame = new Path2D();
  frame.moveTo(x - 5, y + h + 4);
  frame.lineTo(x - 5, y + (arch ? w / 2 : 0) - 2);
  if (arch) frame.arc(x + w / 2, y + w / 2 - 2, w / 2 + 5, Math.PI, 0);
  else frame.lineTo(x + w + 5, y - 5);
  frame.lineTo(x + w + 5, y + h + 4);
  frame.closePath();
  wash(ctx, frame, "#c8c4bb", { alpha: 1, edge: 0.4, light: 0.35 });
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
  wash(ctx, rect(x - 7, y + h + 2, w + 14, 6, 2), "#bdb8ae", { alpha: 1, edge: 0.45, light: 0.3 });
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
export function oakDoors(ctx: Ctx, r: () => number, cx: number, foot: number, w: number, h: number, o: { pair?: boolean; open?: boolean } = {}) {
  const x = cx - w / 2;
  const top = foot - h;
  // The arch's voussoirs.
  const arch = new Path2D();
  arch.moveTo(x - 14, foot);
  arch.lineTo(x - 14, top + w / 2);
  arch.arc(cx, top + w / 2, w / 2 + 14, Math.PI, 0);
  arch.lineTo(x + w + 14, foot);
  arch.closePath();
  wash(ctx, arch, "#b4b0a7", { alpha: 1, edge: 0.45, light: 0.3 });
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    line(ctx, curve(cx + Math.cos(a) * (w / 2 + 1), top + w / 2 + Math.sin(a) * (w / 2 + 1), cx + Math.cos(a) * (w / 2 + 13), top + w / 2 + Math.sin(a) * (w / 2 + 13), 0), MORTAR, 1, 0.6);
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
  wash(ctx, door, OAK, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
  ctx.save();
  ctx.clip(door);
  // Planks.
  for (let px = x + 7; px < x + w; px += 7) line(ctx, curve(px, top, px, foot, 0), OAK_DEEP, 0.9, 0.6);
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
  if (o.pair !== false) line(ctx, curve(cx, top + 2, cx, foot, 0), OAK_DEEP, 1.6, 0.9);
  // Ring handles.
  for (const s of o.pair !== false ? [-1, 1] : [1]) {
    ctx.strokeStyle = "#2c2b2d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + s * 7, foot - h * 0.45, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Worn steps.
  wash(ctx, rect(x - 18, foot - 2, w + 36, 8, 2), "#a9a59c", { alpha: 1, edge: 0.4, light: 0.3 });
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
function grime(ctx: Ctx, r: () => number, x: number, y: number, w: number) {
  speckle(ctx, r, x, y - 14, w, 14, Math.round(w / 3), ["#6f7a5c", "#7d8a66", "#5e6a4e", "#8a8f7d"], [0.6, 1.8], 0.45);
}

const spr = (key: string, w: number, h: number, ax: number, ay: number, draw: (ctx: Ctx) => void, extra: Partial<SpriteDef> = {}): SpriteDef => ({ key, w, h, ax, ay, draw, ...extra });

// ---------------------------------------------------------------------------
// The Great Keep

/** The Great Keep: a tall square block of grey granite, corner turrets, the lord's door. */
export const GREAT_KEEP: SpriteDef = spr(
  "tb-great-keep",
  440,
  500,
  220,
  484,
  (ctx) => {
    const r = rng(9001);
    const foot = 484;
    shadow(ctx, 220, foot + 2, 210, 16, 0.3);
    // The main block.
    granite(ctx, r, 40, 150, 360, foot - 150, { course: 16, long: 32 });
    // Corner turrets, standing proud and higher.
    for (const tx of [14, 356]) {
      granite(ctx, r, tx, 92, 70, foot - 92, { course: 16, long: 24, tint: 0.04 });
      merlons(ctx, r, tx, 92, 70, { h: 18, mw: 16, gap: 11, tint: 0.04 });
      slit(ctx, tx + 35, 150, 30);
      slit(ctx, tx + 35, 250, 30);
      slit(ctx, tx + 35, 350, 26);
      // Their own shade on the main block beside them.
      const sx = tx === 14 ? 84 : 356;
      const g = ctx.createLinearGradient(sx, 0, sx + (tx === 14 ? 26 : -26), 0);
      g.addColorStop(0, "rgba(30,34,40,0.28)");
      g.addColorStop(1, "rgba(30,34,40,0)");
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(sx, sx + (tx === 14 ? 26 : -26)), 150, 26, foot - 150);
    }
    merlons(ctx, r, 84, 150, 272, { h: 20, mw: 22, gap: 14 });
    // A string course.
    for (const y of [250, 360]) wash(ctx, rect(84, y, 272, 7, 2), "#c1bdb3", { alpha: 1, edge: 0.4, light: 0.3 });
    // Windows: the lord's solar up high, lit; slits below.
    for (const wx of [112, 202, 292]) stoneWindow(ctx, wx, 176, 36, 52, { lit: true });
    for (const wx of [122, 302]) stoneWindow(ctx, wx, 282, 26, 44, { lit: wx === 122 });
    // The banners either side of the door.
    banner(ctx, 106, 278, 38, 150, STARK, 1.5);
    banner(ctx, 296, 278, 38, 150, STARK, -1.5);
    // The great door.
    oakDoors(ctx, r, 220, foot - 4, 68, 104);
    grime(ctx, r, 40, foot, 360);
    for (const [a, b, y] of [
      [84, 356, 252],
      [84, 356, 362],
      [14, 84, 92],
      [356, 426, 92],
    ] as const)
      icicles(ctx, r, a + 4, b - 4, y + 7, 5);
  },
  { snow: 12, door: { x: 186, y: 376, w: 68, h: 104, round: true, pair: true } },
);

// ---------------------------------------------------------------------------
// The Great Hall

export const GREAT_HALL: SpriteDef = spr(
  "tb-great-hall",
  480,
  360,
  240,
  346,
  (ctx) => {
    const r = rng(9101);
    const foot = 346;
    shadow(ctx, 240, foot + 2, 232, 14, 0.3);
    // Walls.
    granite(ctx, r, 18, 150, 444, foot - 150, { course: 14, long: 30 });
    // The steep slate roof, its ridge long.
    const roof = poly([
      [4, 158],
      [60, 40],
      [420, 40],
      [476, 158],
    ]);
    wash(ctx, roof, SLATE, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(roof);
    for (let y = 46; y < 160; y += 9) {
      const off = ((y / 9) % 2) * 9;
      for (let x = -20 + off; x < 490; x += 18) wash(ctx, rect(x, y, 16.5, 8, 1.4), shade(SLATE, between(r, -0.08, 0.06)), { alpha: 0.85, edge: 0.3, soft: 0, grainAmt: 0.2 });
    }
    ctx.restore();
    wash(ctx, rect(56, 34, 368, 9, 3), SLATE_DEEP, { alpha: 1, edge: 0.4, light: 0.25 });
    // The gable over the doors: timber and plaster, a round window.
    const gable = poly([
      [176, 196],
      [240, 92],
      [304, 196],
    ]);
    wash(ctx, gable, "#cfc6b4", { alpha: 1, edge: 0.4, light: 0.3 });
    for (const [a, b, c2, d] of [
      [176, 196, 240, 92],
      [240, 92, 304, 196],
      [200, 158, 280, 158],
    ] as const)
      line(ctx, curve(a, b, c2, d, 0), OAK_DEEP, 4.5, 1);
    line(ctx, curve(240, 96, 240, 196, 0), OAK_DEEP, 3.5, 1);
    wash(ctx, ellipse(240, 140, 11, 11), GLASS_LIT, { alpha: 1, edge: 0.4 });
    line(ctx, curve(229, 140, 251, 140, 0), "#5b544b", 1, 0.9);
    line(ctx, curve(240, 129, 240, 151, 0), "#5b544b", 1, 0.9);
    // Tall windows along the hall, all lit for the feast.
    for (const wx of [48, 106, 344, 402]) stoneWindow(ctx, wx, 206, 30, 72, { lit: true });
    // Buttresses between them.
    for (const bx of [36, 92, 150, 322, 380, 438]) granite(ctx, r, bx - 7, 200, 14, foot - 200, { course: 12, long: 12, tint: -0.02 });
    // The doors, under the gable.
    banner(ctx, 182, 210, 26, 98, STARK, 1);
    banner(ctx, 272, 210, 26, 98, STARK, -1);
    oakDoors(ctx, r, 240, foot - 4, 60, 92);
    // The chimney stack at the far end.
    granite(ctx, r, 384, 6, 36, 60, { course: 10, long: 14 });
    wash(ctx, rect(380, 2, 44, 8, 2), "#8f8c86", { alpha: 1, edge: 0.4 });
    grime(ctx, r, 18, foot, 444);
    icicles(ctx, r, 8, 470, 160, 16);
  },
  { snow: 26, door: { x: 210, y: 250, w: 60, h: 92, round: true, pair: true } },
);
/** Where the hall's chimney smokes (from its anchor). */
export const HALL_CHIMNEY = { dx: 402 - 240, dy: 0 - 346 };

// ---------------------------------------------------------------------------
// The curtain wall

/** A run of the curtain wall, seen from the yard, `tiles` long: walkway, merlons, buttresses. */
export function curtainWall(tiles: number, seed = 1, tall = 210): SpriteDef {
  const W = tiles * 44;
  const H = tall + 30;
  return spr(`tb-wall-${tiles}-${seed}-${tall}`, W, H, W / 2, H - 6, (ctx) => {
    const r = rng(9200 + seed);
    const foot = H - 6;
    const top = foot - tall + 26;
    shadow(ctx, W / 2, foot + 1, W / 2, 10, 0.25);
    granite(ctx, r, 0, top, W, foot - top, { course: 17, long: 36, tint: -0.02, rough: true });
    merlons(ctx, r, 0, top, W, { h: 22, mw: 24, gap: 15, tint: -0.02 });
    // Buttresses and drain stains.
    for (let bx = 66; bx < W - 20; bx += 176) {
      granite(ctx, r, bx - 11, top + 40, 22, foot - top - 40, { course: 14, long: 12, tint: 0.03 });
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = "#3f4a44";
      ctx.fillRect(bx + 40, top + 6, 5, foot - top - 30);
      ctx.restore();
    }
    for (let sx = 120; sx < W - 40; sx += 176) slit(ctx, sx, top + 60, 34);
    grime(ctx, r, 0, foot, W);
    icicles(ctx, r, 4, W - 4, top + 3, Math.round(W / 40));
  }, { snow: 14 });
}

/** A run of wall seen end-on down the side of the map, `tiles` tall: the top of the wall-walk. */
export function wallTop(tiles: number, seed = 1): SpriteDef {
  const W = 64;
  const H = tiles * 44 + 40;
  return spr(`tb-walltop-${tiles}-${seed}`, W, H, W / 2, H - 4, (ctx) => {
    const r = rng(9300 + seed);
    granite(ctx, r, 2, 30, W - 4, H - 34, { course: 22, long: 30, tint: -0.04, rough: true });
    wash(ctx, rect(14, 30, W - 28, H - 40, 3), "#8f8d87", { alpha: 1, edge: 0.3, grainAmt: 0.3 });
    for (let y = 36; y < H - 20; y += 34) granite(ctx, r, 2, y, 12, 20, { course: 10, long: 12 });
    for (let y = 36; y < H - 20; y += 34) granite(ctx, r, W - 14, y, 12, 20, { course: 10, long: 12 });
    grime(ctx, r, 2, H - 4, W - 4);
  }, { snow: 10 });
}

// ---------------------------------------------------------------------------
// Towers

/** A round drum tower with a conical slate roof (or crenellated, or broken off at the top). */
export function roundTower(kind: "cone" | "crenel" | "broken", seed = 1, tall = 360, door = false): SpriteDef {
  const W = 170;
  const H = tall + (kind === "cone" ? 120 : 40);
  return spr(`tb-tower-${kind}-${seed}-${tall}${door ? "-door" : ""}`, W, H, W / 2, H - 8, (ctx) => {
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
    wash(ctx, drum, MORTAR, { alpha: 1, edge: 0.35 });
    ctx.save();
    ctx.clip(drum);
    for (let y = top; y < foot + 10; y += 15) {
      let x = L;
      let i = 0;
      while (x < R) {
        const sw = between(r, 18, 30) * (1 - Math.abs((x - W / 2) / 80) * 0.45);
        const col = shade(pick(r, GRANITE), between(r, -0.04, 0.04));
        const bow = 4 * Math.sin(((x - L) / (R - L)) * Math.PI);
        wash(ctx, rect(x, y + bow + 0.8, sw - 1.3, 13.4, 2.4), col, { alpha: 1, edge: 0.34, light: 0.2, grainAmt: 0.3, soft: 0.2 });
        x += sw;
        i++;
      }
    }
    const g = ctx.createLinearGradient(L, 0, R, 0);
    g.addColorStop(0, "rgba(255,255,255,0.14)");
    g.addColorStop(0.45, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(30,34,42,0.34)");
    ctx.fillStyle = g;
    ctx.fillRect(L, top - 10, R - L, foot - top + 20);
    ctx.restore();
    for (const y of [top + 60, top + 150, top + 240]) if (y < foot - 60) slit(ctx, W / 2 + between(r, -12, 12), y, 30);
    if (tall > 300) stoneWindow(ctx, W / 2 - 13, top + 96, 26, 38, { lit: seed % 2 === 0 });
    if (kind === "cone") {
      // A corbelled ring, then the cone.
      wash(ctx, rect(L - 8, top - 10, R - L + 16, 14, 4), "#bdb9b0", { alpha: 1, edge: 0.4, light: 0.3 });
      const cone = poly([
        [L - 12, top - 6],
        [W / 2, top - 118],
        [R + 12, top - 6],
      ]);
      wash(ctx, cone, SLATE, { alpha: 1, edge: 0.4, light: 0.25 });
      ctx.save();
      ctx.clip(cone);
      for (let y = top - 110; y < top; y += 8) line(ctx, curve(L - 12, y + 4, R + 12, y + 4, 4), SLATE_DEEP, 0.8, 0.5);
      ctx.restore();
      line(ctx, curve(W / 2, top - 118, W / 2, top - 136, 0), IRON, 1.6, 1);
      // A little pennant on top.
      const pen = poly([
        [W / 2, top - 136],
        [W / 2 + 18, top - 131],
        [W / 2, top - 126],
      ]);
      wash(ctx, pen, "#e9e6df", { alpha: 1, edge: 0.4 });
    } else if (kind === "crenel") {
      merlons(ctx, r, L - 6, top + 2, R - L + 12, { h: 18, mw: 18, gap: 11 });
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
    grime(ctx, r, L, foot, R - L);
    // A door at its foot (somebody lives in it).
    if (door) {
      const rr = rng(9450 + seed);
      oakDoors(ctx, rr, W / 2, H - 12, 34, 58, { pair: false });
    }
  }, { snow: kind === "cone" ? 6 : 12, ...(door ? { door: { x: W / 2 - 17, y: H - 12 - 58, w: 34, h: 58, round: true } } : {}) });
}

// ---------------------------------------------------------------------------
// The gatehouse

/** The gatehouse: two square towers, the arch between, its portcullis drawn up, the banner over it. */
export const GATEHOUSE: SpriteDef = spr(
  "tb-gatehouse",
  330,
  380,
  165,
  368,
  (ctx) => {
    const r = rng(9500);
    const foot = 368;
    shadow(ctx, 165, foot + 2, 160, 12, 0.3);
    granite(ctx, r, 80, 120, 170, foot - 120, { course: 16, long: 30 });
    for (const tx of [6, 238]) {
      granite(ctx, r, tx, 70, 86, foot - 70, { course: 16, long: 26, tint: 0.04 });
      merlons(ctx, r, tx, 70, 86, { h: 18, mw: 18, gap: 12, tint: 0.04 });
      slit(ctx, tx + 43, 130, 34);
      slit(ctx, tx + 43, 230, 28);
    }
    merlons(ctx, r, 92, 120, 146, { h: 18, mw: 20, gap: 12 });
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
      line(ctx, curve(165 + Math.cos(a) * 48, 236 + Math.sin(a) * 48, 165 + Math.cos(a) * 62, 236 + Math.sin(a) * 62, 0), MORTAR, 1.2, 0.7);
    }
    banner(ctx, 146, 132, 38, 50, STARK, 0);
    grime(ctx, r, 6, foot, 318);
    icicles(ctx, r, 96, 234, 122, 7);
  },
  { snow: 12 },
);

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

/** An arched gate in a wall, through to the godswood (or anywhere): old stone, ivy, an iron gate swung open. */
export function archGate(seed = 1, w = 150): SpriteDef {
  return spr(`tb-archgate-${seed}-${w}`, w, 200, w / 2, 190, (ctx) => {
    const r = rng(9800 + seed);
    const foot = 190;
    granite(ctx, r, 0, 40, w, foot - 40, { course: 14, long: 22, tint: 0.02, rough: true });
    merlons(ctx, r, 0, 40, w, { h: 16, mw: 18, gap: 12, tint: 0.02 });
    const cx = w / 2;
    const arch = new Path2D();
    arch.moveTo(cx - 30, foot);
    arch.lineTo(cx - 30, 104);
    arch.arc(cx, 104, 30, Math.PI, 0);
    arch.lineTo(cx + 30, foot);
    arch.closePath();
    wash(ctx, arch, "#3e4a3b", { alpha: 1, edge: 0.3 });
    ctx.save();
    ctx.clip(arch);
    // Trees beyond: dark green and the white of a weirwood trunk.
    for (let i = 0; i < 6; i++) wash(ctx, blob(r, cx + between(r, -30, 30), between(r, 80, 150), 18, 22), pick(r, ["#304636", "#3b5640", "#2a3d30"]), { alpha: 0.9, edge: 0.2 });
    wash(ctx, rect(cx + 6, 110, 8, 80, 3), "#e8e2d6", { alpha: 0.9, edge: 0.3 });
    wash(ctx, blob(r, cx + 12, 104, 16, 10), "#b33a2e", { alpha: 0.85, edge: 0.3 });
    ctx.restore();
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
    // Ivy over the stone.
    for (let i = 0; i < 40; i++) {
      const x = between(r, 0, w);
      const y = between(r, 44, 120);
      if (Math.abs(x - cx) < 34 && y > 70) continue;
      wash(ctx, ellipse(x, y, 3.2, 2.4), pick(r, ["#4f6b43", "#5f7b4f", "#3f5a3a"]), { alpha: 0.85, edge: 0.3, soft: 0 });
    }
  }, { snow: 10 });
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
