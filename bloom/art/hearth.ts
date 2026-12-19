/*
 * The makings of a cottage fire, shared by the pictures of her fireplace (front-on, and turned along
 * a wall): old stones laid in rough courses, the iron basket with its logs, and the flames.
 */
import { between, pick, shade } from "../engine/core";
import { curve, ellipse, glow, line, rect, wash, type Ctx } from "../engine/paint";

export const STONE = "#cfc3ab";
const STONES = ["#c4b79e", "#d9cdb6", "#b9ad94", "#cfc3ab", "#d6c9b0"];
const IRON = "#3a3836";

/**
 * A face of old stones in rough courses, each stone a little different from its neighbors, the mortar
 * showing between. `tint` darkens (or lightens) the whole face; `long` is about how long a stone is.
 */
export function stonework(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, o: { course?: number; tint?: number; long?: number; radius?: number } = {}) {
  const { course = 10, tint = 0, long = 11, radius = 2 } = o;
  wash(ctx, rect(x, y, w, h, radius), shade(STONE, -0.2 + tint), { alpha: 1, edge: 0.4, grainAmt: 0.3, soft: 0.4 });
  const rows = Math.max(1, Math.round(h / course));
  const rh = h / rows;
  for (let j = 0; j < rows; j++) {
    const end = x + w - 0.9;
    let cx = x + 0.9;
    let first = true;
    while (cx < end - 2.5) {
      let sw = between(r, long * 0.75, long * 1.5);
      if (first && j % 2) sw *= 0.55;
      first = false;
      // (No slivers: a stone that would leave less than a third of one runs on to the end.)
      if (end - (cx + sw) < long * 0.4) sw = end - cx;
      const col = shade(pick(r, STONES), tint + between(r, -0.03, 0.03));
      wash(ctx, rect(cx, y + j * rh + 0.7, sw - 1.1, rh - 1.3, 2.2), col, { alpha: 1, edge: 0.42, light: 0.28, grainAmt: 0.32, soft: 0.2, box: [cx, y + j * rh, sw, rh] });
      cx += sw;
    }
  }
}

/** One tongue of flame, from a base `hw` each side of `x` up to a tip `h` above, leaning by `lean`. */
function tongue(ctx: Ctx, x: number, base: number, hw: number, h: number, lean: number, col: string, alpha: number) {
  const tip = x + lean * h;
  const p = new Path2D();
  p.moveTo(x - hw, base);
  p.bezierCurveTo(x - hw * 1.35, base - h * 0.4, x - hw * 0.15 + lean * h * 0.45, base - h * 0.62, tip, base - h);
  p.bezierCurveTo(x + hw * 0.55 + lean * h * 0.45, base - h * 0.6, x + hw * 1.35, base - h * 0.36, x + hw, base);
  p.closePath();
  wash(ctx, p, col, { alpha, edge: 0, soft: 0.9, grainAmt: 0 });
}

/**
 * A fire: its flames `w` wide at the foot and up to `h` tall, the tallest in the middle, deep orange
 * outside and pale at the heart. `lean` tips them to one side (a draft up the flue).
 */
export function flames(ctx: Ctx, cx: number, base: number, w: number, h: number, lean = 0) {
  const u = w / 2;
  glow(ctx, cx + lean * h * 0.3, base - h * 0.4, Math.max(w, h) * 0.75, "#ffb45a", 0.5);
  for (const [dx, hw, hh, col, a] of [
    [-0.62, 0.36, 0.58, "#e8813a", 0.9],
    [0.6, 0.38, 0.5, "#e8813a", 0.9],
    [0.02, 0.56, 1, "#ee9440", 0.92],
    [-0.36, 0.34, 0.72, "#f2a74a", 0.94],
    [0.38, 0.32, 0.64, "#f2a74a", 0.94],
    [0.02, 0.4, 0.8, "#f6c45a", 0.95],
    [-0.24, 0.22, 0.5, "#fbe08a", 0.95],
    [0.24, 0.2, 0.44, "#fbe08a", 0.95],
    [0.02, 0.2, 0.52, "#fff3c8", 0.95],
  ] as const) tongue(ctx, cx + dx * u, base, hw * u, hh * h, lean, col, a);
}

/** A log seen end-on: bark, pale wood, a ring or two. */
export function logEnd(ctx: Ctx, x: number, y: number, rad: number, lit = 0) {
  wash(ctx, ellipse(x, y, rad, rad * 0.94), "#6a4a34", { alpha: 1, edge: 0.5, soft: 0.2 });
  wash(ctx, ellipse(x, y, rad * 0.74, rad * 0.7), shade("#c79b6c", lit), { alpha: 1, edge: 0.3, light: 0.3, soft: 0 });
  line(ctx, ellipse(x, y, rad * 0.4, rad * 0.38), "rgba(110,70,40,0.5)", 0.6, 1);
}

/**
 * The fire basket: wrought iron on two feet, upright bars between a bottom rail and a top one, a
 * knob on each end post; the logs laid in it, and the embers glowing through the bars. `(x, y)` is
 * the middle of its foot; `ends` draws the logs end-on (the basket seen from its end).
 */
export function fireBasket(ctx: Ctx, x: number, y: number, w: number, h: number, ends = false) {
  const x0 = x - w / 2;
  const top = y - h;
  // The embers, and the logs.
  glow(ctx, x, y - h * 0.5, w * 0.55, "#ff9a3a", 0.55);
  wash(ctx, rect(x0 + 1.5, y - h * 0.62, w - 3, h * 0.42, 2), "#b8501e", { alpha: 0.95, edge: 0.2, soft: 0.6, grainAmt: 0.3 });
  if (ends) {
    const rad = Math.min(4.6, w * 0.2);
    logEnd(ctx, x - w * 0.22, y - h * 0.62, rad, -0.1);
    logEnd(ctx, x + w * 0.2, y - h * 0.6, rad * 0.92, -0.05);
    logEnd(ctx, x - w * 0.02, y - h * 0.62 - rad * 1.2, rad * 0.96, 0.08);
  } else {
    wash(ctx, rect(x0 + 1, y - h * 0.84, w - 2, h * 0.36, h * 0.18), "#6f4c34", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
    wash(ctx, rect(x0 + w * 0.12, y - h * 1.12, w * 0.76, h * 0.34, h * 0.17), "#7d573b", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
    for (const lx of [x0 + 1.6, x0 + w - 1.6]) wash(ctx, ellipse(lx, y - h * 0.66, h * 0.1, h * 0.17), "#c79b6c", { alpha: 1, edge: 0.3, soft: 0 });
  }
  for (let i = 0; i < 4; i++) wash(ctx, ellipse(x0 + w * (0.2 + i * 0.2), y - h * 0.36 + (i % 2), 1.5, 1.1), i % 2 ? "#ffd27a" : "#ff8a3a", { alpha: 0.95, edge: 0, soft: 0.8, grainAmt: 0 });
  // The iron: feet, rails, bars, and the end posts with their knobs.
  for (const fx of [x0 + w * 0.14, x0 + w * 0.86]) line(ctx, curve(fx, y - h * 0.26, fx + (fx < x ? -1.6 : 1.6), y, 0), IRON, 1.8, 1);
  line(ctx, curve(x0, y - h * 0.28, x0 + w, y - h * 0.28, 0), IRON, 1.8, 1);
  line(ctx, curve(x0 - 0.6, y - h * 0.82, x0 + w + 0.6, y - h * 0.82, 0), IRON, 1.5, 1);
  const bars = Math.max(3, Math.round(w / 5.5));
  for (let i = 0; i <= bars; i++) {
    const bx = x0 + (w * i) / bars;
    const post = i === 0 || i === bars;
    line(ctx, curve(bx, y - h * 0.26, bx + (post ? (i ? 0.8 : -0.8) : 0), post ? top : y - h * 0.82, 0), IRON, post ? 1.8 : 1.1, 1);
    if (post) wash(ctx, ellipse(bx + (i ? 0.8 : -0.8), top - 1.2, 1.7, 1.7), shade(IRON, 0.12), { alpha: 1, edge: 0.4, light: 0.4, soft: 0 });
  }
}
