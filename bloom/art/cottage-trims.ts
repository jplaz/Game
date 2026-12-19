/*
 * What she's put up on the front of her cottage (content/cottage-trims.ts), painted onto the
 * cottage's own picture (art/structures.ts) in its own units: 400 across and 360 down, the
 * cottage's foot at (200, 336). Along the eaves (string lights, colored lights, bunting, a fir or a
 * wildflower garland), on the door (a wreath of flowers or holly, a willow heart, dried lavender),
 * around the door (fir and berries, little lights, climbing roses), in the windows (candles, paper
 * stars, little wreaths) and by the step (lanterns, pumpkins, little fir trees in pots).
 */
import { between, pick, rng, shade } from "../engine/core";
import { blob, ellipse, leaf, line, petal, poly, rect, shadow, wash, type Ctx } from "../engine/paint";
import { TRIM_SPOTS, glows, type Trims } from "../content/cottage-trims";

type Pt = readonly [number, number];

// ---------------------------------------------------------------------------
// Where things go on the cottage

/** The bottom edge of the thatch, as drawThatch draws it: the three curves along its underside. */
const EAVES_EDGE: readonly (readonly [Pt, Pt, Pt])[] = [
  [[364, 189], [368, 202], [284, 205]],
  [[284, 205], [200, 208], [116, 205]],
  [[116, 205], [32, 202], [36, 189]],
];
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
const EAVES_PTS: Pt[] = EAVES_EDGE.flatMap(([a, c, b]) => Array.from({ length: 41 }, (_, i) => quad(a, c, b, i / 40))).sort((p, q) => p[0] - q[0]);
/** How far down the thatch comes at x. */
export function eavesY(x: number): number {
  const pts = EAVES_PTS;
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (x <= b[0]) return b[0] === a[0] ? b[1] : a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
}

/** Where the eaves things hang from (just under the thatch, from one corner of the walls to the other). */
const HOOKS: Pt[] = [60, 108, 156, 200, 244, 292, 340].map((x) => [x, eavesY(x) + 1]);
/** How far each swag dips between two hooks. */
const SAG = 8;
/** Each swag along the eaves, as points along it. */
const SWAGS: Pt[][] = HOOKS.slice(1).map((b, i) => {
  const a = HOOKS[i]!;
  const c: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + SAG * 2];
  return Array.from({ length: 25 }, (_, k) => quad(a, c, b, k / 24));
});

/** The door's stone surround, just outside its edge: up the left, over the arch, down the right. */
const FRAME: Pt[] = [
  ...Array.from({ length: 13 }, (_, k): Pt => [168, 321 - (k * 63) / 12]),
  ...Array.from({ length: 21 }, (_, k) => quad([168, 258], [200, 220], [232, 258], (k + 1) / 21)),
  ...Array.from({ length: 12 }, (_, k): Pt => [232, 258 + ((k + 1) * 63) / 12]),
];

/** The windows' glass (x, y, w, h), as drawWindow draws them. */
const WINDOWS = [92, 248].map((x) => ({ x, y: 236, w: 60, h: 52 }));
/** The middle of the bottom panes of each window. */
const LOW_PANES: number[] = WINDOWS.flatMap((g) => [g.x + 14.25, g.x + g.w - 14.25]);
/** The door wreath's middle and size. */
const WREATH = { x: 199.5, y: 284, r: 11.5 } as const;
/** Either side of the step, out past the potted topiary. */
const STEP_X = [128, 272] as const;
const GROUND = 337;

/** Points every `step` along a line of points, with the way it's heading there. */
function along(pts: readonly Pt[], step: number, offset = 0): { x: number; y: number; a: number }[] {
  const out: { x: number; y: number; a: number }[] = [];
  let next = offset;
  let gone = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next <= gone + len) {
      const u = len ? (next - gone) / len : 0;
      out.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, a: Math.atan2(b[1] - a[1], b[0] - a[0]) });
      next += step;
    }
    gone += len;
  }
  return out;
}

const stroke = (ctx: Ctx, pts: readonly Pt[], color: string, width: number, alpha = 1) => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  line(ctx, p, color, width, alpha);
};

/** A soft glow around a light (it's lit, so it shows a little even by day). */
function halo(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Little things

const FIR = ["#3f6b46", "#4f7d54", "#2f5638", "#5c8a5c"] as const;
const BERRY = "#c9473f";
const RIBBON = "#b8423c";
const BUNTING = ["#e39aa6", "#f6ecd6", "#9cbf9a", "#9cc3d9", "#f0d27a", "#c3aedb"] as const;
const BULBS = ["#e0574a", "#5fae6b", "#5b8fd6", "#f0b34a", "#e889b0"] as const;
const WILDFLOWERS = ["#f2c7d0", "#fbf3e4", "#f0d27a", "#b9a4d8", "#9cc3d9"] as const;
const ROSES = ["#e48aa0", "#d9667e", "#f2b8c6"] as const;
const LAVENDER = ["#8e7cc3", "#a294c6", "#6f5fa8"] as const;

/** A light bulb hanging from its wire at (x, y). */
function bulb(ctx: Ctx, x: number, y: number, color: string | null) {
  const glowRgb = color ? "255,236,200" : "255,226,150";
  halo(ctx, x, y + 3, 6.5, glowRgb, color ? 0.22 : 0.4);
  ctx.save();
  ctx.fillStyle = "#4a3e33";
  ctx.fillRect(x - 0.9, y - 0.2, 1.8, 1.8);
  ctx.restore();
  wash(ctx, ellipse(x, y + 3.4, 2.1, 2.9), color ?? "#ffe7a3", { alpha: 0.98, edge: 0.25, soft: 0.3, grainAmt: 0, light: 0.4 });
  wash(ctx, ellipse(x - 0.5, y + 2.8, 0.9, 1.3), color ? shade(color, 0.55) : "#fffbe6", { alpha: 0.85, edge: 0, soft: 0.2, grainAmt: 0 });
}

/** A rope of fir along a line of points, thick or thin, with berries here and there. */
function firRope(ctx: Ctx, r: () => number, pts: readonly Pt[], width: number, berries: boolean) {
  for (const p of along(pts, 2.2)) {
    for (let k = 0; k < 3; k++) {
      const ang = p.a + Math.PI / 2 + between(r, -1.1, 1.1) + (k % 2 ? Math.PI : 0);
      const len = between(r, width * 0.45, width * 0.75);
      const dx = between(r, -1, 1);
      const dy = between(r, -1, 1);
      const path = new Path2D();
      path.moveTo(p.x + dx, p.y + dy);
      path.lineTo(p.x + dx + Math.cos(ang) * len, p.y + dy + Math.sin(ang) * len);
      line(ctx, path, pick(r, FIR), 1.25, 0.9);
    }
  }
  for (const p of along(pts, 3.4, 1)) wash(ctx, blob(r, p.x, p.y, width * 0.36, width * 0.3, 0.25, 7), pick(r, FIR), { alpha: 0.5, edge: 0.2, soft: 0.4, grainAmt: 0 });
  if (!berries) return;
  for (const p of along(pts, 9, 4)) {
    for (let k = 0; k < 3; k++) {
      const bx = p.x + between(r, -2.4, 2.4);
      const by = p.y + between(r, -2, 2.4);
      wash(ctx, ellipse(bx, by, 1.45, 1.45), BERRY, { alpha: 0.98, edge: 0.3, soft: 0.2, grainAmt: 0, light: 0.5 });
    }
  }
}

/** A ribbon bow at (x, y). */
function bow(ctx: Ctx, x: number, y: number, size: number, color: string) {
  const loops = [poly([[x, y], [x - size, y - size * 0.6], [x - size * 0.95, y + size * 0.55]]), poly([[x, y], [x + size, y - size * 0.6], [x + size * 0.95, y + size * 0.55]])];
  for (const l of loops) wash(ctx, l, color, { alpha: 0.98, edge: 0.35, soft: 0.3, grainAmt: 0, light: 0.35 });
  const tails = new Path2D();
  tails.moveTo(x, y);
  tails.lineTo(x - size * 0.55, y + size * 1.5);
  tails.moveTo(x, y);
  tails.lineTo(x + size * 0.6, y + size * 1.45);
  line(ctx, tails, color, size * 0.42, 0.95);
  wash(ctx, ellipse(x, y, size * 0.32, size * 0.32), shade(color, -0.15), { alpha: 1, edge: 0.2, soft: 0, grainAmt: 0 });
}

/** A little five-petaled flower. */
function flower(ctx: Ctx, x: number, y: number, size: number, color: string, turn: number) {
  for (let k = 0; k < 5; k++) wash(ctx, petal(x, y, size, size * 0.62, turn + (k / 5) * Math.PI * 2), color, { alpha: 0.96, edge: 0.3, soft: 0, grainAmt: 0 });
  wash(ctx, ellipse(x, y, size * 0.34, size * 0.34), "#e8b84a", { alpha: 1, edge: 0.2, soft: 0, grainAmt: 0 });
}

/** A small rose: a round of petals curled into the middle. */
function rose(ctx: Ctx, r: () => number, x: number, y: number, size: number) {
  const c = pick(r, ROSES);
  wash(ctx, blob(r, x, y, size, size * 0.9, 0.12, 9), c, { alpha: 0.97, edge: 0.4, soft: 0.3, grainAmt: 0, light: 0.4 });
  const curl = new Path2D();
  curl.arc(x, y, size * 0.5, 0.3, 4.6);
  line(ctx, curl, shade(c, -0.3), 0.8, 0.8);
}

/** A ring wreath around (x, y): leaves all round, then whatever's tucked in it. */
function ringOfLeaves(ctx: Ctx, r: () => number, x: number, y: number, rad: number, colors: readonly string[], spiky: boolean) {
  // (A round of greenery under the leaves, so it reads as a wreath.)
  const ring = new Path2D();
  ring.arc(x, y, rad, 0, Math.PI * 2);
  line(ctx, ring, shade(colors[0]!, -0.12), rad * 0.42, 0.9);
  const n = Math.round(rad * 3.4);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const lx = x + Math.cos(t) * rad;
    const ly = y + Math.sin(t) * rad;
    const ang = t + Math.PI / 2 + between(r, -0.5, 0.5) + (i % 2 ? 0.9 : -0.9);
    wash(ctx, leaf(lx, ly, rad * (spiky ? 0.55 : 0.5), rad * 0.16, ang, spiky ? 0 : 0.2), pick(r, colors), { alpha: 0.95, edge: 0.3, soft: 0, grainAmt: 0 });
  }
}

/** A five-pointed star. */
function star(x: number, y: number, rOut: number, rIn: number, turn = 0): Path2D {
  const pts: [number, number][] = [];
  for (let k = 0; k < 10; k++) {
    const t = turn - Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? rIn : rOut;
    pts.push([x + Math.cos(t) * rr, y + Math.sin(t) * rr]);
  }
  return poly(pts);
}

// ---------------------------------------------------------------------------
// Each place

/** On the wall: what's in the windows, on the door and around it (drawn before the climbing plants and the thatch). */
export function drawWallTrims(ctx: Ctx, t: Trims) {
  const r = rng(5151);
  // In the windows.
  if (t.windows === "candles") {
    for (const cx of LOW_PANES) {
      const bottom = 288;
      halo(ctx, cx, bottom - 15, 11, "255,214,140", 0.55);
      wash(ctx, ellipse(cx, bottom - 1, 4.6, 1.5), "#c9a45a", { alpha: 0.98, edge: 0.3, soft: 0, grainAmt: 0 });
      wash(ctx, rect(cx - 2.4, bottom - 13, 4.8, 12, 1), "#f4ead2", { alpha: 0.99, edge: 0.3, soft: 0, grainAmt: 0, light: 0.3 });
      stroke(ctx, [[cx, bottom - 13], [cx, bottom - 14.6]], "#4a3e33", 0.7);
      wash(ctx, ellipse(cx, bottom - 17.2, 1.7, 3.1), "#ffc95c", { alpha: 0.98, edge: 0.2, soft: 0.4, grainAmt: 0 });
      wash(ctx, ellipse(cx, bottom - 16.6, 0.8, 1.6), "#fff5d2", { alpha: 1, edge: 0, soft: 0.2, grainAmt: 0 });
    }
  } else if (t.windows === "stars") {
    WINDOWS.forEach((g, wi) => {
      [g.x + 14.25, g.x + g.w - 14.25].forEach((sx, si) => {
        const sy = g.y + 13 + (si ? 1.5 : 0);
        stroke(ctx, [[sx, g.y], [sx, sy - 5.5]], "#efe6d2", 0.6, 0.9);
        const c = (wi + si) % 2 ? "#f3d98a" : "#fbf3e4";
        wash(ctx, star(sx, sy, 5.6, 2.5, (si - 0.5) * 0.2), c, { alpha: 0.98, edge: 0.45, soft: 0, grainAmt: 0, light: 0.3 });
      });
    });
  } else if (t.windows === "wreaths") {
    for (const g of WINDOWS) {
      const cx = g.x + g.w / 2;
      const cy = g.y + g.h / 2;
      stroke(ctx, [[cx, g.y - 3], [cx, cy - 9]], RIBBON, 1.3);
      ringOfLeaves(ctx, r, cx, cy, 7.4, FIR, false);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.6;
        wash(ctx, ellipse(cx + Math.cos(a) * 7.4, cy + Math.sin(a) * 7.4, 1.3, 1.3), BERRY, { alpha: 0.98, edge: 0.3, soft: 0, grainAmt: 0, light: 0.5 });
      }
      bow(ctx, cx, cy + 7.6, 3.2, RIBBON);
    }
  }

  // Around the door (over the bottom of its little thatched hood).
  if (t.frame === "fir") {
    firRope(ctx, r, FRAME, 9, true);
    bow(ctx, 200, 241, 4.6, RIBBON);
  } else if (t.frame === "lights") {
    stroke(ctx, FRAME, "#5b4a3a", 0.9, 0.8);
    for (const p of along(FRAME, 11, 4)) bulb(ctx, p.x, p.y, null);
  } else if (t.frame === "roses") {
    stroke(ctx, FRAME, "#6f5238", 1.3, 0.85);
    for (const p of along(FRAME, 3, 1)) {
      const side = p.x < 200 ? -1 : 1;
      wash(ctx, leaf(p.x, p.y, between(r, 4, 6.5), 2, p.a + (Math.PI / 2) * (r() < 0.5 ? 1 : -1) + between(r, -0.4, 0.4) * side), pick(r, ["#4f7d54", "#5c8a5c", "#3f6b46"]), { alpha: 0.92, edge: 0.25, soft: 0, grainAmt: 0 });
    }
    for (const p of along(FRAME, 9, 3)) {
      if (p.y > 312) continue;
      rose(ctx, r, p.x + between(r, -2, 2), p.y + between(r, -2, 2), between(r, 2.6, 3.6));
    }
  }

  // On the door.
  const { x: wx, y: wy, r: wr } = WREATH;
  if (t.door === "flowers") {
    stroke(ctx, [[wx, 266], [wx, wy - wr]], "#e39aa6", 1.2);
    ringOfLeaves(ctx, r, wx, wy, wr - 2.5, ["#5c8a5c", "#6f9a5a", "#4f7d54"], false);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + 0.2;
      flower(ctx, wx + Math.cos(a) * (wr - 2.5), wy + Math.sin(a) * (wr - 2.5), 2.5, WILDFLOWERS[k % WILDFLOWERS.length]!, a);
    }
    bow(ctx, wx, wy + wr - 1.5, 3.6, "#e39aa6");
  } else if (t.door === "holly") {
    stroke(ctx, [[wx, 266], [wx, wy - wr]], RIBBON, 1.3);
    ringOfLeaves(ctx, r, wx, wy, wr - 2.5, ["#2f5638", "#3f6b46", "#28492f"], true);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - 0.3;
      for (let j = 0; j < 3; j++) wash(ctx, ellipse(wx + Math.cos(a) * (wr - 2.5) + between(r, -1.6, 1.6), wy + Math.sin(a) * (wr - 2.5) + between(r, -1.6, 1.6), 1.4, 1.4), BERRY, { alpha: 0.98, edge: 0.3, soft: 0, grainAmt: 0, light: 0.5 });
    }
    bow(ctx, wx, wy + wr - 1.5, 4, RIBBON);
  } else if (t.door === "heart") {
    stroke(ctx, [[wx, 266], [wx, wy - 8]], "#efe6d2", 1.1);
    for (let s = 0; s < 5; s++) {
      const pts: Pt[] = [];
      const k = 0.72 + s * 0.035;
      for (let i = 0; i <= 60; i++) {
        const u = (i / 60) * Math.PI * 2;
        const hx = 16 * Math.sin(u) ** 3;
        const hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u));
        pts.push([wx + hx * k + Math.sin(i * 0.7 + s) * 0.5, wy + 1 + hy * k + Math.cos(i * 0.5 + s) * 0.5]);
      }
      stroke(ctx, pts, pick(r, ["#8a6a48", "#a5825c", "#6f5238"]), 1.05, 0.9);
    }
    for (let k = 0; k < 4; k++) wash(ctx, leaf(wx - 7 + k * 1.6, wy - 7.5, 4.2, 1.5, -1.2 + k * 0.6), "#5c8a5c", { alpha: 0.95, edge: 0.25, soft: 0, grainAmt: 0 });
    bow(ctx, wx, wy - 7.5, 2.8, "#efe6d2");
  } else if (t.door === "lavender") {
    // (A bundle hung upside down to dry: tied at the top, the flowers at the bottom.)
    const top = 270;
    for (let k = -4; k <= 4; k++) {
      const ex = wx + k * 1.5;
      const ey = top + 22 + Math.abs(k) * -0.6;
      stroke(ctx, [[wx + k * 0.3, top], [ex, ey]], "#7d8f6a", 0.9);
      for (let j = 0; j < 6; j++) wash(ctx, ellipse(ex + between(r, -0.8, 0.8), ey - 7 + j * 1.6, 1.15, 1.35), pick(r, LAVENDER), { alpha: 0.95, edge: 0.25, soft: 0, grainAmt: 0 });
    }
    stroke(ctx, [[wx, 266], [wx, top]], "#efe6d2", 1.1);
    bow(ctx, wx, top + 1.5, 3, "#efe6d2");
  }
}

/** Along the eaves (drawn over the edge of the thatch). */
export function drawEavesTrims(ctx: Ctx, t: Trims) {
  const r = rng(6262);
  const e = t.eaves;
  if (!e) return;
  if (e === "lights" || e === "colorlights") {
    for (const s of SWAGS) stroke(ctx, s, "#5b4a3a", 0.9, 0.85);
    let n = 0;
    for (const s of SWAGS) for (const p of along(s, 12, 6)) bulb(ctx, p.x, p.y, e === "colorlights" ? BULBS[n++ % BULBS.length]! : null);
  } else if (e === "bunting") {
    for (const s of SWAGS) stroke(ctx, s, "#8a7560", 0.9, 0.9);
    let n = 0;
    for (const s of SWAGS) {
      const marks = along(s, 10, 3);
      for (const p of marks) {
        const c = BUNTING[n++ % BUNTING.length]!;
        const ca = Math.cos(p.a);
        const sa = Math.sin(p.a);
        const flag = poly([
          [p.x - ca * 4.2, p.y - sa * 4.2],
          [p.x + ca * 4.2, p.y + sa * 4.2],
          [p.x - sa * -0.4, p.y + 10.5],
        ]);
        wash(ctx, flag, c, { alpha: 0.97, edge: 0.4, soft: 0.2, grainAmt: 0.1, light: 0.25 });
      }
    }
  } else if (e === "fir") {
    for (const s of SWAGS) firRope(ctx, r, s, 9, true);
    for (const h of HOOKS) bow(ctx, h[0], h[1] + 1, 4, RIBBON);
  } else if (e === "flowers") {
    for (const s of SWAGS) {
      for (const p of along(s, 2.6)) wash(ctx, leaf(p.x, p.y, between(r, 4, 6.5), 1.8, p.a + (Math.PI / 2) * (r() < 0.5 ? 1 : -1) + between(r, -0.6, 0.6)), pick(r, ["#6f9a5a", "#86ad6a", "#5d8a4f"]), { alpha: 0.9, edge: 0.25, soft: 0, grainAmt: 0 });
      let n = 0;
      for (const p of along(s, 6.5, 2)) flower(ctx, p.x + between(r, -1.5, 1.5), p.y + between(r, -1.5, 1.5), between(r, 2.2, 2.9), WILDFLOWERS[n++ % WILDFLOWERS.length]!, r() * 6.28);
    }
  }
}

/** By the step, on the ground (drawn last, in front of everything else). */
export function drawStepTrims(ctx: Ctx, t: Trims) {
  const r = rng(7373);
  for (const [i, cx] of STEP_X.entries()) {
    if (t.step === "lanterns") {
      shadow(ctx, cx, GROUND, 9, 2.4, 0.22);
      halo(ctx, cx, GROUND - 11, 16, "255,214,140", 0.42);
      wash(ctx, rect(cx - 6.5, GROUND - 4, 13, 3.2, 1), "#3d3a36", { alpha: 0.98, edge: 0.3, soft: 0, grainAmt: 0 });
      const glass = ctx.createLinearGradient(0, GROUND - 19, 0, GROUND - 4);
      glass.addColorStop(0, "#ffeab8");
      glass.addColorStop(1, "#f4c66e");
      ctx.save();
      ctx.fillStyle = glass;
      ctx.globalAlpha = 0.95;
      ctx.fillRect(cx - 5.2, GROUND - 19, 10.4, 15);
      ctx.restore();
      wash(ctx, rect(cx - 1.6, GROUND - 10.5, 3.2, 6.5, 0.6), "#f7efdc", { alpha: 0.98, edge: 0.2, soft: 0, grainAmt: 0 });
      wash(ctx, ellipse(cx, GROUND - 12.6, 1.1, 2), "#fff1c2", { alpha: 1, edge: 0, soft: 0.3, grainAmt: 0 });
      for (const fx of [cx - 5.6, cx + 5.6]) stroke(ctx, [[fx, GROUND - 4], [fx, GROUND - 19.5]], "#3d3a36", 1.4);
      stroke(ctx, [[cx - 5.6, GROUND - 11.5], [cx + 5.6, GROUND - 11.5]], "#3d3a36", 0.7, 0.7);
      wash(ctx, poly([[cx - 7.6, GROUND - 19], [cx, GROUND - 26.5], [cx + 7.6, GROUND - 19]]), "#3d3a36", { alpha: 0.98, edge: 0.3, soft: 0, grainAmt: 0, light: 0.2 });
      const ring = new Path2D();
      ring.arc(cx, GROUND - 29, 2.3, 0, Math.PI * 2);
      line(ctx, ring, "#3d3a36", 1.1);
    } else if (t.step === "pumpkins") {
      const dir = i ? -1 : 1;
      shadow(ctx, cx + dir * 2, GROUND, 13, 3, 0.22);
      const parts: [number, number, number, number, string][] = [
        [cx - dir * 3, GROUND - 6.5, 9.5, 6.8, "#e08a3c"],
        [cx + dir * 9, GROUND - 4.4, 5.8, 4.4, i ? "#efe3c8" : "#f0b26a"],
      ];
      for (const [px, py, rx, ry, c] of parts) {
        wash(ctx, ellipse(px, py, rx, ry), c, { alpha: 0.98, edge: 0.4, soft: 0.2, grainAmt: 0.1, light: 0.45 });
        for (const k of [-0.5, 0, 0.5]) {
          const rib = new Path2D();
          rib.moveTo(px + k * rx * 0.9, py - ry * 0.92);
          rib.quadraticCurveTo(px + k * rx * 1.5, py, px + k * rx * 0.9, py + ry * 0.92);
          line(ctx, rib, shade(c, -0.28), 0.8, 0.6);
        }
        stroke(ctx, [[px, py - ry + 0.5], [px + dir * 1.2, py - ry - 2.6]], "#6b5a3a", 1.6);
      }
    } else if (t.step === "firs") {
      shadow(ctx, cx, GROUND, 9, 2.4, 0.22);
      wash(ctx, poly([[cx - 6.6, GROUND - 13], [cx + 6.6, GROUND - 13], [cx + 5.2, GROUND - 1], [cx - 5.2, GROUND - 1]]), "#c27f5f", { alpha: 0.98, edge: 0.45, soft: 0, grainAmt: 0.15, light: 0.35 });
      wash(ctx, rect(cx - 7.6, GROUND - 15.5, 15.2, 3.6, 1), shade("#c27f5f", -0.08), { alpha: 0.98, edge: 0.4, soft: 0, grainAmt: 0, light: 0.3 });
      const tiers: [number, number, number][] = [
        [GROUND - 15, 11.5, 19],
        [GROUND - 24, 9.4, 17],
        [GROUND - 32, 6.8, 15],
      ];
      for (const [base, half, h] of tiers) {
        wash(ctx, poly([[cx - half, base], [cx, base - h], [cx + half, base]]), pick(r, ["#3f6b46", "#355f3d"]), { alpha: 0.98, edge: 0.35, soft: 0.2, grainAmt: 0.1, light: 0.3 });
        for (let k = 0; k < 7; k++) {
          const nx = cx + between(r, -half * 0.8, half * 0.8);
          const ny = base - between(r, 1, h * 0.6);
          stroke(ctx, [[nx, ny], [nx + between(r, -2, 2), ny + 2.6]], pick(r, ["#5c8a5c", "#2f5638"]), 0.9, 0.8);
        }
      }
    }
  }
}

/** All of it, in the order it's drawn (for a picture of just the trims). */
export function drawTrims(ctx: Ctx, t: Trims) {
  drawWallTrims(ctx, t);
  drawEavesTrims(ctx, t);
  drawStepTrims(ctx, t);
}

/** A short key for the cottage's picture with these up ("elights-dholly"), or "" for none. */
export function trimsKey(t: Trims): string {
  return TRIM_SPOTS.flatMap((s) => (t[s] ? [`${s[0]}${t[s]}`] : [])).join("-");
}

/** A glow in the evening: where (in the cottage's picture), how far it reaches, and its color. */
export type TrimGlow = { x: number; y: number; r: number; color: readonly [number, number, number] };
const WARM_BULB = [255, 224, 164] as const;
const COLORED_GLOWS = [
  [255, 186, 168],
  [196, 238, 196],
  [190, 210, 255],
  [255, 222, 150],
] as const;
/** What glows once it's getting dark: the lights, the candles in the windows and the lanterns. */
export function trimGlows(t: Trims): TrimGlow[] {
  const out: TrimGlow[] = [];
  if (glows("eaves", t.eaves)) SWAGS.forEach((s, i) => {
    const m = s[Math.floor(s.length / 2)]!;
    out.push({ x: m[0], y: m[1] + 4, r: 58, color: t.eaves === "colorlights" ? COLORED_GLOWS[i % COLORED_GLOWS.length]! : WARM_BULB });
  });
  if (glows("frame", t.frame)) for (const [x, y] of [[168, 296], [200, 242], [232, 296]] as const) out.push({ x, y, r: 46, color: WARM_BULB });
  if (glows("windows", t.windows)) for (const x of LOW_PANES) out.push({ x, y: 272, r: 40, color: WARM_BULB });
  if (glows("step", t.step)) for (const x of STEP_X) out.push({ x, y: GROUND - 12, r: 60, color: WARM_BULB });
  return out;
}
