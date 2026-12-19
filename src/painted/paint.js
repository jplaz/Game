// The painter. Everything in the painted world goes through these few
// routines, which is what keeps it in one hand: wobbly organic shapes,
// translucent washes with pigment gathering at the edge, paper grain worked
// into the paint, soft cast shadows and glows.
//
// The technique is the Secret Garden's (Bloom), carried over and darkened for
// Westeros: the same washes, a colder light and a heavier hand with shadow.

/** A small seeded random source, so a tile paints the same way every time. */
export function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A stable seed from a few integers. */
export function hash(...n) {
  let h = 2166136261;
  for (const v of n) {
    h ^= (v | 0) + 0x9e3779b9;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2147483646 + 1;
}

const HEX = /^#([0-9a-f]{6})$/i;

export function rgb(hex) {
  const m = HEX.exec(hex);
  if (!m) return [128, 128, 128];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function rgba(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`;
}

/** Lighter (amount > 0, towards white) or darker (amount < 0, towards black). */
export function shade(hex, amount) {
  const [r, g, b] = rgb(hex);
  if (amount >= 0) return toHex([r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount]);
  const k = 1 + amount;
  return toHex([r * k, g * k, b * k]);
}

export function mix(a, b, t) {
  const x = rgb(a);
  const y = rgb(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

// ------------------------------------------------------------ paper grain --

let grainTile = null;
function grainCanvas() {
  if (grainTile) return grainTile;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const r = seeded(1234567);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 140 + r() * 115;
    img.data[i] = v;
    img.data[i + 1] = v * 0.96;
    img.data[i + 2] = v * 0.9;
    img.data[i + 3] = r() < 0.55 ? 40 + r() * 80 : 0;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.14;
  g.strokeStyle = '#6a5a46';
  for (let i = 0; i < 20; i++) {
    const x = r() * size;
    const y = r() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + r() * 24 - 12, y + r() * 24 - 12, x + r() * 36 - 18, y + r() * 36 - 18);
    g.lineWidth = 0.7;
    g.stroke();
  }
  grainTile = c;
  return c;
}

const patterns = new WeakMap();
export function grain(ctx) {
  let p = patterns.get(ctx);
  if (!p) {
    p = ctx.createPattern(grainCanvas(), 'repeat');
    if (p) patterns.set(ctx, p);
  }
  return p;
}

/** Works paper grain into everything already painted in a box. */
export function paper(ctx, x, y, w, h, amount = 0.2) {
  const p = grain(ctx);
  if (!p) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = amount;
  ctx.fillStyle = p;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// ----------------------------------------------------------------- shapes --

/** A smooth closed curve through the midpoints of a polygon. */
export function closedCurve(pts) {
  const p = new Path2D();
  const n = pts.length;
  const mid = (i) => {
    const a = pts[i % n];
    const b = pts[(i + 1) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const m0 = mid(0);
  p.moveTo(m0[0], m0[1]);
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n];
    const m = mid(i);
    p.quadraticCurveTo(c[0], c[1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** An organic, slightly irregular ellipse. */
export function blob(r, cx, cy, rx, ry, wobble = 0.12, n = 11) {
  const pts = [];
  const turn = r() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const k = 1 + (r() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return closedCurve(pts);
}

/** A rectangle whose edges waver a little, as a brush does. */
export function slab(r, x, y, w, h, wobble = 0.8) {
  const pts = [];
  const steps = 4;
  const j = () => (r() * 2 - 1) * wobble;
  for (let i = 0; i < steps; i++) pts.push([x + (w * i) / steps + j(), y + j()]);
  for (let i = 0; i < steps; i++) pts.push([x + w + j(), y + (h * i) / steps + j()]);
  for (let i = steps; i > 0; i--) pts.push([x + (w * i) / steps + j(), y + h + j()]);
  for (let i = steps; i > 0; i--) pts.push([x + j(), y + (h * i) / steps + j()]);
  const p = new Path2D();
  pts.forEach(([px, py], i) => (i ? p.lineTo(px, py) : p.moveTo(px, py)));
  p.closePath();
  return p;
}

export function poly(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

export function ellipse(cx, cy, rx, ry) {
  const p = new Path2D();
  p.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2);
  return p;
}

export function rect(x, y, w, h, radius = 0) {
  const p = new Path2D();
  if (radius > 0 && p.roundRect) p.roundRect(x, y, w, h, radius);
  else p.rect(x, y, w, h);
  return p;
}

/** A pointed leaf or blade from its base along an angle (0 points up). */
export function leaf(x, y, len, width, angle, curl = 0.15) {
  const p = new Path2D();
  const s = Math.sin(angle);
  const c = -Math.cos(angle);
  const tip = [x + s * len, y + c * len];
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

/** A curved stroke from a to b, bowed sideways by `bend`. */
export function curve(x0, y0, x1, y1, bend = 0) {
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

// ------------------------------------------------------------------ paint --

/**
 * One watercolor wash: a soft haloed body, a firmer second pass, optional
 * light from the top left, grain, and darker pigment collecting at the edge.
 */
export function wash(ctx, path, color, o = {}) {
  const { alpha = 0.95, edge = 0.35, grainAmt = 0.2, soft = 1.2, light = 0, box } = o;
  ctx.save();
  ctx.fillStyle = color;
  if (soft > 0) {
    ctx.shadowColor = rgba(color, 0.55 * alpha);
    ctx.shadowBlur = soft * 2.2;
  }
  ctx.globalAlpha = alpha * 0.62;
  ctx.fill(path);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = alpha * 0.75;
  ctx.fill(path);
  ctx.restore();

  if (light > 0 || grainAmt > 0) {
    ctx.save();
    ctx.clip(path);
    const [bx, by, bw, bh] = box ?? [-200, -200, 600, 600];
    if (light > 0) {
      const g = ctx.createLinearGradient(bx, by, bx + bw * 0.8, by + bh);
      g.addColorStop(0, rgba(shade(color, 0.45), light));
      g.addColorStop(0.55, rgba(shade(color, 0.15), light * 0.2));
      g.addColorStop(1, rgba(shade(color, -0.35), light * 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);
    }
    const pat = grain(ctx);
    if (pat && grainAmt > 0) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = grainAmt;
      ctx.fillStyle = pat;
      ctx.fillRect(bx, by, bw, bh);
    }
    ctx.restore();
  }

  if (edge > 0) {
    ctx.save();
    ctx.globalAlpha = edge * alpha;
    ctx.strokeStyle = shade(color, -0.38);
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.restore();
  }
}

/** A single thin transparent layer (shading, glazes). */
export function glaze(ctx, path, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}

/** A soft cast shadow on the ground. */
export function shadow(ctx, cx, cy, rx, ry, alpha = 0.28) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(20,22,26,${alpha})`);
  g.addColorStop(0.6, `rgba(20,22,26,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(20,22,26,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A soft round glow (fire, lamplight, magic). */
export function glow(ctx, cx, cy, r, color, alpha) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/** A hand-drawn line. */
export function line(ctx, path, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
  ctx.restore();
}

/** Little dots of pigment: texture for soil, stone, snow. */
export function speckle(ctx, r, x, y, w, h, count, colors, size = [0.5, 1.4], alpha = 0.6) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.5 + r() * 0.5);
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    const s = size[0] + r() * (size[1] - size[0]);
    ctx.beginPath();
    ctx.ellipse(x + r() * w, y + r() * h, s, s * (0.7 + r() * 0.3), r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A canvas of a given size, for a picture to be painted into and kept. */
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
