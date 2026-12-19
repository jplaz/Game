/*
 * Rugs for the neighbours' houses, so each home has its own (her cottage keeps her braided rag
 * rug). The same size and anchor as the rag rug lying across the room (three tiles by two), so
 * any of them can lie where it did.
 */
import { between, hash, rng } from "../engine/core";
import { curve, ellipse, line, rect, wash, type Ctx } from "../engine/paint";
import type { SpriteDef } from "../engine/sprites";

export type RugStyle = "harbor" | "persian" | "sheepskin" | "checked" | "hooked" | "kilim" | "rope" | "ragstripe" | "floral";

const W = 136;
const H = 96;

/** A rug of this style, lying across the room. */
export function homeRug(style: RugStyle): SpriteDef {
  return { key: `home-rug-${style}`, w: W, h: H, ax: W / 2, ay: H - 6, draw: (ctx) => DRAW[style](ctx, rng(hash(style.length, style.charCodeAt(0), 77))) };
}

const DRAW: Record<RugStyle, (ctx: Ctx, r: () => number) => void> = {
  harbor: (ctx, r) => braided(ctx, r, ["#46668c", "#e9e4d8", "#8fb0cf", "#d9c7a0", "#5f7fa6", "#eef0ea", "#46668c"]),
  persian,
  sheepskin,
  checked,
  hooked,
  kilim,
  rope,
  ragstripe,
  floral,
};

/** An oval braided rug, in rings (the harbor's, in sea blues, sand and white). */
function braided(ctx: Ctx, r: () => number, rings: readonly string[]) {
  const cx = W / 2;
  const cy = H / 2 + 2;
  rings.forEach((col, i) => {
    const k = 1 - i / rings.length;
    wash(ctx, ellipse(cx, cy, (W / 2 - 4) * k, (H / 2 - 6) * k), col, { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.2 });
  });
  // The braid's twists catching the light.
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  for (let i = 0; i < 44; i++) {
    const a = r() * Math.PI * 2;
    const k = 0.3 + r() * 0.65;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * (W / 2 - 4) * k, cy + Math.sin(a) * (H / 2 - 6) * k, 1.8, 1, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Fringe along the two short ends of a rectangular rug. */
function fringe(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, col: string) {
  for (let y = y0 + 3; y < y1 - 2; y += 3.6) {
    line(ctx, curve(x0, y, x0 - 4, y + 0.6, 0), col, 1, 0.9);
    line(ctx, curve(x1, y, x1 + 4, y + 0.6, 0), col, 1, 0.9);
  }
}

/** A worn old carpet from somewhere far away: a deep red field, an indigo medallion, a patterned border. */
function persian(ctx: Ctx) {
  const x = 10;
  const y = 8;
  const w = W - 20;
  const h = H - 18;
  fringe(ctx, x, y, x + w, y + h, "#efe3c8");
  wash(ctx, rect(x, y, w, h, 3), "#7f3434", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.25 });
  // The border: a band of little cream and indigo diamonds.
  wash(ctx, rect(x + 5, y + 5, w - 10, h - 10, 2), "#a94f45", { alpha: 1, edge: 0.25, soft: 0, grainAmt: 0.2 });
  ctx.fillStyle = "#e9d8b0";
  for (let i = x + 9; i < x + w - 6; i += 7) {
    for (const yy of [y + 2.6, y + h - 2.6]) diamond(ctx, i, yy, 2.2, 1.6);
  }
  for (let j = y + 9; j < y + h - 6; j += 7) for (const xx of [x + 2.6, x + w - 2.6]) diamond(ctx, xx, j, 1.6, 2.2);
  wash(ctx, rect(x + 10, y + 10, w - 20, h - 20, 2), "#9c443d", { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.25 });
  // The medallion, and its corners.
  const cx = W / 2;
  const cy = y + h / 2;
  ctx.fillStyle = "#3f4f7a";
  diamond(ctx, cx, cy, 30, 20);
  ctx.fillStyle = "#e9d8b0";
  diamond(ctx, cx, cy, 19, 12.5);
  ctx.fillStyle = "#7f3434";
  diamond(ctx, cx, cy, 11, 7);
  ctx.fillStyle = "#d9a54f";
  diamond(ctx, cx, cy, 4.5, 3);
  ctx.fillStyle = "#3f4f7a";
  for (const [qx, qy] of [
    [x + 10, y + 10],
    [x + w - 10, y + 10],
    [x + 10, y + h - 10],
    [x + w - 10, y + h - 10],
  ] as const)
    diamond(ctx, qx, qy, 9, 6);
  // Worn a little where people walk.
  ctx.fillStyle = "rgba(240,225,200,0.12)";
  ctx.beginPath();
  ctx.ellipse(cx - 18, cy + 10, 26, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function diamond(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - ry);
  ctx.lineTo(x + rx, y);
  ctx.lineTo(x, y + ry);
  ctx.lineTo(x - rx, y);
  ctx.closePath();
  ctx.fill();
}

/** A sheepskin by the stove: creamy, deep and fluffy, with a soft scalloped edge. */
function sheepskin(ctx: Ctx, r: () => number) {
  const cx = W / 2;
  const cy = H / 2 + 4;
  const p = new Path2D();
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    // A sheepskin's shape: wider at the shoulders and the back legs, narrow at the middle.
    const shape = 1 + 0.14 * Math.cos(a * 2) + 0.06 * Math.cos(a * 4);
    const rx = 50 * shape + between(r, -2.5, 2.5);
    const ry = 30 * (1 - 0.1 * Math.cos(a * 2)) + between(r, -2, 2);
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
  }
  p.closePath();
  wash(ctx, p, "#efe6d2", { alpha: 1, edge: 0.3, soft: 1.5, grainAmt: 0.3, light: 0.35 });
  // Its curls.
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const k = Math.sqrt(r()) * 0.92;
    const x = cx + Math.cos(a) * 48 * k;
    const y = cy + Math.sin(a) * 28 * k;
    line(ctx, curve(x - 1.6, y, x + 1.6, y + 0.6, 1.6), i % 3 ? "rgba(196,180,150,0.55)" : "rgba(255,255,255,0.7)", 1, 1);
  }
}

/** A woolen rug checked in greens and browns, with a cream fringe. */
function checked(ctx: Ctx) {
  const x = 12;
  const y = 10;
  const w = W - 24;
  const h = H - 22;
  fringe(ctx, x, y, x + w, y + h, "#e6d6b4");
  const p = rect(x, y, w, h, 3);
  wash(ctx, p, "#6f7f55", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.25 });
  ctx.save();
  ctx.clip(p);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#4b5a37";
  for (let i = x + 4; i < x + w; i += 16) ctx.fillRect(i, y, 7, h);
  for (let j = y + 4; j < y + h; j += 16) ctx.fillRect(x, j, w, 7);
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = "#b39a6a";
  for (let i = x + 12.5; i < x + w; i += 16) ctx.fillRect(i, y, 1.4, h);
  for (let j = y + 12.5; j < y + h; j += 16) ctx.fillRect(x, j, w, 1.4);
  ctx.restore();
}

/** A round hooked rug: a cream ground, a rose in the middle with its leaves, a border of brown and sage. */
function hooked(ctx: Ctx) {
  const cx = W / 2;
  const cy = H / 2 + 3;
  wash(ctx, ellipse(cx, cy, 56, 38), "#8a6a52", { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.25 });
  wash(ctx, ellipse(cx, cy, 51, 34), "#a9b98e", { alpha: 1, edge: 0.2, soft: 0, grainAmt: 0.2 });
  wash(ctx, ellipse(cx, cy, 46, 30), "#ead9b5", { alpha: 1, edge: 0.25, soft: 0, grainAmt: 0.3 });
  // Leaves around the rose.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const lx = cx + Math.cos(a) * 19;
    const ly = cy + Math.sin(a) * 12;
    ctx.fillStyle = i % 2 ? "#7f9a62" : "#6b8a52";
    ctx.beginPath();
    ctx.ellipse(lx, ly, 8, 3.6, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // The rose: rings of petals.
  for (const [rad, col] of [
    [12, "#c97f86"],
    [8, "#d9959b"],
    [4.2, "#b9727c"],
  ] as const) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rad;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * rad * 0.55, cy + Math.sin(a) * rad * 0.38, rad * 0.62, rad * 0.42, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#d9a54f";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 2.2, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Little flowers round the edge.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? "#8fa8c9" : "#e3c98a";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 39, cy + Math.sin(a) * 25.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A flat-woven kilim in bands of terracotta, mustard and teal, with zigzags. */
function kilim(ctx: Ctx) {
  const x = 12;
  const y = 10;
  const w = W - 24;
  const h = H - 22;
  fringe(ctx, x, y, x + w, y + h, "#efe3c8");
  const p = rect(x, y, w, h, 2);
  wash(ctx, p, "#c4704f", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.25 });
  ctx.save();
  ctx.clip(p);
  const bands = ["#d9a54f", "#5d8c86", "#efe3c8", "#5d8c86", "#d9a54f"];
  const bw = w / (bands.length * 2 + 1);
  bands.forEach((col, i) => {
    const bx = x + bw * (1 + i * 2);
    ctx.fillStyle = col;
    ctx.fillRect(bx, y, bw, h);
    // A zigzag down the middle of each band.
    ctx.strokeStyle = i % 2 ? "#efe3c8" : "#7f3f2f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) {
      const yy = y + (h * j) / 10;
      const xx = bx + bw / 2 + (j % 2 ? 2.4 : -2.4);
      if (j === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  });
  ctx.restore();
}

/** A round mat of coiled rope, the kind a lighthouse keeper might make on a long winter's night. */
function rope(ctx: Ctx) {
  const cx = W / 2;
  const cy = H / 2 + 3;
  wash(ctx, ellipse(cx, cy, 50, 34), "#b89466", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.3 });
  // The coil: a spiral of rope from the middle out, its twists catching the light.
  const turns = 8;
  ctx.save();
  ctx.lineCap = "round";
  for (const [col, w, off] of [
    ["#8c6a44", 4.6, 0],
    ["#d2b483", 2.4, -0.6],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i <= turns * 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const k = 3 + (i / (turns * 40)) * 44;
      const x = cx + Math.cos(a) * k + off;
      const y = cy + Math.sin(a) * k * 0.68 + off;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Little diagonal twists along the rope.
  ctx.strokeStyle = "rgba(110,80,48,0.55)";
  ctx.lineWidth = 0.8;
  for (let i = 4; i <= turns * 40; i += 3) {
    const a = (i / 40) * Math.PI * 2;
    const k = 3 + (i / (turns * 40)) * 44;
    const x = cx + Math.cos(a) * k;
    const y = cy + Math.sin(a) * k * 0.68;
    ctx.beginPath();
    ctx.moveTo(x - 1.2, y - 1);
    ctx.lineTo(x + 1.2, y + 1);
    ctx.stroke();
  }
  ctx.restore();
}

/** A rag rug in stripes of navy, white, red and faded denim, with frayed ends. */
function ragstripe(ctx: Ctx) {
  const x = 12;
  const y = 12;
  const w = W - 24;
  const h = H - 24;
  const p = rect(x, y, w, h, 4);
  wash(ctx, p, "#e9e4d8", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.25 });
  ctx.save();
  ctx.clip(p);
  const stripes = ["#3f5677", "#e9e4d8", "#b9524a", "#e9e4d8", "#6f8fb2", "#3f5677", "#e9e4d8", "#6f8fb2", "#e9e4d8", "#b9524a", "#e9e4d8", "#3f5677"];
  const sh = h / stripes.length;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y + i * sh, w, sh + 0.5);
    // The rag strips' knotty texture.
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (let k = x + 2 + (i % 2) * 3; k < x + w; k += 6) ctx.fillRect(k, y + i * sh + sh * 0.3, 2.4, sh * 0.4);
  });
  ctx.restore();
  // Frayed ends, left and right.
  for (let j = y + 2; j < y + h - 1; j += 2.6) {
    line(ctx, curve(x, j, x - 4.5, j + 1, 0.6), "#d9d2c2", 1, 0.9);
    line(ctx, curve(x + w, j, x + w + 4.5, j + 1, -0.6), "#d9d2c2", 1, 0.9);
  }
}

/** A faded floral carpet: a cream field, garlands of pink roses round the edge, and a posy in the middle. */
function floral(ctx: Ctx) {
  const x = 10;
  const y = 9;
  const w = W - 20;
  const h = H - 18;
  wash(ctx, rect(x, y, w, h, 3), "#9db592", { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.25 });
  wash(ctx, rect(x + 5, y + 5, w - 10, h - 10, 2), "#f1e6d2", { alpha: 1, edge: 0.25, soft: 0, grainAmt: 0.25 });
  const rose = (rx: number, ry: number, k: number) => {
    ctx.fillStyle = "#7f9a62";
    for (const a of [0.6, 2.4]) {
      ctx.beginPath();
      ctx.ellipse(rx + Math.cos(a) * 4 * k, ry + Math.sin(a) * 2.6 * k, 3.2 * k, 1.5 * k, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#d9959b";
    ctx.beginPath();
    ctx.ellipse(rx, ry, 3 * k, 2.4 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c97f86";
    ctx.beginPath();
    ctx.ellipse(rx + 0.4 * k, ry - 0.2 * k, 1.5 * k, 1.2 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  // Garlands round the edge.
  for (let i = x + 14; i < x + w - 8; i += 17) {
    rose(i, y + 11, 0.9);
    rose(i + 8, y + h - 11, 0.9);
  }
  for (let j = y + 24; j < y + h - 18; j += 15) {
    rose(x + 12, j, 0.85);
    rose(x + w - 12, j, 0.85);
  }
  // The posy in the middle.
  const cx = W / 2;
  const cy = y + h / 2;
  for (const [dx, dy, k] of [
    [0, 0, 1.6],
    [-9, 3, 1.2],
    [9, 3, 1.2],
    [-4, -6, 1.1],
    [5, -6, 1.1],
  ] as const)
    rose(cx + dx, cy + dy, k);
  ctx.fillStyle = "#8fa8c9";
  for (const [dx, dy] of [
    [-14, -2],
    [14, -2],
    [0, 9],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
