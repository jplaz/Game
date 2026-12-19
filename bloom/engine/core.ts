/*
 * Engine core: seeded randomness, small math helpers, color mixing, the walkable grid
 * with A* pathfinding, and the camera. Pure and framework-free (unit tested).
 */

// ---------------------------------------------------------------------------
// Randomness (deterministic, so art and layout look the same on every visit)

export function hash(...parts: number[]): number {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    h ^= Math.floor(p * 1000) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
  }
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (r: () => number, a: number, b: number) => a + (b - a) * r();
export const pick = <T>(r: () => number, items: readonly T[]): T => items[Math.floor(r() * items.length) % items.length]!;

// ---------------------------------------------------------------------------
// Math

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
export const easeOutBack = (t: number) => {
  const c = 1.6;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

// ---------------------------------------------------------------------------
// Color (hex in, CSS out)

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (c: [number, number, number]) => `#${c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("")}`;

export function mix(a: string, b: string, t: number): string {
  const x = parse(a);
  const y = parse(b);
  return toHex([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]);
}
export const shade = (c: string, amt: number) => (amt >= 0 ? mix(c, "#ffffff", amt) : mix(c, "#2a2018", -amt));
export function rgba(c: string, a: number): string {
  const [r, g, b] = parse(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------------------------------------------------------------------------
// The walkable grid and pathfinding (8 directions, no cutting corners)

export type Tile = readonly [number, number];

export class Grid {
  readonly cols: number;
  readonly rows: number;
  private readonly blocked: Uint8Array;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.blocked = new Uint8Array(cols * rows);
  }
  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }
  walkable(x: number, y: number) {
    return this.inside(x, y) && this.blocked[y * this.cols + x] === 0;
  }
  /** Blocking is counted, so two things on one tile (say, a fence and a pot) both have to go. */
  block(x: number, y: number, on: boolean) {
    if (!this.inside(x, y)) return;
    const i = y * this.cols + x;
    this.blocked[i] = on ? Math.min(255, this.blocked[i]! + 1) : Math.max(0, this.blocked[i]! - 1);
  }
  clone(): Grid {
    const g = new Grid(this.cols, this.rows);
    g.blocked.set(this.blocked);
    return g;
  }
}

const DIRS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/** A* from one tile to another; null if there is no way there. Includes start and goal. */
export function findPath(grid: Grid, from: Tile, to: Tile, maxNodes = 4000): Tile[] | null {
  const [sx, sy] = from;
  const [gx, gy] = to;
  if (!grid.walkable(gx, gy)) return null;
  if (sx === gx && sy === gy) return [from];
  const W = grid.cols;
  const key = (x: number, y: number) => y * W + x;
  const g = new Map<number, number>([[key(sx, sy), 0]]);
  const came = new Map<number, number>();
  const closed = new Set<number>();
  const h = (x: number, y: number) => {
    const dx = Math.abs(x - gx);
    const dy = Math.abs(y - gy);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  // A small binary heap of [f, key].
  const heap: [number, number][] = [[h(sx, sy), key(sx, sy)]];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = (): [number, number] | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length && last) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  let expanded = 0;
  for (let cur = pop(); cur; cur = pop()) {
    const k = cur[1];
    if (closed.has(k)) continue;
    closed.add(k);
    const x = k % W;
    const y = (k - x) / W;
    if (x === gx && y === gy) {
      const out: Tile[] = [[x, y]];
      let c = k;
      while (came.has(c)) {
        c = came.get(c)!;
        out.push([c % W, Math.floor(c / W)]);
      }
      return out.reverse();
    }
    if (++expanded > maxNodes) return null;
    const gc = g.get(k)!;
    for (const [dx, dy, cost] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.walkable(nx, ny)) continue;
      if (dx && dy && (!grid.walkable(x + dx, y) || !grid.walkable(x, y + dy))) continue;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      const ng = gc + cost;
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        came.set(nk, k);
        push([ng + h(nx, ny), nk]);
      }
    }
  }
  return null;
}

/** True if a straight walk between two tile centres stays on walkable tiles. */
export function clearLine(grid: Grid, a: Tile, b: Tile): boolean {
  const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 3);
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    const fx = a[0] + (b[0] - a[0]) * t;
    const fy = a[1] + (b[1] - a[1]) * t;
    // Check the tiles a body would brush on its way through (a little either side).
    for (const [ox, oy] of [
      [0, 0],
      [0.3, 0.3],
      [-0.3, -0.3],
      [0.3, -0.3],
      [-0.3, 0.3],
    ] as const) {
      if (!grid.walkable(Math.round(fx + ox), Math.round(fy + oy))) return false;
    }
  }
  return true;
}

/** Fewer, straighter steps: skip corners that can be walked straight past. */
export function smoothPath(grid: Grid, path: Tile[]): Tile[] {
  if (path.length <= 2) return path;
  const out: Tile[] = [path[0]!];
  let anchor = 0;
  for (let i = 2; i < path.length; i++) {
    if (!clearLine(grid, path[anchor]!, path[i]!)) {
      out.push(path[i - 1]!);
      anchor = i - 1;
    }
  }
  out.push(path[path.length - 1]!);
  return out;
}

/**
 * Where to stand to reach a target (a plant, brambles, an animal): the walkable tile next
 * to it with the shortest walk. Null if none can be reached.
 */
/**
 * Where to stand to work on these tiles: right beside them if she can get there; if every
 * tile beside them is taken (a plant in the middle of a full bed), one tile further out,
 * reaching over (as anyone would, with a watering can).
 */
export function standingSpot(grid: Grid, from: Tile, targets: readonly Tile[], reach = 2): { spot: Tile; path: Tile[] } | null {
  for (let ring = 1; ring <= reach; ring++) {
    let best: { spot: Tile; path: Tile[]; cost: number } | null = null;
    const seen = new Set<string>();
    for (const [tx, ty] of targets) {
      for (let dy = -ring; dy <= ring; dy++)
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const s: Tile = [tx + dx, ty + dy];
          const id = `${s[0]},${s[1]}`;
          if (seen.has(id) || !grid.walkable(s[0], s[1])) continue;
          seen.add(id);
          const path = findPath(grid, from, s);
          if (!path) continue;
          // Prefer standing beside or in front of it (not on a diagonal) when it's no further.
          const cost = pathLength(path) + (dx && dy ? 0.6 : dy === ring ? 0 : 0.2);
          if (!best || cost < best.cost) best = { spot: s, path, cost };
        }
    }
    if (best) return { spot: best.spot, path: best.path };
  }
  return null;
}

export function pathLength(path: readonly Tile[]): number {
  let d = 0;
  for (let i = 1; i < path.length; i++) d += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
  return d;
}

// ---------------------------------------------------------------------------
// Camera: the view's centre in world units, and how far it's zoomed

export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  viewW = 390;
  viewH = 700;
  minZoom = 0.55;
  maxZoom = 1.8;
  /** Space kept clear at the top and bottom of the screen for the bars (screen points). */
  insetTop = 0;
  insetBottom = 0;
  /** A place seen whole (a train carriage): while it fits from top to bottom, it stays in the middle, rather than following her up and down. */
  fitY = false;
  vx = 0;
  vy = 0;
  constructor(
    public worldW: number,
    public worldH: number,
    readonly margin = 60,
  ) {}
  /** A different area: a different size of world. */
  setWorld(w: number, h: number) {
    this.worldW = w;
    this.worldH = h;
    this.clamp();
  }

  toScreen(wx: number, wy: number): [number, number] {
    return [(wx - this.x) * this.zoom + this.viewW / 2, (wy - this.y) * this.zoom + this.centreY()];
  }
  toWorld(sx: number, sy: number): [number, number] {
    return [(sx - this.viewW / 2) / this.zoom + this.x, (sy - this.centreY()) / this.zoom + this.y];
  }
  private centreY() {
    return this.insetTop + (this.viewH - this.insetTop - this.insetBottom) / 2;
  }
  /** Keeps the garden on screen: it can't be dragged out of view, and small gardens stay centred. */
  clamp() {
    this.zoom = clamp(this.zoom, this.minZoom, this.maxZoom);
    const halfW = this.viewW / 2 / this.zoom;
    const usableH = this.viewH - this.insetTop - this.insetBottom;
    const halfH = usableH / 2 / this.zoom;
    const m = this.margin;
    this.x = this.worldW + 2 * m <= halfW * 2 ? this.worldW / 2 : clamp(this.x, halfW - m, this.worldW + m - halfW);
    this.y = this.worldH + 2 * m <= halfH * 2 || (this.fitY && this.worldH <= halfH * 2) ? this.worldH / 2 : clamp(this.y, halfH - m - 40, this.worldH + m - halfH);
  }
  panBy(dxScreen: number, dyScreen: number) {
    this.x -= dxScreen / this.zoom;
    this.y -= dyScreen / this.zoom;
    this.clamp();
  }
  /** Zoom by a factor while keeping the point under the fingers in place. */
  zoomAt(factor: number, sx: number, sy: number) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.zoom = clamp(this.zoom * factor, this.minZoom, this.maxZoom);
    const [nx, ny] = this.toWorld(sx, sy);
    this.x += wx - nx;
    this.y += wy - ny;
    this.clamp();
  }
  /** Where the view's center would be, put on this point (kept in bounds, as clamp keeps it), without moving it. */
  aimAt(wx: number, wy: number): [number, number] {
    const { x, y } = this;
    this.x = wx;
    this.y = wy;
    this.clamp();
    const out: [number, number] = [this.x, this.y];
    this.x = x;
    this.y = y;
    return out;
  }
  /**
   * Where the view's center would go to bring this world rectangle into the clear part of the screen
   * (between the bars), `pad` screen points inside its edges, moving as little as it can (not at all,
   * if it's there already; a rectangle too big for it is centered). Kept in bounds, as clamp keeps
   * it; the view itself isn't moved.
   */
  reveal(x0: number, y0: number, x1: number, y1: number, pad = 16): [number, number] {
    const halfW = this.viewW / 2 / this.zoom;
    const halfH = (this.viewH - this.insetTop - this.insetBottom) / 2 / this.zoom;
    const p = pad / this.zoom;
    const along = (c: number, half: number, a: number, b: number) =>
      b - a + 2 * p >= 2 * half ? (a + b) / 2 : a - p < c - half ? a - p + half : b + p > c + half ? b + p - half : c;
    return this.aimAt(along(this.x, halfW, x0, x1), along(this.y, halfH, y0, y1));
  }
  /** Gently glide towards a point (dt in seconds). */
  follow(wx: number, wy: number, dt: number, rate = 4) {
    const k = 1 - Math.exp(-rate * dt);
    this.x += (wx - this.x) * k;
    this.y += (wy - this.y) * k;
    this.clamp();
  }
  /** After a flick, keep drifting and slow down (dt in seconds). Returns true while still moving. */
  coast(dt: number): boolean {
    if (Math.abs(this.vx) < 4 && Math.abs(this.vy) < 4) {
      this.vx = this.vy = 0;
      return false;
    }
    this.panBy(this.vx * dt, this.vy * dt);
    const decay = Math.exp(-5 * dt);
    this.vx *= decay;
    this.vy *= decay;
    return true;
  }
  /** The world rectangle on screen, with a margin (world units). */
  visible(pad = 0): { x0: number; y0: number; x1: number; y1: number } {
    const [x0, y0] = this.toWorld(0, 0);
    const [x1, y1] = this.toWorld(this.viewW, this.viewH);
    return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  }
}
