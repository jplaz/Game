/*
 * The garden's own furniture of plants and stones: boxwood balls, stone urns, wild
 * foxgloves by the walls, ferns in the shade, mossy rocks, clumps of wildflowers and
 * mushrooms under the trees. Plus the woodland seen over the hedge.
 */
import { between, hash, pick, rng } from "../engine/core";
import { blob, curve, ellipse, leaf, line, petal, poly, rect, shadow, speckle, wash, type Ctx } from "../engine/paint";
import type { SpriteDef } from "../engine/sprites";
import { P } from "./palette";

export type SceneryKind = "boxball" | "urn" | "foxglove" | "fern" | "rock" | "wildflowers" | "mushrooms";

export function scenerySprite(kind: SceneryKind, seed: number): SpriteDef {
  const s = seed % 3;
  const r = rng(hash(kind.length, s, 61));
  const def = (w: number, h: number, ax: number, ay: number, draw: (c: Ctx) => void): SpriteDef => ({ key: `scenery-${kind}-${s}`, w, h, ax, ay, draw });
  switch (kind) {
    case "boxball":
      return def(60, 64, 30, 54, (ctx) => {
        shadow(ctx, 30, 54, 22, 6, 0.28);
        wash(ctx, blob(r, 30, 34, 21, 20, 0.06, 12), P.leafDeep, { alpha: 0.98, edge: 0.3, soft: 1.5, light: 0.5, grainAmt: 0.25, box: [8, 12, 44, 44] });
        for (let i = 0; i < 60; i++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 19;
          const x = 30 + Math.cos(a) * d;
          const y = 34 + Math.sin(a) * d;
          wash(ctx, leaf(x, y, 3.6, 1.6, r() * 6.28), x < 30 && y < 34 ? pick(r, ["#8db374", "#9cc07f"]) : pick(r, [P.leafDark, "#4f7547", P.leafDeep]), { alpha: 0.85, edge: 0.2, soft: 0, grainAmt: 0 });
        }
      });
    case "urn":
      return def(56, 84, 28, 74, (ctx) => {
        shadow(ctx, 28, 74, 18, 5, 0.26);
        wash(ctx, rect(17, 66, 22, 9, 2), P.stoneDeep, { alpha: 0.99, edge: 0.45, light: 0.3, box: [17, 66, 22, 9] });
        wash(ctx, poly([[22, 66], [34, 66], [31, 54], [25, 54]]), P.stone, { alpha: 0.99, edge: 0.45, light: 0.4, box: [22, 54, 12, 12] });
        const bowl = new Path2D();
        bowl.moveTo(10, 36);
        bowl.quadraticCurveTo(12, 58, 28, 56);
        bowl.quadraticCurveTo(44, 58, 46, 36);
        bowl.closePath();
        wash(ctx, bowl, P.stone, { alpha: 0.99, edge: 0.45, light: 0.45, grainAmt: 0.3, box: [10, 34, 36, 24] });
        wash(ctx, ellipse(28, 36, 18, 5), P.stoneDeep, { alpha: 0.99, edge: 0.45, box: [10, 31, 36, 10] });
        speckle(ctx, r, 12, 38, 32, 30, 10, [P.moss], [0.8, 1.6], 0.5);
        for (let i = 0; i < 12; i++) wash(ctx, blob(r, between(r, 12, 44), between(r, 18, 36), 6, 5, 0.2, 7), pick(r, [P.leafDeep, P.leaf]), { alpha: 0.92, edge: 0.25, soft: 0.6 });
        for (let i = 0; i < 4; i++) line(ctx, curve(between(r, 12, 44), 38, between(r, 6, 50), between(r, 48, 62), 4), P.leafDeep, 1.2, 0.8);
        const col = pick(r, [P.rose, P.lavender, P.white]);
        for (let i = 0; i < 8; i++) {
          const fx = between(r, 14, 42);
          const fy = between(r, 14, 32);
          for (let p = 0; p < 5; p++) wash(ctx, petal(fx, fy, 3, 1.9, (p / 5) * 6.28), col, { alpha: 0.96, edge: 0.3, soft: 0 });
        }
      });
    case "foxglove":
      return def(56, 110, 28, 100, (ctx) => {
        shadow(ctx, 28, 100, 18, 5, 0.22);
        for (let i = 0; i < 8; i++) wash(ctx, leaf(28 + between(r, -8, 8), 100, between(r, 12, 18), 5, between(r, -1.3, 1.3)), pick(r, ["#7e9c6c", "#8fab7a"]), { alpha: 0.95, edge: 0.35, soft: 0.3 });
        for (let k = 0; k < 3; k++) {
          const sx = 28 + (k - 1) * 9;
          const top = 100 - between(r, 70, 92);
          line(ctx, curve(sx, 96, sx + between(r, -2, 2), top, between(r, -2, 2)), "#7e9c6c", 1.6, 0.95);
          for (let b = 0; b < 9; b++) {
            const t = b / 9;
            const by = top + 6 + t * (96 - top - 26);
            const side = b % 2 ? 1 : -1;
            wash(ctx, ellipse(sx + side * 3, by, 2 + t * 2, 2.6 + t * 1.6), pick(r, ["#cf8fb2", "#e0a6c4", "#b9799e"]), { alpha: 0.95, edge: 0.4, soft: 0 });
          }
        }
      });
    case "fern":
      return def(64, 52, 32, 44, (ctx) => {
        shadow(ctx, 32, 44, 22, 5, 0.22);
        for (let i = 0; i < 9; i++) {
          const a = -1.4 + (i / 8) * 2.8;
          const len = between(r, 20, 28);
          const ex = 32 + Math.sin(a) * len;
          const ey = 44 - Math.cos(a) * len * 0.8;
          line(ctx, curve(32, 44, ex, ey, a * 3), P.leafDeep, 1.2, 0.9);
          for (let k = 1; k < 7; k++) {
            const t = k / 7;
            const x = 32 + (ex - 32) * t;
            const y = 44 + (ey - 44) * t;
            for (const sd of [-1, 1]) wash(ctx, leaf(x, y, 5 * (1 - t * 0.6), 1.6, a + sd * 1.2), pick(r, [P.leaf, "#7aa463", "#8bb873"]), { alpha: 0.9, edge: 0.25, soft: 0 });
          }
        }
      });
    case "rock":
      return def(60, 44, 30, 36, (ctx) => {
        shadow(ctx, 30, 36, 24, 6, 0.26);
        wash(ctx, blob(r, 30, 26, 22, 14, 0.12, 10), pick(r, [P.stone, "#cfc6b4", P.stoneDeep]), { alpha: 0.99, edge: 0.5, light: 0.45, grainAmt: 0.35, soft: 0.6, box: [6, 10, 48, 32] });
        speckle(ctx, r, 12, 14, 36, 14, 26, [P.moss, "#9db06b", P.grassDeep], [0.8, 2.2], 0.7);
        for (let i = 0; i < 8; i++) {
          const gx = between(r, 8, 52);
          line(ctx, curve(gx, 38, gx + between(r, -2, 2), 38 - between(r, 4, 8), 1), P.grassDeep, 1, 0.7);
        }
      });
    case "wildflowers":
      return def(56, 40, 28, 32, (ctx) => {
        for (let i = 0; i < 14; i++) line(ctx, curve(28 + between(r, -14, 14), 32, 28 + between(r, -18, 18), between(r, 10, 24), between(r, -3, 3)), pick(r, [P.leafDeep, P.leaf, P.grassDeep]), 1, 0.85);
        const cols = [P.white, P.butter, P.blush, P.lilac, P.forget, P.coral];
        for (let i = 0; i < 9; i++) {
          const fx = 28 + between(r, -18, 18);
          const fy = between(r, 8, 24);
          const col = pick(r, cols);
          for (let p = 0; p < 5; p++) wash(ctx, petal(fx, fy, 2.6, 1.6, (p / 5) * 6.28), col, { alpha: 0.95, edge: 0.3, soft: 0 });
          ctx.fillStyle = P.gold;
          ctx.beginPath();
          ctx.arc(fx, fy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    case "mushrooms":
      return def(44, 34, 22, 28, (ctx) => {
        for (let i = 0; i < 4; i++) {
          const mx = between(r, 8, 36);
          const my = between(r, 20, 28);
          const s = between(r, 3.5, 6);
          wash(ctx, rect(mx - 1.4, my - s, 2.8, s + 1, 1), "#efe6d6", { alpha: 0.98, edge: 0.4, soft: 0 });
          const cap = new Path2D();
          cap.ellipse(mx, my - s, s * 1.2, s * 0.8, 0, Math.PI, 0);
          cap.closePath();
          wash(ctx, cap, pick(r, ["#c98a6a", "#b7744f", "#dcb48a"]), { alpha: 0.98, edge: 0.45, light: 0.4, soft: 0 });
        }
      });
  }
}

const outsideTiles = new Map<string, HTMLCanvasElement>();
export type OutsideKind = "woods" | "meadow" | "night" | "glass" | "hills" | "cliffs" | "sea" | "bamboo" | "moor" | "indoors";

const OUTSIDE: Record<OutsideKind, { base: string; blobs: readonly string[]; n: number; size: [number, number] }> = {
  woods: { base: "#4f6f48", blobs: ["#5b7d52", "#4a6b44", "#66885a", "#40603c", "#71925f"], n: 46, size: [22, 44] },
  meadow: { base: "#7d9a5e", blobs: ["#93ad6c", "#a5b878", "#6f8f55", "#5f7f4c", "#b9c28a"], n: 40, size: [24, 50] },
  night: { base: "#22343a", blobs: ["#2a4044", "#1d2e33", "#314a4c", "#263b3f"], n: 46, size: [22, 44] },
  glass: { base: "#9fbe9a", blobs: ["#b1cdab", "#8fb08a", "#c3d8bb", "#a6c4a0"], n: 30, size: [30, 60] },
  hills: { base: "#c9b77e", blobs: ["#d6c58c", "#bfa96e", "#a9a26c", "#8f9a63", "#e0cf98"], n: 34, size: [30, 64] },
  cliffs: { base: "#6f7564", blobs: ["#858a76", "#5f6656", "#7a8f5c", "#9a9c88", "#68824f"], n: 44, size: [18, 40] },
  sea: { base: "#4b86a0", blobs: ["#4f8aa3", "#4a84a0", "#5290a6", "#4782a0"], n: 18, size: [44, 80] },
  bamboo: { base: "#4a6a3e", blobs: ["#5f8a4a", "#557d44", "#6f9a54", "#46663a", "#7fa860"], n: 50, size: [16, 34] },
  moor: { base: "#9a9468", blobs: ["#a8a272", "#8c8a5e", "#8a6e7a", "#b0a676", "#7f7a54", "#957888"], n: 40, size: [26, 60] },
  indoors: { base: "#4a3828", blobs: ["#523e2c", "#45342a", "#574230"], n: 20, size: [40, 70] },
};

/**
 * In winter, what lies beyond the edges is under snow too, as the place itself is: snow on the
 * treetops (and on the rocks above the shore), or lying over the fields and the hills.
 */
const SNOWS: Partial<Record<OutsideKind, "tops" | "fields">> = { woods: "tops", bamboo: "tops", cliffs: "tops", meadow: "fields", hills: "fields", moor: "fields" };

/** How deep the snow lies beyond the edges, for a place's snow (0 none … 1 deep): none, a little, or deep. */
export function outsideSnow(kind: OutsideKind, snow: number): 0 | 1 | 2 {
  if (!SNOWS[kind] || !(snow > 0)) return 0;
  return snow >= 0.7 ? 2 : 1;
}

/**
 * A tile of what lies beyond an area's edges: treetops, fields, hills by day or night; under the
 * place's snow, in winter (`snow`, as deep as it lies in the place itself: 0 none … 1 deep).
 */
export function woodlandTile(kind: OutsideKind = "woods", snow = 0): HTMLCanvasElement {
  const deep = outsideSnow(kind, snow);
  const key = deep ? `${kind}-snow${deep}` : kind;
  const hit = outsideTiles.get(key);
  if (hit) return hit;
  const o = OUTSIDE[kind];
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = o.base;
  ctx.fillRect(0, 0, 240, 240);
  const r = rng(kind === "woods" ? 4040 : 4040 + kind.length * 7);
  // (The snow has dice of its own, so the trees and fields lie just where they do the rest of the year.)
  const rs = rng(7171 + kind.length);
  const tops = deep > 0 && SNOWS[kind] === "tops";
  for (let i = 0; i < o.n; i++) {
    const x = r() * 240;
    const y = r() * 240;
    const rad = between(r, o.size[0], o.size[1]);
    const col = pick(r, o.blobs);
    for (const [ox, oy] of [
      [0, 0],
      [240, 0],
      [-240, 0],
      [0, 240],
      [0, -240],
    ] as const) {
      wash(ctx, blob(r, x + ox, y + oy, rad, rad * (kind === "hills" ? 0.45 : 0.85), 0.15, 10), col, { alpha: 0.9, edge: 0.3, soft: 3, light: 0.35, grainAmt: 0.2, box: [x + ox - rad, y + oy - rad, rad * 2, rad * 2] });
      // Snow on the top of each treetop (or rock), the next one up covering the edge of it.
      if (tops) {
        const [sx, sy, sr] = [x + ox - rad * 0.18, y + oy - rad * 0.34, rad * (deep === 2 ? 0.6 : 0.42)];
        wash(ctx, blob(rs, sx, sy, sr, sr * 0.62, 0.22, 9), "#f2f5f7", { alpha: deep === 2 ? 0.9 : 0.7, edge: 0.25, soft: 1.5, light: 0.3, grainAmt: 0.15, box: [sx - sr, sy - sr, sr * 2, sr * 2] });
      }
    }
  }
  if (deep > 0 && SNOWS[kind] === "fields") {
    // The fields under snow: the shapes of them only just showing through, and drifts here and there.
    ctx.fillStyle = `rgba(240,244,247,${deep === 2 ? 0.82 : 0.6})`;
    ctx.fillRect(0, 0, 240, 240);
    for (let i = 0; i < 16; i++) {
      const [x, y, rad] = [rs() * 240, rs() * 240, between(rs, 20, 46)];
      for (const [ox, oy] of [
        [0, 0],
        [240, 0],
        [-240, 0],
        [0, 240],
        [0, -240],
      ] as const)
        wash(ctx, blob(rs, x + ox, y + oy, rad, rad * 0.5, 0.2, 10), pick(rs, ["#f7f9fa", "#e6ecf0", "#edf1f4"]), { alpha: 0.6, edge: 0.2, soft: 3, light: 0.3, grainAmt: 0.15, box: [x + ox - rad, y + oy - rad, rad * 2, rad * 2] });
    }
  }
  if (kind === "hills") {
    // Rows of little cypresses and silver olive groves on the far hills.
    for (let i = 0; i < 26; i++) {
      const x = r() * 240;
      const y = r() * 240;
      wash(ctx, blob(r, x, y, 2.6, 8, 0.1, 8), "#4e6a3c", { alpha: 0.9, edge: 0.3, soft: 0.5 });
    }
    for (let i = 0; i < 30; i++) wash(ctx, blob(r, r() * 240, r() * 240, 4, 3, 0.2, 8), "#9aa88a", { alpha: 0.8, edge: 0.2, soft: 0.5 });
  }
  if (kind === "bamboo") {
    // Canes and their leaves, seen from above, crowding in beyond the fence.
    for (let i = 0; i < 70; i++) {
      const x = r() * 240;
      const y = r() * 240;
      ctx.fillStyle = pick(r, ["rgba(170,200,120,0.55)", "rgba(120,160,80,0.5)", "rgba(200,220,150,0.4)"]);
      ctx.fillRect(x, y, 2.4, between(r, 10, 26));
    }
    for (let i = 0; i < 160; i++) wash(ctx, leaf(r() * 240, r() * 240, between(r, 6, 10), 1.5, r() * 6.28), pick(r, ["#7fa860", "#5f8a44", "#8fb26a", "#4f7a3e"]), { alpha: 0.85, edge: 0.15, soft: 0 });
  }
  if (kind === "moor") {
    // Heather and the odd grey boulder, rolling away under a big sky (the heather out of sight under deep snow).
    for (let i = 0; i < 90; i++) {
      const [hx, hy] = [r() * 240, r() * 240];
      if (deep < 2) speckle(ctx, r, hx, hy, 10, 6, 6, ["#a86aa8", "#9a5a9e", "#b87ab8"], [0.8, 1.6], 0.8);
    }
    for (let i = 0; i < 7; i++) wash(ctx, blob(r, r() * 240, r() * 240, between(r, 6, 12), between(r, 4, 8), 0.2, 9), pick(r, ["#a6a298", "#9a968c", "#b2aea2"]), { alpha: 0.95, edge: 0.4, soft: 0.6, light: 0.5 });
  }
  if (kind === "sea") {
    // Little waves, all the way to the horizon.
    for (let i = 0; i < 40; i++) {
      const x = r() * 240;
      const y = r() * 240;
      const len = between(r, 6, 14);
      ctx.strokeStyle = "rgba(240,250,250,0.32)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - len, y);
      ctx.quadraticCurveTo(x, y - 3, x + len, y);
      ctx.stroke();
    }
  }
  if (kind === "night") {
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(236,246,170,${between(r, 0.25, 0.6)})`;
      ctx.beginPath();
      ctx.arc(r() * 240, r() * 240, between(r, 0.8, 1.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  outsideTiles.set(key, c);
  return c;
}
