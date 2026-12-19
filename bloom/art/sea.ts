/*
 * The seaside: the beach's sand (pale up the beach, darker and wet by the water, with shells,
 * ripples and a little seaweed at the tide line), and the sea itself: clear green-blue in the
 * shallows, deeper blue further out, small waves, foam along the sand, and the granite face of
 * the quay and the harbour wall going down into it. Painted once with the ground, like
 * everything else, and seeded by tile, so chunks join without a seam. Only the glints on the
 * water move, and gently.
 */
import { between, hash, pick, rgba, rng, shade } from "../engine/core";
import { blob, curve, ellipse, line, rect, speckle, wash, type Ctx } from "../engine/paint";
import { TILE, terrainAt as at, type AreaDef, type Terrain, type Water } from "../content/areas/types";

export type Sea = Extract<Water, { kind: "sea" }>;

const SAND = "#e8d7ae";
const WET = "#c7b186";
/** The sea by depth (tiles from the shore): shallows over sand to the deep. */
const DEPTH = ["#9fd2c8", "#86c2bf", "#70b0b6", "#5f9fae", "#5391a7", "#4a85a0"] as const;
const GRANITE = ["#a9a59b", "#9b978d", "#b6b2a8", "#8f8b82"] as const;

/** Is this tile the sea? (Beyond the edges, below the shore, it's the sea too.) */
export function isSea(def: Pick<AreaDef, "cols" | "rows" | "terrain" | "seaFrom">, sea: Sea, x: number, y: number): boolean {
  if (y < sea.y0) return false;
  if (y >= def.rows) return true;
  if (x < 0) return y >= (def.seaFrom?.left ?? sea.y0);
  if (x >= def.cols) return y >= (def.seaFrom?.right ?? sea.y0);
  return at(def, x, y) === "w";
}
const nextToSea = (def: AreaDef, sea: Sea, x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isSea(def, sea, x + dx!, y + dy!));

const QUAY = new Set<Terrain>(["p", "W", "g", "x", "C", "=", "d", "."]);
const depths = new WeakMap<object, Uint8Array>();

/** How far each tile of the sea is from the shore (1 next to it … 6 and more out at sea). */
function depthOf(def: AreaDef, sea: Sea): Uint8Array {
  const hit = depths.get(def.terrain);
  if (hit) return hit;
  const { cols, rows } = def;
  const d = new Uint8Array(cols * rows);
  const queue: number[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (isSea(def, sea, x, y)) continue;
      d[y * cols + x] = 0;
      queue.push(y * cols + x);
    }
  for (let i = 0; i < d.length; i++) if (isSea(def, sea, i % cols, Math.floor(i / cols))) d[i] = 255;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const x = i % cols;
    const y = Math.floor(i / cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (d[j]! <= d[i]! + 1) continue;
      d[j] = d[i]! + 1;
      queue.push(j);
    }
  }
  for (let i = 0; i < d.length; i++) if (d[i] === 255) d[i] = DEPTH.length;
  depths.set(def.terrain, d);
  return d;
}

const depthImages = new WeakMap<object, HTMLCanvasElement>();

/** One pixel for each tile (and a ring round the edge), coloured by its depth: scaled up and smoothed, it's a soft wash from the shallows to the deep. */
function depthImage(def: AreaDef, sea: Sea): HTMLCanvasElement {
  const hit = depthImages.get(def.terrain);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = def.cols + 2;
  c.height = def.rows + 2;
  const g = c.getContext("2d")!;
  for (let y = -1; y <= def.rows; y++)
    for (let x = -1; x <= def.cols; x++) {
      const outside = x < 0 || y < 0 || x >= def.cols || y >= def.rows;
      const d = outside ? (isSea(def, sea, x, y) ? DEPTH.length : 1) : isSea(def, sea, x, y) ? depthAt(def, sea, x, y) : 1;
      g.fillStyle = DEPTH[d - 1]!;
      g.fillRect(x + 1, y + 1, 1, 1);
    }
  depthImages.set(def.terrain, c);
  return c;
}

const depthAt = (def: AreaDef, sea: Sea, x: number, y: number) => {
  if (x < 0 || y < 0 || x >= def.cols || y >= def.rows) return DEPTH.length;
  return Math.max(1, Math.min(DEPTH.length, depthOf(def, sea)[y * def.cols + x]!));
};

// ---------------------------------------------------------------------------
// The beach

/**
 * A tile of sand. Where the sea comes up to it, the edge isn't straight: it ebbs and flows a
 * little along the shore (the same all the way along, tile to tile), its corners are rounded
 * off, the sand is wet and darker there, and there's foam at the water's edge.
 */
export function paintSand(ctx: Ctx, def: AreaDef, sea: Sea | undefined, x: number, y: number) {
  const r = rng(hash(x, y, 71 + def.salt));
  const T = (dx: number, dy: number) => at(def, x + dx, y + dy);
  const sandy = (t: Terrain) => t === "n" || t === "R";
  const bx = x * TILE;
  const by = y * TILE;
  const wet = (dx: number, dy: number) => Boolean(sea) && isSea(def, sea!, x + dx, y + dy);
  const side = { t: wet(0, -1), b: wet(0, 1), l: wet(-1, 0), r: wet(1, 0) };
  // How far in from the tile's edge the sand stops: along the shore, a gentle swell (the same
  // function of where it is in the world, so neighbouring tiles meet); sand to sand, a hair over.
  const swell = (along: number, phase: number) => 6 + Math.sin(along / 19 + phase) * 3 + Math.sin(along / 7.3 + phase * 2) * 1.2;
  const over = (dx: number, dy: number) => (sandy(T(dx, dy)) ? -3 : 0);
  const top = (u: number) => (side.t ? swell(bx + u, 1.3) : over(0, -1));
  const bottom = (u: number) => (side.b ? swell(bx + u, 4.1) : over(0, 1));
  const left = (v: number) => (side.l ? swell(by + v, 2.2) : over(-1, 0));
  const right = (v: number) => (side.r ? swell(by + v, 5.7) : over(1, 0));
  const R = 16;
  const N = 8;
  const path = new Path2D();
  const pts: [number, number][] = [];
  // Round the tile clockwise from its top-left corner; a convex corner (sea on both sides) is cut round.
  const tl = side.t && side.l;
  const tr = side.t && side.r;
  const br = side.b && side.r;
  const bl = side.b && side.l;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * TILE;
    if ((tl && u < R) || (tr && u > TILE - R)) continue;
    pts.push([bx + u, by + top(u)]);
  }
  if (tr) pts.push([bx + TILE - right(R) - R * 0.3, by + top(TILE - R) + R * 0.3], [bx + TILE - right(R), by + R]);
  for (let i = 0; i <= N; i++) {
    const v = (i / N) * TILE;
    if ((tr && v < R) || (br && v > TILE - R)) continue;
    pts.push([bx + TILE - right(v), by + v]);
  }
  if (br) pts.push([bx + TILE - right(TILE - R) - R * 0.3, by + TILE - bottom(TILE - R) - R * 0.3], [bx + TILE - R, by + TILE - bottom(TILE - R)]);
  for (let i = N; i >= 0; i--) {
    const u = (i / N) * TILE;
    if ((br && u > TILE - R) || (bl && u < R)) continue;
    pts.push([bx + u, by + TILE - bottom(u)]);
  }
  if (bl) pts.push([bx + left(TILE - R) + R * 0.3, by + TILE - bottom(R) - R * 0.3], [bx + left(TILE - R), by + TILE - R]);
  for (let i = N; i >= 0; i--) {
    const v = (i / N) * TILE;
    if ((bl && v > TILE - R) || (tl && v < R)) continue;
    pts.push([bx + left(v), by + v]);
  }
  if (tl) pts.push([bx + left(R) + R * 0.3, by + top(R) + R * 0.3], [bx + R, by + top(R)]);
  pts.forEach(([px, py], i) => (i ? path.lineTo(px, py) : path.moveTo(px, py)));
  path.closePath();
  const shore = side.t || side.b || side.l || side.r;
  // Only the edges along the shore get foam (a box reaching out over the sea on those sides).
  const foamBox = new Path2D();
  foamBox.rect(bx + (side.l ? -14 : 2), by + (side.t ? -14 : 2), TILE - (side.l ? -14 : 2) - (side.r ? -14 : 2), TILE - (side.t ? -14 : 2) - (side.b ? -14 : 2));
  if (shore) {
    ctx.save();
    ctx.clip(foamBox);
    line(ctx, path, "#eef8f6", 15, 0.32);
    ctx.restore();
  }
  wash(ctx, path, SAND, { alpha: 1, edge: 0, soft: 0.8, grainAmt: 0.22, box: [bx - 6, by - 6, TILE + 12, TILE + 12] });
  ctx.save();
  ctx.clip(path);
  speckle(ctx, r, bx, by, TILE, TILE, 34, ["#d6c398", "#f3e7c9", "#cdb98d", "#b9b09d"], [0.5, 1.3], 0.6);
  // Ripples left by the tide.
  for (let k = 0; k < 2; k++) {
    const yy = by + between(r, 8, TILE - 8);
    line(ctx, curve(bx + between(r, 2, 10), yy, bx + TILE - between(r, 2, 10), yy + between(r, -2, 2), between(r, -2.5, 2.5)), "#f6ecd3", 1.1, 0.55);
  }
  // Now and then a shell, or a pebble.
  if (r() < 0.22) {
    const sx = bx + between(r, 10, TILE - 10);
    const sy = by + between(r, 10, TILE - 10);
    const col = pick(r, ["#fbf3ea", "#f2d6d0", "#efe2c8"]);
    wash(ctx, ellipse(sx, sy, 3.2, 2.4), col, { alpha: 0.95, edge: 0.5, soft: 0, light: 0.4 });
    for (let k = -1; k <= 1; k++) line(ctx, curve(sx, sy + 2, sx + k * 2.6, sy - 1.8, 0), shade(col, -0.25), 0.6, 0.7);
  }
  if (r() < 0.15) wash(ctx, ellipse(bx + between(r, 8, TILE - 8), by + between(r, 8, TILE - 8), 2.4, 1.8), pick(r, ["#a9a59b", "#c9c2b2", "#8f8b82"]), { alpha: 0.9, edge: 0.5, soft: 0, light: 0.4 });
  // Wet sand along the water, and a strand of seaweed where the tide reached.
  for (const [dx, dy, on] of [[0, -1, side.t], [0, 1, side.b], [-1, 0, side.l], [1, 0, side.r]] as const) {
    if (!on) continue;
    const g = dy !== 0 ? ctx.createLinearGradient(0, dy > 0 ? by + TILE : by, 0, dy > 0 ? by + TILE - 22 : by + 22) : ctx.createLinearGradient(dx > 0 ? bx + TILE : bx, 0, dx > 0 ? bx + TILE - 22 : bx + 22, 0);
    g.addColorStop(0, rgba(WET, 0.9));
    g.addColorStop(1, rgba(WET, 0));
    ctx.fillStyle = g;
    ctx.fillRect(bx - 1, by - 1, TILE + 2, TILE + 2);
    if (r() < 0.45) {
      const along = (t: number) => (dy !== 0 ? [bx + t * TILE, dy > 0 ? by + TILE - 19 : by + 19] : [dx > 0 ? bx + TILE - 19 : bx + 19, by + t * TILE]) as [number, number];
      const [ax, ay] = along(between(r, 0.1, 0.4));
      const [cx, cy] = along(between(r, 0.6, 0.9));
      line(ctx, curve(ax, ay, cx, cy, between(r, -3, 3)), pick(r, ["#6b6a3a", "#7a7442", "#5e5f36"]), 1.6, 0.6);
    }
  }
  ctx.restore();
  // A granite kerb where the quay steps down onto the sand.
  if (T(0, -1) === "p") {
    for (let i = 0; i < 4; i++) wash(ctx, rect(bx + i * 11 + 0.5, by - 1, 10, 6, 1.5), pick(r, GRANITE), { alpha: 1, edge: 0.45, soft: 0, light: 0.3 });
    const g = ctx.createLinearGradient(0, by + 5, 0, by + 12);
    g.addColorStop(0, "rgba(90,80,60,0.25)");
    g.addColorStop(1, "rgba(90,80,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(bx, by + 5, TILE, 7);
  }
  // The foam itself, right at the water's edge.
  if (shore) {
    ctx.save();
    ctx.clip(foamBox);
    line(ctx, path, "#fbfdfb", 2.2, 0.85);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// The sea

/** Paint the sea's tiles round this chunk (tiles tx0..tx1, ty0..ty1). */
export function paintSea(ctx: Ctx, def: AreaDef, sea: Sea, tx0: number, ty0: number, tx1: number, ty1: number) {
  const tilesHere: [number, number][] = [];
  // (The sea, the rocks it washes round, and the edge of the beach, which the sand doesn't quite reach.)
  for (let y = Math.max(sea.y0, ty0); y < Math.min(def.rows, ty1); y++)
    for (let x = Math.max(0, tx0); x < Math.min(def.cols, tx1); x++) {
      const t = at(def, x, y);
      if (isSea(def, sea, x, y) || ((t === "R" || t === "n") && nextToSea(def, sea, x, y))) tilesHere.push([x, y]);
    }
  if (!tilesHere.length) return;
  // 1. The water, from the shallows to the deep, in one smooth wash.
  const clip = new Path2D();
  for (const [x, y] of tilesHere) clip.rect(x * TILE - 0.5, y * TILE - 0.5, TILE + 1, TILE + 1);
  ctx.save();
  ctx.clip(clip);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(depthImage(def, sea), -TILE, -TILE, (def.cols + 2) * TILE, (def.rows + 2) * TILE);
  for (const [x, y] of tilesHere) {
    const r = rng(hash(x, y, 83 + sea.seed));
    const col = DEPTH[depthAt(def, sea, x, y) - 1]!;
    for (let i = 0; i < 2; i++) {
      const cx = (x + r()) * TILE;
      const cy = (y + r()) * TILE;
      const rad = between(r, 34, 60);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, rgba(shade(col, between(r, -0.06, 0.06)), 0.28));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }
  ctx.restore();
  // 2. The sky in it, and small waves.
  for (const [x, y] of tilesHere) {
    if (!isSea(def, sea, x, y)) continue;
    const r = rng(hash(x, y, 89 + sea.seed));
    if (r() < 0.22) wash(ctx, ellipse((x + r()) * TILE, (y + r()) * TILE, between(r, 12, 22), between(r, 1.2, 2)), "#e3f3f1", { alpha: 0.22, edge: 0, soft: 1 });
    const n = depthAt(def, sea, x, y) > 2 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      if (r() > 0.55) continue;
      const wx = (x + between(r, 0.15, 0.85)) * TILE;
      const wy = (y + between(r, 0.2, 0.9)) * TILE;
      const len = between(r, 7, 13);
      line(ctx, curve(wx - len, wy, wx + len, wy, -between(r, 2, 4)), "#f2fbfa", 1.3, 0.42);
      line(ctx, curve(wx - len * 0.7, wy + 2.5, wx + len * 0.8, wy + 2.5, -1.5), shade(DEPTH[DEPTH.length - 1]!, -0.1), 1, 0.16);
    }
  }
  // 3. Where it meets the land: foam on the sand, the quay's granite face, spray round the rocks.
  for (const [x, y] of tilesHere) {
    if (!isSea(def, sea, x, y)) continue;
    const r = rng(hash(x, y, 97 + sea.seed));
    const bx = x * TILE;
    const by = y * TILE;
    const n = (dx: number, dy: number) => at(def, x + dx, y + dy);
    const inMap = (dx: number, dy: number) => x + dx >= 0 && y + dy >= 0 && x + dx < def.cols && y + dy < def.rows;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) {
      if (!inMap(dx, dy) || isSea(def, sea, x + dx, y + dy)) continue;
      const t = n(dx, dy);
      // (The beach draws its own foam, along its own edge.)
      if (t === "R") spray(ctx, r, bx, by, dx, dy);
      else if (QUAY.has(t)) quayFace(ctx, r, bx, by, dx, dy);
    }
  }
}

/** A little white water round a rock. */
function spray(ctx: Ctx, r: () => number, bx: number, by: number, dx: number, dy: number) {
  for (let i = 0; i < 4; i++) {
    const t = r();
    const off = between(r, 2, 8);
    const px = dy !== 0 ? bx + t * TILE : dx < 0 ? bx + off : bx + TILE - off;
    const py = dx !== 0 ? by + t * TILE : dy < 0 ? by + off : by + TILE - off;
    wash(ctx, blob(r, px, py, between(r, 3, 6), between(r, 1.5, 3), 0.3, 7), "#f6fbfa", { alpha: 0.6, edge: 0.2, soft: 1 });
  }
}

/** The quay's (or the harbour wall's) granite face going down into the water, weed at the waterline. */
function quayFace(ctx: Ctx, r: () => number, bx: number, by: number, dx: number, dy: number) {
  if (dy > 0) {
    // The quay's far side: only a soft shadow on the water.
    const g = ctx.createLinearGradient(0, by + TILE, 0, by + TILE - 10);
    g.addColorStop(0, "rgba(40,60,70,0.25)");
    g.addColorStop(1, "rgba(40,60,70,0)");
    ctx.fillStyle = g;
    ctx.fillRect(bx, by + TILE - 10, TILE, 10);
    return;
  }
  const deep = dy < 0 ? 14 : 6;
  const x0 = dx > 0 ? bx + TILE - deep : bx;
  const y0 = by;
  const w = dy < 0 ? TILE : deep;
  const h = dy < 0 ? deep : TILE;
  // Courses of granite blocks.
  if (dy < 0) {
    for (let row = 0; row < 2; row++) {
      let sx = x0 - between(r, 0, 8);
      while (sx < x0 + w) {
        const bw = between(r, 10, 17);
        const p = new Path2D();
        p.roundRect(sx + 0.6, y0 + row * 6.5, bw - 1.2, 6, 1.5);
        wash(ctx, p, pick(r, GRANITE), { alpha: 1, edge: 0.45, soft: 0, light: 0.25, grainAmt: 0.15, box: [sx, y0, bw, 14] });
        sx += bw;
      }
    }
  } else {
    for (let row = 0; row < 6; row++) {
      const p = new Path2D();
      p.roundRect(x0 + 0.5, y0 + row * 7.3 + 0.5, w - 1, 6.6, 1.2);
      wash(ctx, p, pick(r, GRANITE), { alpha: 1, edge: 0.45, soft: 0, light: 0.2, box: [x0, y0 + row * 7.3, w, 8] });
    }
  }
  // Weed and a dark wet line where the water laps at it.
  if (dy < 0) {
    ctx.fillStyle = "rgba(70,78,52,0.55)";
    ctx.fillRect(x0, y0 + h - 2.5, w, 2.5);
    for (let i = 0; i < 5; i++) {
      const wx = x0 + r() * w;
      line(ctx, curve(wx, y0 + h - 2, wx + between(r, -2, 2), y0 + h + between(r, 2, 5), 0.5), pick(r, ["#5d6a3a", "#6f7a44", "#4f5a34"]), 1.4, 0.7);
    }
    line(ctx, curve(x0, y0 + h + 1, x0 + w, y0 + h + 1, 0), "#f2fbfa", 1, 0.35);
  } else {
    ctx.fillStyle = "rgba(40,60,70,0.18)";
    ctx.fillRect(dx > 0 ? x0 - 4 : x0 + w, y0, 4, h);
  }
}

/** Glints on the water, coming and going (still, when she'd rather nothing moved). */
export function paintSeaShimmer(ctx: Ctx, def: AreaDef, sea: Sea, time: number, view: { x0: number; y0: number; x1: number; y1: number }) {
  const tx0 = Math.max(0, Math.floor(view.x0 / TILE));
  const tx1 = Math.min(def.cols - 1, Math.floor(view.x1 / TILE));
  const ty0 = Math.max(sea.y0, Math.floor(view.y0 / TILE));
  const ty1 = Math.min(def.rows - 1, Math.floor(view.y1 / TILE));
  ctx.save();
  ctx.strokeStyle = "#f4fbfb";
  ctx.lineCap = "round";
  ctx.lineWidth = 1.2;
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      if (!isSea(def, sea, x, y)) continue;
      const h = hash(x, y, 101 + sea.seed);
      if (h % 100 >= 30) continue;
      const phase = ((h >>> 7) % 628) / 100;
      const a = Math.sin(time * 0.9 + phase);
      if (a <= 0.05) continue;
      const px = (x + ((h >>> 3) % 80) / 100 + 0.1) * TILE + Math.sin(time * 0.35 + phase) * 4;
      const py = (y + ((h >>> 11) % 70) / 100 + 0.15) * TILE;
      const len = 4 + ((h >>> 17) % 8) * a;
      ctx.globalAlpha = 0.55 * a;
      ctx.beginPath();
      ctx.moveTo(px - len, py);
      ctx.quadraticCurveTo(px, py - 1.4, px + len, py);
      ctx.stroke();
    }
  ctx.restore();
}
