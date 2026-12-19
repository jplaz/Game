/*
 * The way out of a room: the doorway through the wall nearest us, seen from above like that wall is.
 * The oak threshold on the room's side, the two jambs, the worn stone step through the thickness of
 * the wall with a mat on it, the door itself standing open at the left, and beyond the step a strip
 * of whatever is outside, in the sun. One drawing for every house; only the door's paint and what's
 * outside change (and, by the sea, the step may be scrubbed boards and the frame painted). Drawn for
 * a picture 104 by 60 whose foot is (52, 56).
 */
import { between, pick, rng, shade } from "../engine/core";
import { curve, ellipse, glow, line, poly, rect, wash, type Ctx } from "../engine/paint";

/** What lies outside the door. */
export type Outside = "garden" | "snow" | "sand" | "lake" | "hills" | "quay";

const GROUND: Record<Outside, readonly [string, string]> = {
  garden: ["#b9d09a", "#9dbb80"],
  snow: ["#f4f7fb", "#dfe8f1"],
  sand: ["#eadcb4", "#dcc994"],
  lake: ["#b9d09a", "#9fc0c9"],
  hills: ["#e6cf96", "#d6b77a"],
  quay: ["#d2ccbf", "#bdb7aa"],
};

export type Doorway = {
  /** The door's paint. */
  col: string;
  outside?: Outside;
  latch?: "iron" | "brass";
  seed?: number;
  /** Every other board of the door painted this, as a beach hut's is. */
  stripe?: string;
  /** The frame's paint (left alone, it's oak). */
  frame?: string;
  /** What the step is made of (worn stone, unless it says scrubbed boards). */
  step?: "stone" | "boards";
};

function fill(ctx: Ctx, path: Path2D, color: string) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

export function doorway(ctx: Ctx, o: Doorway) {
  const outside = o.outside ?? "garden";
  const r = rng(o.seed ?? 31);
  ctx.save();
  ctx.clip(rect(10, 3, 84, 54, 1.5));
  // Outside, beyond the step.
  const [far, near] = GROUND[outside];
  const g = ctx.createLinearGradient(0, 44, 0, 57);
  g.addColorStop(0, far);
  g.addColorStop(1, near);
  ctx.fillStyle = g;
  ctx.fillRect(10, 40, 84, 18);
  if (outside === "garden" || outside === "lake") {
    for (let i = 0; i < 16; i++) {
      const x = between(r, 12, 92);
      const y = between(r, 49.5, 56.5);
      line(ctx, curve(x, y, x + between(r, -1.2, 1.2), y - between(r, 2, 3.6), 0.4), pick(r, ["#7fa36a", "#8fb878", "#6f9460"]), 1, 0.9);
    }
    for (const [x, y, c] of [
      [17, 52.6, "#e8a0a8"],
      [23.4, 55, "#fbf6ea"],
      [29, 51.8, "#f3df9a"],
      [75.6, 52.2, "#fbf6ea"],
      [82, 54.8, "#e8a0a8"],
      [88.6, 52, "#b9a6d8"],
    ] as const) {
      wash(ctx, ellipse(x, y, 1.7, 1.5), c, { alpha: 1, edge: 0.3, soft: 0.2 });
      wash(ctx, ellipse(x, y, 0.6, 0.5), "#e7b24a", { alpha: 1, edge: 0, soft: 0 });
    }
  }
  if (outside === "sand" || outside === "hills") {
    for (let i = 0; i < 9; i++) {
      const x = i < 5 ? between(r, 12, 34) : between(r, 70, 92);
      const y = between(r, 51, 56.5);
      line(ctx, curve(x, y, x + between(r, -2, 2), y - between(r, 3, 5), 0.8), outside === "sand" ? "#a9b58a" : "#b89a5c", 1, 0.9);
    }
  }
  if (outside === "snow") for (let i = 0; i < 12; i++) wash(ctx, ellipse(between(r, 12, 92), between(r, 49.5, 56.5), between(r, 1.5, 3.4), 0.8), "#ffffff", { alpha: 0.9, edge: 0, soft: 0.6 });
  if (outside === "quay") {
    // The quay's setts, its edge, and the harbor's water lapping below it.
    for (let row = 0; row < 2; row++) {
      for (let x = 10 - row * 3.6; x < 94; x += 7.2) {
        const sett = rect(x + 0.4, 48.9 + row * 3 + 0.3, 6.4, 2.4, 0.9);
        const c = pick(r, ["#c4bdb0", "#b9b3a6", "#d6d0c3", "#aea89b"]);
        fill(ctx, sett, c);
        wash(ctx, sett, c, { alpha: 1, edge: 0.3, grainAmt: 0.3, soft: 0.1, box: [x, 48.9 + row * 3, 7.2, 3] });
      }
    }
    fill(ctx, rect(10, 54.9, 84, 3.4, 0), "#7fb3be");
    line(ctx, curve(10, 55, 94, 55, 0), "#8d877a", 1.1, 1);
    for (const [x, w] of [
      [16, 14],
      [44, 9],
      [66, 18],
    ] as const) line(ctx, curve(x, 56.6, x + w, 56.6, 0), "#eef7f6", 0.7, 0.75);
  }
  // The path away from the step: two stepping stones (trodden snow, where it's snowing; on the quay, the setts run right up to it).
  const stone = outside === "snow" ? "#d3deea" : outside === "sand" ? "#cdb98a" : "#d9cfb8";
  for (const [x, y, w] of outside === "quay"
    ? []
    : ([
        [52, 52.2, 12],
        [53.4, 57.4, 14],
      ] as const)) {
    fill(ctx, ellipse(x, y, w, 2.5), stone);
    wash(ctx, ellipse(x, y, w, 2.5), stone, { alpha: 1, edge: 0.35, grainAmt: 0.3, soft: 0.3, box: [x - w, y - 2.5, w * 2, 5] });
  }
  // The step: worn flags through the thickness of the wall (or scrubbed boards), brighter toward the open air.
  if (o.step === "boards") {
    fill(ctx, rect(10, 3, 84, 45.4, 0), "#bfae8c");
    const boards = ["#dccfae", "#d5c7a4", "#e2d6b8", "#d9cba9"];
    for (let i = 0; i < 6; i++) {
      const y = 3 + i * 7.6;
      wash(ctx, rect(10, y + 0.5, 84, 6.7, 0.6), pick(r, boards), { alpha: 1, edge: 0.26, light: 0.12, grainAmt: 0.4, soft: 0.2, box: [10, y, 84, 7.6] });
      // (Two nail heads where each board crosses a joist.)
      for (const x of [33.6, 85]) wash(ctx, ellipse(x + (i % 2) * 1.2, y + 3.8, 0.6, 0.6), "#8f8468", { alpha: 0.8, edge: 0, soft: 0 });
    }
  } else {
    fill(ctx, rect(10, 3, 84, 45.4, 0), "#c9bda2");
    const flags = ["#d9cfb8", "#d2c7ae", "#dfd6c1", "#d6cab0"];
    let fx = 10;
    for (const w of [30, 26, 28]) {
      for (const [y, h] of [
        [3, 23.4],
        [26.4, 22],
      ] as const) {
        const x0 = y === 3 ? fx : fx - (fx > 10 ? 9 : 0);
        const w0 = y === 3 ? w : w + (fx > 10 ? 9 : 0) - (fx + w < 94 ? 9 : 0);
        wash(ctx, rect(x0 + 0.6, y + 0.6, w0 - 1.2, h - 1.2, 1.6), pick(r, flags), { alpha: 1, edge: 0.3, light: 0.14, grainAmt: 0.34, soft: 0.2, box: [x0, y, w0, h] });
      }
      fx += w;
    }
  }
  const sun = ctx.createLinearGradient(0, 3, 0, 48);
  sun.addColorStop(0, "rgba(255,246,216,0)");
  sun.addColorStop(1, outside === "snow" ? "rgba(255,255,255,0.4)" : "rgba(255,246,216,0.42)");
  ctx.fillStyle = sun;
  ctx.fillRect(10, 3, 84, 45.4);
  line(ctx, curve(10, 48.6, 94, 48.6, 0), "rgba(96,84,64,0.5)", 1.4, 1);
  line(ctx, curve(10, 47.2, 94, 47.2, 0), "#f4ecd8", 0.9, 0.8);
  // The mat.
  const mat = rect(38, 15.4, 38, 20.6, 2.4);
  fill(ctx, mat, "#b08a5a");
  wash(ctx, mat, "#b08a5a", { alpha: 1, edge: 0.45, grainAmt: 0.5, soft: 0.3, box: [38, 15.4, 38, 20.6] });
  line(ctx, rect(40.6, 18, 32.8, 15.4, 1.4), "#8a6540", 1.1, 0.75);
  for (let i = 0; i < 26; i++) {
    const x = between(r, 41, 73);
    const y = between(r, 18.6, 33);
    line(ctx, curve(x, y, x + 0.4, y - 1.6, 0), pick(r, ["#c9a46a", "#96703f"]), 0.6, 0.7);
  }
  // The shadow the open door throws across the step.
  const sh = ctx.createLinearGradient(30, 0, 39, 0);
  sh.addColorStop(0, "rgba(60,46,30,0.3)");
  sh.addColorStop(1, "rgba(60,46,30,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(30, 3, 9, 45.4);
  ctx.restore();
  // The door, open at the left: its boards, the ledges and the brace across its inner face, its hinges and latch.
  const leaf = poly([
    [11.6, 4.6],
    [30.4, 1.4],
    [30.4, 55.4],
    [11.6, 56],
  ]);
  fill(ctx, leaf, o.col);
  wash(ctx, leaf, o.col, { alpha: 1, edge: 0.42, light: 0.3, soft: 0.2, box: [11.6, 1.4, 18.8, 54.6] });
  ctx.save();
  ctx.clip(leaf);
  if (o.stripe) {
    // (A beach hut's door: every other board in the second color.)
    fill(ctx, rect(17.8, 0, 6.3, 58, 0), o.stripe);
    wash(ctx, rect(17.8, 0, 6.3, 58, 0), o.stripe, { alpha: 1, edge: 0.2, light: 0.2, soft: 0.1, box: [17.8, 0, 6.3, 58] });
  }
  for (const x of [17.8, 24.1]) line(ctx, curve(x, 0, x, 57, 0), shade(o.col, -0.3), 0.8, 0.6);
  const ledge = (y: number) => poly([
    [11.6, y + 1.6],
    [30.4, y - 1.6],
    [30.4, y + 3.6],
    [11.6, y + 6.8],
  ]);
  line(ctx, curve(13, 43.4, 29, 13.6, 0), shade(o.col, -0.34), 5.4, 0.5);
  line(ctx, curve(13, 43.4, 29, 13.6, 0), shade(o.col, 0.14), 4, 1);
  for (const y of [8, 42]) {
    fill(ctx, ledge(y), shade(o.col, 0.14));
    line(ctx, ledge(y), shade(o.col, -0.34), 0.8, 0.7);
  }
  ctx.restore();
  line(ctx, leaf, shade(o.col, -0.42), 0.9, 0.7);
  for (const y of [11.4, 45.4]) {
    line(ctx, curve(11.4, y + 1.4, 18.6, y + 0.2, 0), "#2f2c2a", 1.9, 1);
    wash(ctx, ellipse(12.4, y + 1.3, 1.3, 1.3), "#2f2c2a", { alpha: 1, edge: 0.2, soft: 0 });
  }
  if (o.latch === "brass") {
    fill(ctx, ellipse(26.6, 29.4, 2, 2), "#c9a24a");
    wash(ctx, ellipse(26.6, 29.4, 2, 2), "#c9a24a", { alpha: 1, edge: 0.4, light: 0.5, soft: 0 });
  } else {
    line(ctx, curve(26.8, 25.6, 26.8, 33, 0), "#2f2c2a", 1.7, 1);
    line(ctx, curve(24.4, 29.2, 29.4, 28.6, 0), "#2f2c2a", 1.5, 1);
    wash(ctx, ellipse(26.8, 29, 1.5, 1.5), "#3d3936", { alpha: 1, edge: 0.3, soft: 0 });
  }
  // The jambs, and the threshold on the room's side (oak, unless the frame's painted).
  const jamb = o.frame ? shade(o.frame, -0.12) : "#6a4c36";
  const beam = o.frame ?? "#7a583e";
  for (const x of [7.6, 92.4]) {
    fill(ctx, rect(x, 2, 4, 50.6, 1.2), jamb);
    wash(ctx, rect(x, 2, 4, 50.6, 1.2), jamb, { alpha: 1, edge: 0.4, light: 0.2, grainAmt: 0.3, soft: 0.2, box: [x, 2, 4, 50.6] });
  }
  fill(ctx, rect(6.6, 0, 90.8, 6.4, 2), beam);
  wash(ctx, rect(6.6, 0, 90.8, 6.4, 2), beam, { alpha: 1, edge: 0.42, light: 0.25, grainAmt: 0.35, soft: 0.2, box: [6.6, 0, 90.8, 6.4] });
  line(ctx, curve(8.6, 1.4, 95.4, 1.4, 0), o.frame ? shade(o.frame, 0.3) : "#a98462", 0.9, 0.8);
  line(ctx, curve(8.6, 5.6, 95.4, 5.6, 0), o.frame ? shade(o.frame, -0.4) : "#4a3424", 0.8, 0.6);
  glow(ctx, 56, 34, 44, "#fff6d8", 0.26);
}
