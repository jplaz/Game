/*
 * The watercolor painter. Every piece of art in the game goes through these few
 * routines, which is what keeps the whole world in one hand-painted style:
 *  - organic shapes with slightly wobbly edges (blob, leaf, petal)
 *  - layered translucent washes with a soft halo and darker pigment at the edge (wash)
 *  - paper grain worked into the paint (grain)
 *  - soft shadows and light (shadow, glow)
 */
import { rgba, shade } from "./core";

export type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Paper grain: a small noise tile used as a pattern

let grainTile: HTMLCanvasElement | null = null;
function grainCanvas(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d")!;
  const img = g.createImageData(96, 96);
  let s = 1234567;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + r() * 105;
    img.data[i] = v;
    img.data[i + 1] = v * 0.97;
    img.data[i + 2] = v * 0.92;
    img.data[i + 3] = r() < 0.55 ? 40 + r() * 70 : 0;
  }
  g.putImageData(img, 0, 0);
  // A few soft fibres, like cold-press paper.
  g.globalAlpha = 0.12;
  g.strokeStyle = "#8a7a66";
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    const x = r() * 96;
    const y = r() * 96;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + r() * 20 - 10, y + r() * 20 - 10, x + r() * 30 - 15, y + r() * 30 - 15);
    g.lineWidth = 0.6;
    g.stroke();
  }
  grainTile = c;
  return c;
}

const patterns = new WeakMap<Ctx, CanvasPattern>();
export function grain(ctx: Ctx): CanvasPattern | null {
  const hit = patterns.get(ctx);
  if (hit) return hit;
  const p = ctx.createPattern(grainCanvas(), "repeat");
  if (p) patterns.set(ctx, p);
  return p;
}

// ---------------------------------------------------------------------------
// Shapes

/** An organic, slightly irregular ellipse. */
export function blob(r: () => number, cx: number, cy: number, rx: number, ry: number, wobble = 0.12, n = 11): Path2D {
  const pts: [number, number][] = [];
  const turn = r() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const k = 1 + (r() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return closedCurve(pts);
}

/** A smooth closed curve through the midpoints of a polygon. */
export function closedCurve(pts: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const mid = (i: number): [number, number] => {
    const a = pts[i % n]!;
    const b = pts[(i + 1) % n]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const m0 = mid(0);
  p.moveTo(m0[0], m0[1]);
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n]!;
    const m = mid(i);
    p.quadraticCurveTo(c[0], c[1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** A pointed leaf from its base, along an angle (radians, 0 = pointing up). */
export function leaf(x: number, y: number, len: number, width: number, angle: number, curl = 0.15): Path2D {
  const p = new Path2D();
  const s = Math.sin(angle);
  const c = -Math.cos(angle);
  const tip: [number, number] = [x + s * len, y + c * len];
  const nx = -c;
  const ny = s;
  const m = 0.45;
  const bend = curl * len;
  p.moveTo(x, y);
  p.quadraticCurveTo(x + s * len * m + nx * (width + bend), y + c * len * m + ny * (width + bend), tip[0], tip[1]);
  p.quadraticCurveTo(x + s * len * m - nx * (width - bend), y + c * len * m - ny * (width - bend), x, y);
  p.closePath();
  return p;
}

/** A rounded petal from the flower's centre outwards. */
export function petal(cx: number, cy: number, len: number, width: number, angle: number, inner = 0): Path2D {
  const p = new Path2D();
  const s = Math.sin(angle);
  const c = -Math.cos(angle);
  const bx = cx + s * inner;
  const by = cy + c * inner;
  const tx = cx + s * (inner + len);
  const ty = cy + c * (inner + len);
  const nx = -c * width;
  const ny = s * width;
  p.moveTo(bx, by);
  p.bezierCurveTo(bx + nx * 0.6 + s * len * 0.2, by + ny * 0.6 + c * len * 0.2, tx + nx * 1.1, ty + ny * 1.1, tx, ty);
  p.bezierCurveTo(tx - nx * 1.1, ty - ny * 1.1, bx - nx * 0.6 + s * len * 0.2, by - ny * 0.6 + c * len * 0.2, bx, by);
  p.closePath();
  return p;
}

export function rect(x: number, y: number, w: number, h: number, radius = 0): Path2D {
  const p = new Path2D();
  if (radius > 0 && "roundRect" in p) p.roundRect(x, y, w, h, radius);
  else p.rect(x, y, w, h);
  return p;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): Path2D {
  const p = new Path2D();
  p.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2);
  return p;
}

export function poly(pts: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

// ---------------------------------------------------------------------------
// Paint

export type WashOptions = {
  /** Overall opacity of the wash. */
  alpha?: number;
  /** Strength of the darker pigment collecting at the edge (0 to turn off). */
  edge?: number;
  /** How much paper grain shows through. */
  grainAmt?: number;
  /** Soft halo, in units (0 for crisp shapes). */
  soft?: number;
  /** A lighter wash on the top-left, for roundness. */
  light?: number;
  /** Area to tint with grain and light (defaults to a generous box). */
  box?: readonly [number, number, number, number];
};

/** One watercolor wash: soft, layered, with pigment at the edge and paper grain. */
export function wash(ctx: Ctx, path: Path2D, color: string, o: WashOptions = {}) {
  const { alpha = 0.92, edge = 0.32, grainAmt = 0.18, soft = 1.2, light = 0, box } = o;
  ctx.save();
  // Soft body: a haloed first pass, then a firmer second one.
  ctx.fillStyle = color;
  if (soft > 0) {
    ctx.shadowColor = rgba(color, 0.55 * alpha);
    ctx.shadowBlur = soft * 2.2;
  }
  ctx.globalAlpha = alpha * 0.6;
  ctx.fill(path);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.globalAlpha = alpha * 0.72;
  ctx.fill(path);
  ctx.restore();

  ctx.save();
  ctx.clip(path);
  const [bx, by, bw, bh] = box ?? [-400, -400, 800, 800];
  if (light > 0) {
    const g = ctx.createLinearGradient(bx, by, bx + bw * 0.8, by + bh);
    g.addColorStop(0, rgba(shade(color, 0.5), light));
    g.addColorStop(0.55, rgba(shade(color, 0.2), light * 0.2));
    g.addColorStop(1, rgba(shade(color, -0.25), light * 0.8));
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, bw, bh);
  }
  const pat = grain(ctx);
  if (pat && grainAmt > 0) {
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = grainAmt;
    ctx.fillStyle = pat;
    ctx.fillRect(bx, by, bw, bh);
  }
  ctx.restore();

  if (edge > 0) {
    ctx.save();
    ctx.globalAlpha = edge * alpha;
    ctx.strokeStyle = shade(color, -0.3);
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    ctx.stroke(path);
    ctx.restore();
  }
}

/** A single thin transparent layer of color (shading, glazes). */
export function glaze(ctx: Ctx, path: Path2D, color: string, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}

/** While a picture is being painted into a canvas of its own (see paintPicture). */
let inPicture = false;

/**
 * Paints a picture into a canvas of its own (as the game keeps each of them, ready to draw). Its
 * shadows are kept inside the canvas: one running off the bottom would be cut off there in a hard
 * straight line across the ground, which shows on snow.
 */
export function paintPicture(ctx: Ctx, draw: (ctx: Ctx) => void) {
  const was = inPicture;
  inPicture = true;
  try {
    draw(ctx);
  } finally {
    inPicture = was;
  }
}

/**
 * How tall a shadow can be (ry) and still end inside the bottom of the picture it's painted in: as
 * tall as it was asked to be, where it fits; flatter, just enough, where it doesn't.
 */
export function shadowRoom(ctx: Ctx, cy: number, ry: number): number {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const foot = ctx.canvas?.height;
  // (Only a shadow lying flat, as they all do: not one turned at an angle.)
  if (!m || !foot || Math.abs(m.b) > 1e-6 || !(m.d > 0)) return ry;
  const room = foot - (m.d * cy + m.f);
  if (m.d * ry <= room || room <= 0) return ry;
  return room / m.d;
}

/** A soft cast shadow on the ground. */
export function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.22) {
  if (inPicture) ry = shadowRoom(ctx, cy, ry);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(52,62,40,${alpha})`);
  g.addColorStop(0.6, `rgba(52,62,40,${alpha * 0.55})`);
  g.addColorStop(1, "rgba(52,62,40,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A soft round glow (light, highlights, magic). */
export function glow(ctx: Ctx, cx: number, cy: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/** A hand-drawn line (stems, outlines, details). */
export function line(ctx: Ctx, path: Path2D, color: string, width: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(path);
  ctx.restore();
}

/** A curved stroke from a to b, bowed sideways by `bend` units. */
export function curve(x0: number, y0: number, x1: number, y1: number, bend = 0): Path2D {
  const p = new Path2D();
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  p.moveTo(x0, y0);
  p.quadraticCurveTo(mx - (dy / len) * bend, my + (dx / len) * bend, x1, y1);
  return p;
}

/** Little dots of pigment (texture for soil, stone, flower centres). */
export function speckle(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, count: number, colors: readonly string[], size: readonly [number, number] = [0.5, 1.4], alpha = 0.6) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.5 + r() * 0.5);
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]!;
    const s = size[0] + r() * (size[1] - size[0]);
    ctx.beginPath();
    ctx.ellipse(x + r() * w, y + r() * h, s, s * (0.7 + r() * 0.3), r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
