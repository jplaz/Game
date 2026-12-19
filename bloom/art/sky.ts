/*
 * Looking up from her picnic blanket: the sky over her, in this light and this weather. In the
 * evening and at night, the stars (the first few coming out at dusk), the moon as it really is
 * tonight, the Milky Way on a clear night, and a few made-up constellations to trace; by day,
 * clouds going slowly over, some of them shaped like something. With the grass at the edge of
 * it, close by her head. Drawn as a picture of its own, gently alive, and only ever to look at.
 */
import { between, clamp, hash, rng } from "../engine/core";
import type { Ctx } from "../engine/paint";
import { CLOUD_SHAPES, CONSTELLATIONS, PLAIN_CLOUDS, type CloudShape, type Constellation, type Puff } from "../content/stars";
import type { Weather } from "../game/seasons";

/** The light: daytime, golden hour, the evening (the first stars) or the night. */
export type SkyPart = "day" | "golden" | "dusk" | "night";

export type SkyScene = {
  part: SkyPart;
  weather: Weather;
  /** Which day it is, by her own calendar (days since 1970): which constellations are up tonight, and which clouds go over. */
  day: number;
  /** The moon tonight: 0 new, 0.5 full, and round to new again. */
  moon: number;
  /** The constellations she's traced before (on any night). */
  found: readonly string[];
  /** With the garden still: one picture, and nothing moving. */
  still: boolean;
  /** What she sees, in a few words. */
  words: string;
};

/** The picture's own size (it's scaled to fit the sheet). */
export const SKY_W = 320;
export const SKY_H = 228;

/** The evening and the night: stars to look at. */
export const starry = (part: SkyPart) => part === "dusk" || part === "night";
const overcast = (w: Weather) => w.rain >= 0.3 || w.snow > 0 || w.mist >= 0.45;

const SYNODIC = 29.530588853;
/** A new moon to count from (January 6th, 2000). */
const KNOWN_NEW = Date.UTC(2000, 0, 6, 18, 14);

/** How far round the moon is on a date: 0 new, 0.5 full. */
export function moonPhase(date: Date): number {
  const days = (date.getTime() - KNOWN_NEW) / 86_400_000;
  return (((days / SYNODIC) % 1) + 1) % 1;
}

const moonUp = (phase: number) => phase >= 0.035 && phase <= 0.965;

function moonWords(phase: number): string {
  if (!moonUp(phase)) return "no moon tonight";
  if (phase < 0.2 || phase > 0.8) return "a thin crescent moon";
  if (phase < 0.3 || phase > 0.7) return "half a moon";
  if (phase < 0.45 || phase > 0.55) return "a moon that's nearly full";
  return "a full moon";
}

/** What she sees, looking up, in a few words. */
export function describeSky(part: SkyPart, w: Weather, moon: number): string {
  const night = starry(part);
  if (w.snow > 0) return night ? "Snow drifting down out of the dark, flake after flake, and a star or two between the clouds." : "Snow drifting down out of a pale sky, flake after flake.";
  if (w.rain >= 0.3) return night ? "Rain coming down out of a dark sky, with only the odd star showing between the clouds." : "Gray clouds going over, and a soft rain coming down.";
  if (overcast(w)) return night ? "A misty night, with the stars showing faintly through it." : "A pale, misty sky, with the sun somewhere behind it.";
  if (part === "night") return `A clear night, with stars all over the sky, the Milky Way across it, and ${moonWords(moon)}.`;
  if (part === "dusk") return `The sky going a deep blue, and the first stars coming out${moonUp(moon) ? `, with ${moonWords(moon)} up already` : ""}.`;
  if (part === "golden") return "The sky turning gold, and the clouds going pink at the edges.";
  return "A blue sky, with clouds going slowly over.";
}

// ---------------------------------------------------------------------------
// The constellations up tonight

/** A constellation up in the sky tonight: just where its stars are, where its name goes, and which way to look for it. */
export type Placed = { c: Constellation; stars: { x: number; y: number; mag: number }[]; label: readonly [number, number]; where: string };

/** Four parts of the sky, one constellation in each (or the moon, in one of them). */
const SLOTS: readonly { x: number; y: number; where: string; high: boolean }[] = [
  { x: 80, y: 66, where: "up to the left", high: true },
  { x: 240, y: 62, where: "up to the right", high: true },
  { x: 86, y: 150, where: "low down to the left", high: false },
  { x: 236, y: 152, where: "low down to the right", high: false },
];

/** Where the moon is tonight (in the part of the sky the constellations leave it), or null with no moon to see. */
export function moonSpot(sc: Pick<SkyScene, "part" | "day" | "moon">): { x: number; y: number } | null {
  if (!starry(sc.part) || !moonUp(sc.moon)) return null;
  const s = SLOTS[sc.day % SLOTS.length]!;
  return { x: s.x + 6, y: s.y - 4 };
}

/** The made-up constellations up tonight: a different few each night, each tilted a little its own way. */
export function constellationsUp(sc: Pick<SkyScene, "part" | "day" | "moon">): Placed[] {
  if (!starry(sc.part)) return [];
  const r = rng(hash(sc.day, 7.13));
  const order = [...CONSTELLATIONS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const moon = moonSpot(sc);
  const out: Placed[] = [];
  SLOTS.forEach((s, i) => {
    if (moon && i === sc.day % SLOTS.length) return;
    const c = order[out.length]!;
    const tilt = between(r, -0.22, 0.22);
    const cx = s.x + between(r, -10, 10);
    const cy = s.y + between(r, -6, 6);
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const stars = c.stars.map(([x, y, mag]) => ({ x: cx + x * cos - y * sin, y: cy + x * sin + y * cos, mag }));
    const ys = stars.map((p) => p.y);
    const ly = s.high ? Math.max(14, Math.min(...ys) - 10) : Math.min(SKY_H - 30, Math.max(...ys) + 16);
    out.push({ c, stars, label: [clamp(cx, 56, SKY_W - 56), ly], where: s.where });
  });
  return out;
}

/** The constellation at a point in the picture: a star of it near enough, or somewhere among its stars. */
export function constellationAt(placed: readonly Placed[], x: number, y: number): Placed | null {
  let best: Placed | null = null;
  let bestD = 26;
  for (const p of placed)
    for (const s of p.stars) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestD) {
        best = p;
        bestD = d;
      }
    }
  if (best) return best;
  return (
    placed.find((p) => {
      const xs = p.stars.map((s) => s.x);
      const ys = p.stars.map((s) => s.y);
      return x >= Math.min(...xs) - 6 && x <= Math.max(...xs) + 6 && y >= Math.min(...ys) - 6 && y <= Math.max(...ys) + 6;
    }) ?? null
  );
}

// ---------------------------------------------------------------------------
// Clouds going over

/** A cloud going over: what it looks like, where it is now, and how big. */
export type Drift = { shape: CloudShape; x: number; y: number; s: number };

/** Three lanes across the sky, each with its own cloud drifting along it, slowly. */
const LANES = [
  { y: 50, v: 4.2, x0: 72 },
  { y: 110, v: 5.4, x0: 238 },
  { y: 166, v: 3.6, x0: 136 },
] as const;
const SPAN = SKY_W + 160;

/** The clouds over her just now (by day, shaped like this and that; at night, only on a cloudy one, and only clouds). */
export function cloudsNow(sc: SkyScene, t: number): Drift[] {
  const night = starry(sc.part);
  const dull = overcast(sc.weather);
  if (night && !dull) return [];
  return LANES.map((l, i) => {
    const run = (sc.still ? 0 : t) * l.v + l.x0 + 80;
    const lap = Math.floor(run / SPAN);
    const r = rng(hash(sc.day, i + 1, lap));
    const shaped = !night && r() < 0.75;
    const shape = shaped ? CLOUD_SHAPES[Math.floor(r() * CLOUD_SHAPES.length)]! : PLAIN_CLOUDS[Math.floor(r() * PLAIN_CLOUDS.length)]!;
    return { shape, x: (run % SPAN) - 80, y: l.y + between(r, -8, 8), s: between(r, 0.95, 1.15) * (dull ? 1.2 : 1) };
  });
}

/** The cloud at a point in the picture (with a little room round it, for a finger). */
export function cloudAt(drifts: readonly Drift[], x: number, y: number): Drift | null {
  for (const d of drifts)
    for (const [px, py, rx, ry, tilt = 0] of d.shape.puffs) {
      const dx = x - (d.x + px * d.s);
      const dy = y - (d.y + py * d.s);
      const c = Math.cos(-tilt);
      const s = Math.sin(-tilt);
      const u = dx * c - dy * s;
      const v = dx * s + dy * c;
      const ex = rx * d.s + 6;
      const ey = ry * d.s + 6;
      if ((u * u) / (ex * ex) + (v * v) / (ey * ey) <= 1) return d;
    }
  return null;
}

/** A cloud's outline: all its puffs together, as one shape. */
function cloudPath(puffs: readonly Puff[], x: number, y: number, s: number, dy = 0): Path2D {
  const p = new Path2D();
  for (const [px, py, rx, ry, tilt = 0] of puffs) {
    const cx = x + px * s;
    const cy = y + py * s + dy;
    p.moveTo(cx + rx * s * Math.cos(tilt), cy + rx * s * Math.sin(tilt));
    p.ellipse(cx, cy, rx * s, ry * s, tilt, 0, Math.PI * 2);
    p.closePath();
  }
  return p;
}

function drawCloud(ctx: Ctx, d: Drift, fill: string, under: string, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // (Shaded underneath, the sun on its top.)
  ctx.fillStyle = under;
  ctx.fill(cloudPath(d.shape.puffs, d.x, d.y, d.s, 3.5));
  const top = cloudPath(d.shape.puffs, d.x, d.y, d.s);
  ctx.fillStyle = fill;
  ctx.fill(top);
  ctx.clip(top);
  const g = ctx.createLinearGradient(0, d.y - 30 * d.s, 0, d.y + 10 * d.s);
  g.addColorStop(0, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(d.x - 70 * d.s, d.y - 40 * d.s, 140 * d.s, 60 * d.s);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Painting it

/** A shooting star, from where it starts across the sky, and when. */
export type Meteor = { x: number; y: number; t0: number };
export const METEOR_TIME = 0.9;

/** The night (or evening) sky: the stars, the moon, the constellations, and whatever the weather's doing. */
function nightSky(ctx: Ctx, sc: SkyScene, t: number, placed: readonly Placed[], traced: ReadonlyMap<string, number>, meteor: Meteor | null) {
  const dusk = sc.part === "dusk";
  const dull = overcast(sc.weather);
  const g = ctx.createLinearGradient(0, 0, 0, SKY_H);
  if (dusk) {
    g.addColorStop(0, dull ? "#2c3150" : "#1d2858");
    g.addColorStop(0.55, dull ? "#4a4a66" : "#46498a");
    g.addColorStop(1, dull ? "#857882" : "#e29a7c");
  } else {
    g.addColorStop(0, "#0a1330");
    g.addColorStop(0.7, "#162548");
    g.addColorStop(1, "#22365c");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SKY_W, SKY_H);
  if (!dusk && !dull) milkyWay(ctx);
  // Faint stars all over (the same ones every night), a few of them twinkling.
  const dim = dull ? 0.3 : 1;
  const r = rng(4242);
  const n = dusk ? 40 : 170;
  ctx.fillStyle = "#fff8ea";
  for (let i = 0; i < n; i++) {
    const x = r() * SKY_W;
    const y = r() * (SKY_H - 16);
    const big = r() < 0.12;
    const base = between(r, 0.35, 0.85);
    const speed = between(r, 0.8, 2.2);
    const tw = sc.still ? 1 : 0.72 + 0.28 * Math.sin(t * speed + i);
    // (In the evening, the sky's still light low down, where the stars don't show yet.)
    const fade = dusk ? clamp(1.25 - (y / SKY_H) * 1.4, 0, 1) : 1;
    ctx.globalAlpha = base * tw * dim * fade;
    const s = big ? 1.4 : 0.9;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  const moon = moonSpot(sc);
  if (moon) drawMoon(ctx, moon.x, moon.y, sc.moon, dull);
  for (const p of placed) drawConstellation(ctx, p, t, traced.get(p.c.id), sc.still, dull ? 0.6 : 1);
  // On a cloudy night, dark clouds going over (the stars faint through them).
  for (const d of cloudsNow(sc, t)) drawCloud(ctx, d, dusk ? "#5a5670" : "#26304a", dusk ? "#4a4660" : "#1c2438", 0.62);
  if (meteor && !sc.still) shootingStar(ctx, meteor, t);
  weatherOver(ctx, sc, t);
  grassEdge(ctx, sc.part, t, sc.still);
}

/** The Milky Way, on a clear night: a soft band across the sky, thick with faint stars. */
function milkyWay(ctx: Ctx) {
  const r = rng(909);
  const [x0, y0, x1, y1] = [-20, 196, 340, 18];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    const x = x0 + (x1 - x0) * k + between(r, -8, 8);
    const y = y0 + (y1 - y0) * k + between(r, -8, 8);
    const rad = between(r, 34, 52);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, rad);
    glow.addColorStop(0, "rgba(200,210,255,0.11)");
    glow.addColorStop(1, "rgba(200,210,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  ctx.fillStyle = "#ebeeff";
  for (let i = 0; i < 150; i++) {
    const k = r();
    const off = (r() + r() + r() - 1.5) * 22;
    ctx.globalAlpha = between(r, 0.2, 0.6);
    ctx.fillRect(x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off, 0.8, 0.8);
  }
  ctx.globalAlpha = 1;
}

/** The moon as it is tonight: lit on the right as it grows toward full, on the left as it wanes. */
function drawMoon(ctx: Ctx, x: number, y: number, phase: number, dull: boolean) {
  const R = 11;
  const full = 1 - Math.abs(phase - 0.5) * 2;
  const glow = ctx.createRadialGradient(x, y, R * 0.8, x, y, R * 4.2);
  glow.addColorStop(0, `rgba(255,248,220,${(0.14 + full * 0.22) * (dull ? 0.5 : 1)})`);
  glow.addColorStop(1, "rgba(255,248,220,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - R * 4.2, y - R * 4.2, R * 8.4, R * 8.4);
  // (The dark part, faintly there.)
  ctx.fillStyle = "rgba(70,80,112,0.5)";
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  if (phase > 0.5) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }
  const p = phase > 0.5 ? 1 - phase : phase;
  const c = Math.cos(p * Math.PI * 2);
  const lit = new Path2D();
  lit.arc(x, y, R, -Math.PI / 2, Math.PI / 2, false);
  if (c >= 0) lit.ellipse(x, y, Math.abs(c) * R, R, 0, Math.PI / 2, -Math.PI / 2, true);
  else lit.ellipse(x, y, Math.abs(c) * R, R, 0, Math.PI / 2, (Math.PI * 3) / 2, false);
  lit.closePath();
  ctx.globalAlpha = dull ? 0.6 : 1;
  ctx.fillStyle = "#fbf3d6";
  ctx.fill(lit);
  // A few gray seas on it.
  ctx.clip(lit);
  ctx.fillStyle = "rgba(176,170,150,0.38)";
  for (const [dx, dy, rr] of [
    [3, -3, 3.2],
    [-2, 3, 2.6],
    [5, 4, 1.8],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One of the constellations: its stars (brighter than the rest), and once she's traced it, its lines and its name. */
function drawConstellation(ctx: Ctx, p: Placed, t: number, at: number | undefined, still: boolean, dim: number) {
  const shown = at === undefined ? 0 : still ? 1 : clamp((t - at) / 1.6, 0, 1);
  if (shown > 0) {
    // (The lines drawn in, one after another.)
    const n = p.c.lines.length;
    ctx.strokeStyle = `rgba(255,236,190,${0.6 * dim})`;
    ctx.lineWidth = 0.9;
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const k = clamp(shown * n - i, 0, 1);
      if (k <= 0) break;
      const [a, b] = p.c.lines[i]!;
      const sa = p.stars[a]!;
      const sb = p.stars[b]!;
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.lineTo(sa.x + (sb.x - sa.x) * k, sa.y + (sb.y - sa.y) * k);
      ctx.stroke();
    }
  }
  p.stars.forEach((s, i) => {
    const tw = still ? 1 : 0.8 + 0.2 * Math.sin(t * (1.1 + i * 0.13) + i * 1.7);
    const size = s.mag === 3 ? 2.1 : s.mag === 2 ? 1.6 : 1.2;
    const a = (s.mag === 1 ? 0.72 : 0.96) * tw * dim * (shown > 0 ? 1 : 0.92);
    const reach = size * 3.4;
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, reach);
    glow.addColorStop(0, `rgba(255,246,220,${0.5 * a})`);
    glow.addColorStop(1, "rgba(255,246,220,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(s.x - reach, s.y - reach, reach * 2, reach * 2);
    ctx.fillStyle = `rgba(255,251,238,${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, size * 0.72, 0, Math.PI * 2);
    ctx.fill();
    if (s.mag === 3) {
      // (The brightest, with a little sparkle to it.)
      ctx.strokeStyle = `rgba(255,248,226,${0.5 * a})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(s.x - size * 3, s.y);
      ctx.lineTo(s.x + size * 3, s.y);
      ctx.moveTo(s.x, s.y - size * 3);
      ctx.lineTo(s.x, s.y + size * 3);
      ctx.stroke();
    }
  });
  if (shown > 0.25) {
    ctx.save();
    ctx.globalAlpha = clamp((shown - 0.25) / 0.5, 0, 1) * dim;
    ctx.font = "italic 600 12px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(20,26,50,0.55)";
    ctx.fillText(p.c.name, p.label[0] + 0.6, p.label[1] + 0.8);
    ctx.fillStyle = "#ffe7b6";
    ctx.fillText(p.c.name, p.label[0], p.label[1]);
    ctx.restore();
  }
}

/** A shooting star: there, across the sky, and gone. */
function shootingStar(ctx: Ctx, m: Meteor, t: number) {
  const k = (t - m.t0) / METEOR_TIME;
  if (k < 0 || k > 1) return;
  const hx = m.x - 90 * k;
  const hy = m.y + 44 * k;
  const tail = 34 * Math.min(1, k * 3);
  const a = Math.sin(k * Math.PI);
  const g = ctx.createLinearGradient(hx, hy, hx + tail, hy - tail * 0.49);
  g.addColorStop(0, `rgba(255,252,240,${0.95 * a})`);
  g.addColorStop(1, "rgba(255,252,240,0)");
  ctx.strokeStyle = g;
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + tail, hy - tail * 0.49);
  ctx.stroke();
}

/** The daytime sky: blue (or gold, late in the day), the sun's warmth at one edge, and clouds going over. */
function daySky(ctx: Ctx, sc: SkyScene, t: number) {
  const golden = sc.part === "golden";
  const dull = overcast(sc.weather);
  const g = ctx.createLinearGradient(0, 0, 0, SKY_H);
  if (golden) {
    g.addColorStop(0, dull ? "#8e8a98" : "#7b9bcb");
    g.addColorStop(0.6, dull ? "#c4b4aa" : "#f2cf9c");
    g.addColorStop(1, dull ? "#d8c4b4" : "#f2a97c");
  } else {
    g.addColorStop(0, dull ? "#97a3b0" : "#5a9bd6");
    g.addColorStop(1, dull ? "#d2d8dc" : "#cde5f6");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SKY_W, SKY_H);
  if (!dull) {
    // (The sun's off to one side: its warmth, not the sun itself.)
    const [sx, sy, sr, col] = golden ? [SKY_W + 10, SKY_H - 10, 190, "255,206,140"] : [-14, -14, 150, "255,250,222"];
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    glow.addColorStop(0, `rgba(${col},0.7)`);
    glow.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SKY_W, SKY_H);
  }
  const [fill, under] = dull ? ["#e2e6ea", "#b8c0ca"] : golden ? ["#fff0e0", "#efb49c"] : ["#ffffff", "#d6e2ee"];
  for (const d of cloudsNow(sc, t)) drawCloud(ctx, d, fill, under, 0.96);
  weatherOver(ctx, sc, t);
  grassEdge(ctx, sc.part, t, sc.still);
}

/** Rain, snow, leaves or petals coming down on her, and mist. */
function weatherOver(ctx: Ctx, sc: SkyScene, t: number) {
  const W = sc.weather;
  const still = sc.still;
  if (W.rain > 0) {
    ctx.strokeStyle = starry(sc.part) ? "rgba(190,204,232,0.42)" : "rgba(232,238,246,0.6)";
    ctx.lineWidth = 0.8;
    const r = rng(7);
    const n = Math.round(34 * W.rain + 8);
    for (let i = 0; i < n; i++) {
      const rx = r() * SKY_W;
      const ry = (r() * SKY_H + (still ? 0 : t * 200)) % SKY_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 1.5, ry + 7);
      ctx.stroke();
    }
  }
  const drift = (count: number, color: string, size: number, speed: number, seed: number, flat: boolean) => {
    const r = rng(seed);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const fx = (r() * SKY_W + (still ? 0 : Math.sin(t * 0.7 + i) * 10 + t * speed * 0.3)) % SKY_W;
      const fy = (r() * SKY_H + (still ? 0 : t * speed)) % SKY_H;
      ctx.beginPath();
      if (flat) ctx.ellipse(fx, fy, size, size * 0.6, t + i, 0, Math.PI * 2);
      else ctx.arc(fx, fy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  if (W.snow > 0) drift(Math.round(56 * W.snow), "#ffffff", 1.6, 12, 9, false);
  if (W.leaves > 0.15) drift(Math.round(10 * W.leaves), "#d0843a", 2.4, 14, 11, true);
  if (W.petals > 0.15) drift(Math.round(12 * W.petals), "#f6c6d0", 1.8, 9, 12, true);
  if (W.mist > 0) {
    ctx.fillStyle = starry(sc.part) ? `rgba(150,160,184,${0.32 * W.mist})` : `rgba(240,242,244,${0.55 * W.mist})`;
    ctx.fillRect(0, 0, SKY_W, SKY_H);
  }
}

/** Blades of grass at the edge of the sky, close by her head (dark against the night), with a daisy or two by day. */
function grassEdge(ctx: Ctx, part: SkyPart, t: number, still: boolean) {
  const r = rng(515);
  const [dark, light] = part === "night" ? ["#08101f", "#0f182c"] : part === "dusk" ? ["#1a2036", "#262d4a"] : part === "golden" ? ["#5b6a33", "#8c9748"] : ["#5a8746", "#7cab5a"];
  for (let i = 0; i < 72; i++) {
    const x = r() * (SKY_W + 20) - 10;
    const corner = x < 44 || x > SKY_W - 44 ? 1.35 : 1;
    const h = between(r, 8, 26) * corner;
    const lean = between(r, -7, 7) + (still ? 0 : Math.sin(t * 0.8 + i) * 1.4);
    const w = between(r, 1.8, 3.4);
    ctx.fillStyle = r() < 0.5 ? dark : light;
    ctx.beginPath();
    ctx.moveTo(x - w, SKY_H + 2);
    ctx.quadraticCurveTo(x + lean * 0.4, SKY_H - h * 0.6, x + lean, SKY_H - h);
    ctx.quadraticCurveTo(x + lean * 0.4 + w * 0.3, SKY_H - h * 0.5, x + w, SKY_H + 2);
    ctx.fill();
  }
  if (part !== "day" && part !== "golden") return;
  for (let i = 0; i < 5; i++) {
    const x = 18 + r() * (SKY_W - 36);
    const y = SKY_H - between(r, 6, 16) + (still ? 0 : Math.sin(t * 0.9 + i * 2) * 0.8);
    ctx.fillStyle = "#fbfaf2";
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.4, 1.1, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The sky as she sees it now (`traced`: the constellations she's traced tonight, and when). */
export function paintSky(ctx: Ctx, sc: SkyScene, t: number, o: { placed: readonly Placed[]; traced: ReadonlyMap<string, number>; meteor: Meteor | null }) {
  if (starry(sc.part)) nightSky(ctx, sc, t, o.placed, o.traced, o.meteor);
  else daySky(ctx, sc, t);
}
