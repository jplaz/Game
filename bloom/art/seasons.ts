/*
 * The seasons in paint: autumn colours for the leaves, bare winter branches, blossom,
 * fallen leaves, snow lying on the ground and settling on the tops of things, and frost.
 */
import { between, mix, pick, type Tile } from "../engine/core";
import { curve, leaf, line, speckle, wash, type Ctx } from "../engine/paint";
import type { SeasonLook } from "../game/seasons";

/** Autumn colours: warm (oaks, apples, hawthorn), copper (beech), gold (birch, willow) or scarlet (the maples). */
export const AUTUMN = {
  warm: { lit: ["#e3a53e", "#eab650", "#dc8a34"], dark: ["#b65a2b", "#a8461f", "#c46e2d", "#8f3c22"] },
  copper: { lit: ["#d98c45", "#e0a058", "#c97a3a"], dark: ["#9a4f2a", "#8a4424", "#a65c30", "#7d3a20"] },
  gold: { lit: ["#ecd05a", "#f2dc72", "#e2bd45"], dark: ["#c89a32", "#b88a2c", "#d4aa3e", "#a07428"] },
  // Japanese maples: the brightest of all, scarlet and flame.
  scarlet: { lit: ["#f0603a", "#f58a3e", "#e8452c", "#f7a24a"], dark: ["#c22a22", "#a8221e", "#d43a28", "#8a1c1a"] },
} as const;
export type AutumnTone = keyof typeof AUTUMN;

/** Green leaves turning: the share of autumn colours follows how far the season has turned. */
export function turning(green: readonly string[], autumn: readonly string[], turn: number): readonly string[] {
  if (turn <= 0.02 || !green.length) return green;
  if (turn >= 0.98) return autumn;
  const out: string[] = [];
  const n = 10;
  const k = Math.round(turn * n);
  for (let i = 0; i < n; i++) out.push(i < k ? autumn[i % autumn.length]! : mix(green[i % green.length]!, autumn[i % autumn.length]!, turn * 0.35));
  return out;
}

/** The colours for a crown of leaves this month. */
export function crownColours(lit: readonly string[], dark: readonly string[], look: SeasonLook | undefined, tone: AutumnTone = "warm") {
  if (!look) return { lit, dark };
  const a = AUTUMN[tone];
  // Fresh spring leaves are lighter and brighter.
  const fresh = look.season === "spring" && look.phase !== "late" ? 0.25 : 0;
  const f = (c: string) => (fresh ? mix(c, "#c6dc84", fresh) : c);
  return { lit: turning(lit.map(f), a.lit, look.turn), dark: turning(dark.map(f), a.dark, look.turn) };
}

/**
 * Bare branches: limbs fanning up from the top of the trunk, forking into twigs.
 * (x, y) is the top of the trunk; R is how far the crown spreads.
 */
export function bareBranches(ctx: Ctx, r: () => number, x: number, y: number, R: number, color: string, width = 5, ry = 0.75) {
  const limb = (x0: number, y0: number, a: number, len: number, w: number, depth: number) => {
    const x1 = x0 + Math.cos(a) * len;
    const y1 = y0 + Math.sin(a) * len * ry;
    line(ctx, curve(x0, y0, x1, y1, between(r, -len * 0.08, len * 0.08)), color, Math.max(0.6, w), 0.95);
    if (depth <= 0) return;
    const forks = depth > 1 ? 2 : 3;
    for (let k = 0; k < forks; k++) limb(x1, y1, a + between(r, -0.55, 0.55), len * between(r, 0.55, 0.75), w * 0.62, depth - 1);
  };
  const limbs = 6;
  for (let i = 0; i < limbs; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / limbs - 0.5) * 2.3 + between(r, -0.12, 0.12);
    limb(x + between(r, -3, 3), y + between(r, 0, 8), a, R * between(r, 0.42, 0.58), width, 3);
  }
}

/** Little five-petalled blossoms scattered over a crown. */
export function blossomOver(ctx: Ctx, r: () => number, x: number, cy: number, R: number, ry: number, count: number, colours: readonly string[]) {
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * R;
    const fx = x + Math.cos(a) * d * 1.05;
    const fy = cy + Math.sin(a) * d * ry;
    const col = pick(r, colours);
    for (let k = 0; k < 5; k++) {
      const pa = (k / 5) * Math.PI * 2;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(pa) * 1.7, fy + Math.sin(pa) * 1.7, 1.9, 1.3, pa, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#e9c45a";
    ctx.beginPath();
    ctx.arc(fx, fy, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Snow and frost settling on the tops of things

/**
 * Snow on everything that faces up. Going down each column of the picture, the first
 * `thick` pixels of each solid surface with open air above it turn white, fading into a
 * cool shadow at the snow's lower edge (a little uneven, like real snow). Faint glows and
 * halos are left alone. Works on any painted picture: roofs, hedges, branches, benches,
 * flowers. Done once, when the picture is first painted. (`x0`: where this picture's left
 * edge sits in a bigger one it's a part of, so the snow's waves line up as if it were whole.)
 */
export function snowCap(canvas: HTMLCanvasElement, thick: number, alpha = 0.95, chill = 0, x0 = 0) {
  const steps = snowCapSteps(canvas, thick, alpha, chill, x0);
  while (!steps.next().done);
}

/** How many pixels of a picture the snow is worked out over in each step of `snowCapSteps`. */
const SNOW_STEP_PIXELS = 65_536;

/**
 * The same snow, a little at a time: the picture read back, then the snow worked out a band of
 * rows at a time, each band put back as it's done, so painting ahead in winter never keeps a frame
 * waiting for all of a big picture's snow at once (engine/sprites.ts, art/terrain.ts). Run to the
 * end, it's just what `snowCap` does. (Nothing else may paint on the picture until it's done.)
 */
export function* snowCapSteps(canvas: HTMLCanvasElement, thick: number, alpha = 0.95, chill = 0, x0 = 0, stepPixels = SNOW_STEP_PIXELS): Generator<void, void, undefined> {
  const w = canvas.width;
  const h = canvas.height;
  const c = canvas.getContext("2d");
  if (!c || w < 2 || h < 2 || thick <= 0) return;
  let img: ImageData;
  try {
    img = c.getImageData(0, 0, w, h);
  } catch {
    return;
  }
  const d = img.data;
  const SOLID = 96;
  // Gaps smaller than this (between leaves, in a texture) don't count as open air.
  const minGap = Math.max(2, Math.round(thick * 0.12));
  // Snow piles only about as deep as the surface under it is wide: deep on a broad roof,
  // thinner down its steep sides, a cap on a chimney or a post.
  // (Everything below goes along the rows of the picture, the way it's laid out in memory, keeping
  // what it knows about each column as it goes: the same snow as going down each column in turn,
  // only several times quicker.)
  const top = new Int32Array(w).fill(-1);
  let open = w;
  for (let y = 0; y < h && open > 0; y++)
    for (let x = 0, i = y * w * 4 + 3; x < w; x++, i += 4)
      if (top[x]! < 0 && d[i]! >= SOLID) {
        top[x] = y;
        open--;
      }
  const tol = Math.max(2, thick * 0.15);
  const reach = Math.ceil(thick * 2);
  const deepest = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    if (top[x]! < 0) continue;
    let l = x;
    while (l > 0 && x - l < reach && top[l - 1]! >= 0 && Math.abs(top[l - 1]! - top[x]!) <= tol) l--;
    let r = x;
    while (r < w - 1 && r - x < reach && top[r + 1]! >= 0 && Math.abs(top[r + 1]! - top[x]!) <= tol) r++;
    deepest[x] = (r - l + 1) * 0.45;
  }
  const cap = Math.max(2, Math.min(thick, 6 + thick * 0.08));
  // Each column: how deep the snow is (deeper here, thinner there), how deep it is on the surface
  // it's on now, whether that's its first (top) surface, how far into that surface it is, and how
  // much open air there's been since the last solid pixel.
  const wave = new Float64Array(w);
  const depth = new Float64Array(w);
  const first = new Uint8Array(w).fill(1);
  const run = new Int32Array(w).fill(-1);
  const gap = new Int32Array(w).fill(minGap);
  for (let x = 0; x < w; x++) {
    wave[x] = thick * (0.8 + 0.2 * Math.sin((x + x0) * 0.071) * Math.sin((x + x0) * 0.023 + 1.3));
    depth[x] = Math.max(1, Math.min(wave[x]!, deepest[x]!));
  }
  yield;
  const band = Math.max(4, Math.floor(stepPixels / w));
  let from = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w * 4; x < w; x++, i += 4) {
      const a = d[i + 3]!;
      if (a < SOLID) {
        const g = gap[x]! + 1;
        gap[x] = g;
        if (g >= minGap) run[x] = -1;
        continue;
      }
      let rn = run[x]!;
      if (rn < 0 && gap[x]! >= minGap) {
        rn = 0;
        // Lower surfaces (sills, branches below others) get a smaller cap.
        if (!first[x]) depth[x] = Math.max(1, Math.min(wave[x]!, cap));
        first[x] = 0;
      }
      gap[x] = 0;
      if (rn >= 0) rn++;
      run[x] = rn;
      const tx = depth[x]!;
      let m = 0;
      let cr = 248;
      let cg = 250;
      let cb = 253;
      if (rn > 0 && rn <= tx) {
        const k = rn / tx;
        m = alpha * (k < 0.78 ? 1 : 1 - ((k - 0.78) / 0.22) * 0.55);
        if (k > 0.55) {
          const s2 = (k - 0.55) / 0.45;
          cr -= s2 * 34;
          cg -= s2 * 26;
          cb -= s2 * 14;
        }
      } else if (rn > tx && rn <= tx + 2.5) {
        // A soft shadow just under the snow.
        m = 0.16;
        cr = 120;
        cg = 132;
        cb = 150;
      }
      if (chill > 0) {
        d[i] = d[i]! + (238 - d[i]!) * chill;
        d[i + 1] = d[i + 1]! + (243 - d[i + 1]!) * chill;
        d[i + 2] = d[i + 2]! + (249 - d[i + 2]!) * chill;
      }
      if (m > 0) {
        d[i] = d[i]! + (cr - d[i]!) * m;
        d[i + 1] = d[i + 1]! + (cg - d[i + 1]!) * m;
        d[i + 2] = d[i + 2]! + (cb - d[i + 2]!) * m;
      }
    }
    // (A band done: put back, and a step. What's worked out next only reads what was read back.)
    if (y - from + 1 >= band || y === h - 1) {
      c.putImageData(img, 0, 0, 0, from, w, y - from + 1);
      from = y + 1;
      if (y < h - 1) yield;
    }
  }
}

/**
 * Wild flowers long over, under deep snow: their petals faded to the pale buff of dry seed
 * heads, their leaves and stems to straw (painted over the picture, keeping its shape).
 */
export function frostBlooms(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d");
  if (!c || canvas.width < 1 || canvas.height < 1) return;
  let img: ImageData;
  try {
    img = c.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return;
  }
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! < 8) continue;
    const r = d[i]! / 255;
    const g = d[i + 1]! / 255;
    const b = d[i + 2]! / 255;
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const light = (hi + lo) / 2;
    const sat = hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * light - 1));
    let hue = 0;
    if (hi !== lo) {
      if (hi === r) hue = 60 * (((g - b) / (hi - lo)) % 6);
      else if (hi === g) hue = 60 * ((b - r) / (hi - lo) + 2);
      else hue = 60 * ((r - g) / (hi - lo) + 4);
      if (hue < 0) hue += 360;
    }
    const green = hue >= 60 && hue <= 175;
    // Petals: toward a pale, frosted buff (a little darker where they were dark). Leaves: toward straw.
    const [tr, tg, tb] = green ? [150 + light * 60, 138 + light * 58, 100 + light * 50] : [222 + light * 26, 214 + light * 28, 196 + light * 32];
    const m = green ? 0.7 : sat > 0.25 ? 0.88 : 0.4;
    d[i] = d[i]! + (tr - d[i]!) * m;
    d[i + 1] = d[i + 1]! + (tg - d[i + 1]!) * m;
    d[i + 2] = d[i + 2]! + (tb - d[i + 2]!) * m;
  }
  c.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------
// The ground

const LITTER = ["#d9883a", "#c4602c", "#e2a84a", "#a8502a", "#b98a4a", "#e6bc5c", "#8f5a34"];

/** Fallen leaves on a tile of grass (or a few on a path). */
export function paintLitter(ctx: Ctx, r: () => number, x: number, y: number, n: number, size = 1) {
  for (let i = 0; i < n; i++) {
    const lx = (x + r()) * 44;
    const ly = (y + r()) * 44;
    wash(ctx, leaf(lx, ly, between(r, 3.6, 5.6) * size, between(r, 1.8, 2.6) * size, r() * 6.28), pick(r, LITTER), { alpha: 0.85, edge: 0.3, soft: 0, grainAmt: 0, light: 0.2 });
  }
}

/**
 * Deep snow over open ground: gentle drifts with a blue hollow on their shady side and a bright
 * crest, a glint here and there, dry grass poking through (a good deal of it where the grass
 * grew long), and now and then the little footprints of a bird that's hopped across.
 * `stalks`: 0 on a lawn, 1 in a meadow, 2 in long grass. `drift`: how drifted it is here (0 to 1).
 */
export function paintSnowGround(ctx: Ctx, r: () => number, x: number, y: number, stalks: 0 | 1 | 2, drift: number) {
  const X = x * 44;
  const Y = y * 44;
  if (drift > 0.5) {
    // A low drift: its crest catching the light, and soft blue shade on its far side, fading away.
    const cx = X + 8 + r() * 28;
    const cy = Y + 10 + r() * 24;
    const rw = between(r, 16, 28) * (0.8 + drift * 0.4);
    const rh = rw * between(r, 0.22, 0.32);
    ctx.save();
    ctx.translate(cx, cy + rh * 0.55);
    ctx.scale(1, rh / rw);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
    g.addColorStop(0, "rgba(170,192,218,0.2)");
    g.addColorStop(0.7, "rgba(176,196,220,0.08)");
    g.addColorStop(1, "rgba(176,196,220,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-rw, -rw, rw * 2, rw * 2);
    ctx.restore();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + rh * 0.5, rw * 0.8, rh, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Glints.
  const glints = r() < 0.55 ? 1 + Math.floor(r() * 3) : 0;
  for (let i = 0; i < glints; i++) {
    const gx = X + 3 + r() * 38;
    const gy = Y + 3 + r() * 38;
    const s = between(r, 1.4, 2.4);
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.fillRect(gx - s, gy - 0.35, s * 2, 0.7);
    ctx.fillRect(gx - 0.35, gy - s, 0.7, s * 2);
    ctx.fillStyle = "rgba(196,214,236,0.7)";
    ctx.beginPath();
    ctx.arc(gx + 0.6, gy + 0.6, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dry grass through the snow: thick where it grew long, a tuft here and there on a lawn.
  const tufts = stalks === 2 ? 1 : stalks === 1 ? (r() < 0.55 ? 1 : 0) : r() < 0.12 ? 1 : 0;
  for (let k = 0; k < tufts; k++) {
    const bx = X + 6 + r() * 32;
    const by = Y + 10 + r() * 28;
    const n = stalks === 2 ? 9 + Math.floor(r() * 6) : 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const sx = bx + between(r, -6, 6);
      const h = stalks === 2 ? between(r, 6, 13) : between(r, 3, 6.5);
      line(ctx, curve(sx, by, sx + between(r, -3, 3), by - h, between(r, -1.2, 1.2)), pick(r, ["#a89870", "#b9aa84", "#8f8762", "#c4b590"]), between(r, 0.7, 1.1), 0.8);
      if (stalks === 2 && r() < 0.2) wash(ctx, leaf(sx, by - h - 1.5, 1.3, 2.8, 1.57), pick(r, ["#d8ccaa", "#cbbd96"]), { alpha: 0.9, edge: 0.3, soft: 0 });
    }
    // (Snow heaped a little at their feet.)
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(bx, by, 7, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A bird's footprints, hopping across.
  if (r() < 0.035) {
    const a = r() * Math.PI * 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a) * 0.6;
    let px = X + 8 + r() * 10;
    let py = Y + 12 + r() * 20;
    ctx.strokeStyle = "rgba(140,160,188,0.55)";
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 5; i++) {
      for (const side of [-1, 1]) {
        const fx = px - uy * side * 1.6;
        const fy = py + ux * side * 1.6;
        ctx.beginPath();
        for (const spread of [-0.5, 0, 0.5]) {
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + Math.cos(a + spread) * 1.8, fy + Math.sin(a + spread) * 1.8 * 0.6);
        }
        ctx.stroke();
      }
      px += ux * 6;
      py += uy * 6;
    }
  }
}

/**
 * Deep snow heaped along the edge of a swept path: a soft white bank spilling a little way onto
 * it, with a line of blue shade under it. (`dx`, `dy`: the side of the path tile the snow is on.)
 */
export function paintSnowBank(ctx: Ctx, r: () => number, x: number, y: number, dx: number, dy: number) {
  const along = dx === 0;
  // A point on that edge (t from 0 to 1 along it), and the way into the path.
  const edge = (t: number): [number, number] =>
    along ? [(x + t) * 44, dy < 0 ? y * 44 : (y + 1) * 44] : [dx < 0 ? x * 44 : (x + 1) * 44, (y + t) * 44];
  const ix = -dx;
  const iy = -dy;
  const bumps: [number, number, number, number][] = [];
  for (let t = -0.05; t < 1.05; t += between(r, 0.16, 0.24)) {
    const [ex, ey] = edge(t);
    const big = between(r, 5.5, 8.5);
    const deep = between(r, 2.4, 4.4);
    bumps.push([ex, ey, big, deep]);
  }
  // The shade first, a little further onto the path, then the snow over it.
  ctx.fillStyle = "rgba(146,166,192,0.22)";
  for (const [ex, ey, big, deep] of bumps) {
    ctx.beginPath();
    ctx.ellipse(ex + ix * (deep + 1), ey + iy * (deep + 1), along ? big : deep, along ? deep : big, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#f4f7fb";
  for (const [ex, ey, big, deep] of bumps) {
    ctx.beginPath();
    ctx.ellipse(ex + ix * (deep * 0.35), ey + iy * (deep * 0.35), along ? big : deep, along ? deep : big, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Snow lying on a tile: soft drifts that fade at their edges (only a dusting on paths). */
export function paintSnowTile(ctx: Ctx, r: () => number, x: number, y: number, amount: number, o: { path?: boolean; nearWater?: boolean } = {}) {
  if (amount <= 0) return;
  const cover = o.path ? amount * 0.45 : amount;
  if (r() > cover + 0.1) return;
  const n = o.path ? 1 : 2;
  const reach = o.nearWater ? 0.6 : 1;
  for (let i = 0; i < n; i++) {
    const cx = (x + 0.2 + r() * 0.6) * 44;
    const cy = (y + 0.2 + r() * 0.6) * 44;
    const rad = between(r, 30, 46) * reach * (o.path ? 0.7 : 1);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const a = o.path ? 0.5 : 0.92;
    g.addColorStop(0, `rgba(248,250,253,${a})`);
    g.addColorStop(0.55, `rgba(244,247,251,${a * 0.85})`);
    g.addColorStop(1, "rgba(236,241,247,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
}

/** Deep snow over a bed: a smooth white covering, with the rows just showing in a vegetable plot. */
export function paintSnowBed(ctx: Ctx, r: () => number, x: number, y: number, rows: boolean, join: { l: boolean; r: boolean; t: boolean; b: boolean }) {
  const inset = 3;
  const l = join.l ? -1 : inset;
  const rr = join.r ? -1 : inset;
  const tp = join.t ? -1 : inset;
  const bt = join.b ? -1 : inset;
  const p = new Path2D();
  const rad = (a: number, b: number) => (a > 0 && b > 0 ? 8 : 0);
  p.roundRect(x * 44 + l, y * 44 + tp, 44 - l - rr, 44 - tp - bt, [rad(l, tp), rad(rr, tp), rad(rr, bt), rad(l, bt)]);
  wash(ctx, p, "#f2f5f9", { alpha: 1, edge: 0, soft: 0, grainAmt: 0.05, box: [x * 44 - 4, y * 44 - 4, 52, 52] });
  if (rows) for (let k = 0; k < 2; k++) line(ctx, curve(x * 44 + 4, y * 44 + 15 + k * 15, (x + 1) * 44 - 4, y * 44 + 15 + k * 15, between(r, -1, 1)), "#c9d3de", 2.2, 0.6);
}

/** A white rime of frost. */
export function paintFrost(ctx: Ctx, r: () => number, x: number, y: number, amount: number) {
  if (amount <= 0) return;
  speckle(ctx, r, x * 44, y * 44, 44, 44, Math.round(26 * amount), ["#ffffff", "#eef4fa", "#dfe9f3"], [0.5, 1.3], 0.7);
}

/** Tiles next to water (snow keeps back from the water's edge). */
export function nearWater(T: (x: number, y: number) => string, x: number, y: number): boolean {
  const around: readonly Tile[] = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]];
  return around.some(([dx, dy]) => T(x + dx, y + dy) === "w");
}
