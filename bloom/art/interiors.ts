/*
 * How the walls and floors of the houses she visits are finished: plaster and limewash,
 * wallpapers (stripes, sprigs, trellis, dots, damask, gingham, ferns, stars, shells, rosebuds),
 * log walls, rough stone, tongue-and-groove, shiplap, brick, tiles and timber framing; panelling,
 * beadboard or tiles along the foot of the wall; and a few floors of their own (wool carpet,
 * slate, herringbone brick, little bathroom tiles, rush matting).
 *
 * In a house with rooms, any wall with floor in front of it shows its face (as the back wall
 * always has), up to three tiles high, with a beam along its top and a skirting at its foot; the
 * tops of walls seen from above are old timber, edged with plaster. Patterns are laid out in the
 * world's coordinates, so they run on unbroken from one tile to the next. The walls she puts up in
 * her cottage stand two tiles high, as its own do: one down the room is its timber top along its
 * length, with its face at its foot, and its top goes on up to meet the wall it runs into.
 */
import { between, hash, mix, pick, rng, shade } from "../engine/core";
import { blob, curve, ellipse, leaf, line, rect, speckle, wash, type Ctx } from "../engine/paint";
import { TILE, type Dado, type Floor, type PaperPattern, type Terrain, type WallFinish } from "../content/areas/types";

/** What the painters need to know about how a room is finished. */
export type RoomStyle = {
  floor: Floor;
  plaster?: readonly string[];
  panel?: string;
  stripe?: string;
  finish?: WallFinish;
  paper?: { pattern: PaperPattern; ink: string };
  dado?: Dado;
  carpet?: string;
  /** The timber of the walls' tops and the beam along them, where it's painted (old oak otherwise). */
  beam?: string;
};

const PLASTER = ["#efe2c8", "#f2e6cf", "#ecdfc4"] as const;
const BEAM = "#6a4c36";
const SKIRTING = "#7a5a40";
/** Straws, from fresh and pale to old and dusty. */
const STRAWS = ["#e2cb8c", "#d6bb78", "#bf9f5a", "#ead8a2", "#b0904c"] as const;

const isWall = (t: Terrain) => t === "W";
const isOpen = (t: Terrain) => t !== "W" && t !== "H";

/**
 * Where a wall tile is in its wall: how many wall tiles there are between it and the floor in
 * front (0: just above the floor; 1, 2: higher up), or -1 for the top of a wall, seen from above.
 * `high`: how many tiles high the wall stands (the faces of a house with rooms are up to three;
 * the walls she puts up herself, two).
 */
export function faceDepth(T: (x: number, y: number) => Terrain, x: number, y: number, high = 3): number {
  let d = 0;
  let yy = y + 1;
  while (d < high && isWall(T(x, yy))) {
    d++;
    yy++;
  }
  return d < high && isOpen(T(x, yy)) ? d : -1;
}

/** One tile of a wall's face, in a house with rooms (`high`: how many tiles high its walls stand). */
export function paintRoomWall(ctx: Ctx, st: RoomStyle, x: number, y: number, salt: number, T: (x: number, y: number) => Terrain, high = 3) {
  const d = faceDepth(T, x, y, high);
  if (d < 0) return paintWallTop(ctx, st, x, y, T);
  const r = rng(hash(x, y, 59 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  // How high this stretch of face is, and whether this tile is its top.
  const above = T(x, y - 1);
  const top = !isWall(above) || faceDepth(T, x, y - 1, high) < 0;
  paintFinish(ctx, st, x, y, r, { d, top });
  if (top) {
    // (Glass walls have a white-painted beam along their top, like their glazing bars.)
    ctx.fillStyle = st.finish === "glass" ? GLAZING : (st.beam ?? BEAM);
    ctx.fillRect(bx, by, TILE, 9);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(bx, by + 2, TILE, 1.5);
  }
  if (d === 0) paintDado(ctx, st, bx, by, r);
  // The edge of the wall where it ends at a doorway, or turns a corner.
  const jamb = (side: -1 | 1) => {
    const n = T(x + side, y);
    if (isWall(n)) return;
    const g = ctx.createLinearGradient(side < 0 ? bx : bx + TILE, 0, side < 0 ? bx + 6 : bx + TILE - 6, 0);
    g.addColorStop(0, "rgba(70,48,32,0.35)");
    g.addColorStop(1, "rgba(70,48,32,0)");
    ctx.fillStyle = g;
    ctx.fillRect(side < 0 ? bx : bx + TILE - 6, by, 6, TILE);
    ctx.fillStyle = "rgba(90,64,44,0.55)";
    ctx.fillRect(side < 0 ? bx : bx + TILE - 1.5, by, 1.5, TILE);
  };
  jamb(-1);
  jamb(1);
}

/**
 * Where one of her walls down the room runs into another wall, the top of hers going on up over
 * that wall's face (see `Interior.tops`): old timber, as her wall's top is, edged with plaster
 * down both sides where the face meets it.
 */
export function paintJoinedTop(ctx: Ctx, st: RoomStyle, x: number, y: number, T: (x: number, y: number) => Terrain) {
  const bx = x * TILE;
  const by = y * TILE;
  if (st.finish === "glass") return paintGlassTop(ctx, x, y, T);
  ctx.fillStyle = st.beam ?? BEAM;
  ctx.fillRect(bx, by, TILE, TILE);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 3; i++) ctx.fillRect(bx, by + 10 + i * 11, TILE, 1);
  ctx.fillStyle = topEdge(st);
  ctx.fillRect(bx, by, 7, TILE);
  ctx.fillRect(bx + TILE - 7, by, 7, TILE);
  // (A fine shadow where the face behind meets it, down each side.)
  ctx.fillStyle = "rgba(90,64,44,0.55)";
  ctx.fillRect(bx, by, 1.5, TILE);
  ctx.fillRect(bx + TILE - 1.5, by, 1.5, TILE);
}

/** The plaster along the edge of a wall's top, where it meets a room. */
const topEdge = (st: RoomStyle) => (st.beam || st.finish === "logs" || st.finish === "stone" || st.finish === "brick" ? shade((st.plaster ?? PLASTER)[0]!, -0.05) : "#d9c9a8");

/** The top of a wall, seen from above: old timber, edged with plaster where it meets a room. */
function paintWallTop(ctx: Ctx, st: RoomStyle, x: number, y: number, T: (x: number, y: number) => Terrain) {
  const bx = x * TILE;
  const by = y * TILE;
  if (st.finish === "glass") return paintGlassTop(ctx, x, y, T);
  ctx.fillStyle = st.beam ?? BEAM;
  ctx.fillRect(bx, by, TILE, TILE);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 3; i++) ctx.fillRect(bx, by + 10 + i * 11, TILE, 1);
  ctx.fillStyle = topEdge(st);
  const open = (dx: number, dy: number) => isOpen(T(x + dx, y + dy));
  if (open(-1, 0)) ctx.fillRect(bx, by, 7, TILE);
  if (open(1, 0)) ctx.fillRect(bx + TILE - 7, by, 7, TILE);
  if (open(0, -1)) ctx.fillRect(bx, by, TILE, 7);
  // (The left-hand wall of a room has always been edged along its inner side.)
  if (x === 0) ctx.fillRect(bx + TILE - 7, by, 7, TILE);
}

/** White-painted wood, for glass walls' glazing bars and sills. */
const GLAZING = "#f1eee6";

/** The top of a glass wall, seen from above: a white-painted sill, and the glass in it catching the light. */
function paintGlassTop(ctx: Ctx, x: number, y: number, T: (x: number, y: number) => Terrain) {
  const bx = x * TILE;
  const by = y * TILE;
  ctx.fillStyle = GLAZING;
  ctx.fillRect(bx, by, TILE, TILE);
  const across = T(x - 1, y) === "W" || T(x + 1, y) === "W";
  const down = T(x, y - 1) === "W" || T(x, y + 1) === "W";
  // (A strip of glass along the middle of the sill, the way the wall runs.)
  const g = ctx.createLinearGradient(bx, by, bx + TILE, by + TILE);
  g.addColorStop(0, "#d4e6e4");
  g.addColorStop(1, "#bcd6cf");
  ctx.fillStyle = g;
  if (down && !across) ctx.fillRect(bx + 12, by, TILE - 24, TILE);
  else ctx.fillRect(bx, by + 12, TILE, TILE - 24);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  if (down && !across) ctx.fillRect(bx + 14, by, 3, TILE);
  else ctx.fillRect(bx, by + 14, TILE, 3);
  // Glazing bars across it, and a soft shadow where the sill meets the room.
  ctx.fillStyle = GLAZING;
  if (down && !across) ctx.fillRect(bx + 12, by + TILE / 2 - 1.5, TILE - 24, 3);
  else ctx.fillRect(bx + TILE / 2 - 1.5, by + 12, 3, TILE - 24);
  ctx.fillStyle = "rgba(90,100,90,0.18)";
  if (T(x + 1, y) !== "W" && T(x + 1, y) !== "H") ctx.fillRect(bx + TILE - 2, by, 2, TILE);
  if (T(x - 1, y) !== "W" && T(x - 1, y) !== "H") ctx.fillRect(bx, by, 2, TILE);
  if (T(x, y - 1) !== "W" && T(x, y - 1) !== "H") ctx.fillRect(bx, by, TILE, 2);
}

/** The wall's own surface over one tile. `d` is how high up the face it is, `top` whether it's the top of the face. */
export function paintFinish(ctx: Ctx, st: RoomStyle, x: number, y: number, r: () => number, at: { d: number; top: boolean }) {
  const bx = x * TILE;
  const by = y * TILE;
  const box: [number, number, number, number] = [bx, by, TILE, TILE];
  const plaster = st.plaster ?? PLASTER;
  const base = plaster[0]!;
  const finish = st.finish ?? (st.paper ? "paper" : "plaster");
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, TILE, TILE);
  ctx.clip();
  switch (finish) {
    case "glass": {
      // Glass from the panelling to the roof: sky up high, the garden pressed close against it lower down.
      const [hi, lo] = at.d >= 2 ? ["#e4eff4", "#d9e9ee"] : at.d === 1 ? ["#d9e9ee", "#cfe3da"] : ["#cfe3da", "#bcd5bc"];
      const g = ctx.createLinearGradient(0, by, 0, by + TILE);
      g.addColorStop(0, hi);
      g.addColorStop(1, lo);
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, TILE, TILE);
      const rr = rng(hash(x, y, 31));
      const leaves = at.d === 0 ? 6 : at.d === 1 ? 3 : 0;
      for (let i = 0; i < leaves; i++) {
        const cy = at.d === 0 ? by + between(rr, 6, TILE) : by + TILE - between(rr, 0, 10);
        wash(ctx, blob(rr, bx + rr() * TILE, cy, between(rr, 8, 16), between(rr, 6, 12), 0.2, 8), pick(rr, ["#9fbd96", "#87a77f", "#b3cda8"]), { alpha: 0.6, edge: 0, soft: 4, box });
      }
      // A streak of light across the pane.
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + TILE);
      ctx.lineTo(bx + 15, by + TILE);
      ctx.lineTo(bx + 29, by);
      ctx.lineTo(bx + 22, by);
      ctx.closePath();
      ctx.fill();
      // The white glazing bars: down each side and the middle, and across the top of the pane.
      ctx.fillStyle = GLAZING;
      ctx.fillRect(bx, by, 2.5, TILE);
      ctx.fillRect(bx + TILE - 2.5, by, 2.5, TILE);
      ctx.fillRect(bx + TILE / 2 - 1, by, 2, TILE);
      ctx.fillRect(bx, by, TILE, 2);
      ctx.fillStyle = "rgba(110,120,110,0.3)";
      ctx.fillRect(bx + 2.5, by + 2, 0.8, TILE - 2);
      ctx.fillRect(bx + TILE / 2 + 1, by + 2, 0.8, TILE - 2);
      break;
    }
    case "plaster":
      wash(ctx, rect(bx, by, TILE, TILE, 0), pick(r, plaster), { alpha: 1, edge: 0, soft: 0, grainAmt: 0.2, box });
      if (st.stripe) paintStripes(ctx, bx, by, st.stripe);
      break;
    case "limewash": {
      wash(ctx, rect(bx, by, TILE, TILE, 0), pick(r, plaster), { alpha: 1, edge: 0, soft: 0, grainAmt: 0.3, box });
      const rr = rng(hash(x, y, 7));
      for (let i = 0; i < 3; i++) {
        const cx = bx + rr() * TILE;
        const cy = by + rr() * TILE;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, between(rr, 14, 26));
        g.addColorStop(0, rr() < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(150,120,90,0.12)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(bx, by, TILE, TILE);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const sx = bx + rr() * TILE;
        ctx.beginPath();
        ctx.moveTo(sx, by + rr() * 10);
        ctx.quadraticCurveTo(sx + 6, by + 22, sx - 2, by + 30 + rr() * 14);
        ctx.stroke();
      }
      break;
    }
    case "paper": {
      ctx.fillStyle = base;
      ctx.fillRect(bx, by, TILE, TILE);
      paintPaper(ctx, bx, by, x, y, st.paper?.pattern ?? "stripe", st.paper?.ink ?? st.stripe ?? shade(base, -0.15), base);
      break;
    }
    case "logs": {
      // Round logs laid one on another, the chinking pale between them; four to a tile.
      const h = TILE / 4;
      for (let k = 0; k < 4; k++) {
        const row = y * 4 + k;
        const col = pick(rng(hash(row, 3)), plaster);
        const ly = by + k * h;
        const g = ctx.createLinearGradient(0, ly, 0, ly + h);
        g.addColorStop(0, shade(col, 0.16));
        g.addColorStop(0.45, col);
        g.addColorStop(1, shade(col, -0.22));
        ctx.fillStyle = g;
        ctx.fillRect(bx, ly + 1, TILE, h - 1);
        ctx.fillStyle = "#d8c7a0";
        ctx.fillRect(bx, ly, TILE, 1.2);
        // Bark and knots.
        const kr = rng(hash(x, row, 9));
        ctx.fillStyle = "rgba(60,40,25,0.35)";
        for (let i = 0; i < 4; i++) ctx.fillRect(bx + kr() * TILE, ly + 2 + kr() * (h - 5), between(kr, 4, 9), 0.9);
        if (kr() < 0.18) wash(ctx, ellipse(bx + kr() * TILE, ly + h / 2, 2.4, 1.8), shade(col, -0.35), { alpha: 0.9, edge: 0.3 });
      }
      break;
    }
    case "stone": {
      // Rough stones in a lime mortar.
      ctx.fillStyle = "#cdc2ac";
      ctx.fillRect(bx, by, TILE, TILE);
      const sr = rng(hash(x, y, 13));
      const rows = 3;
      for (let k = 0; k < rows; k++) {
        const ry = by + (k * TILE) / rows;
        const n = 2 + (sr() < 0.5 ? 1 : 0);
        let sx = bx - between(sr, 0, 8);
        for (let i = 0; i <= n; i++) {
          const w = TILE / n + between(sr, -4, 6);
          const p = new Path2D();
          p.roundRect(sx + 1.5, ry + 1.5, w - 3, TILE / rows - 3, 5);
          wash(ctx, p, pick(sr, plaster), { alpha: 1, edge: 0.45, soft: 0.3, grainAmt: 0.3, light: 0.3, box });
          sx += w;
        }
      }
      speckle(ctx, sr, bx, by, TILE, TILE, 8, ["#9a907c", "#e8e0cf"], [0.4, 1], 0.5);
      break;
    }
    case "boards": {
      // Tongue-and-groove, painted, running up the wall.
      ctx.fillStyle = pick(r, plaster);
      ctx.fillRect(bx, by, TILE, TILE);
      for (let i = 0; i < 4; i++) {
        const lx = bx + i * (TILE / 4);
        ctx.fillStyle = "rgba(70,60,50,0.22)";
        ctx.fillRect(lx, by, 1.2, TILE);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(lx + 1.2, by, 1, TILE);
      }
      break;
    }
    case "shiplap": {
      // Wide boards laid across, a shadow under each.
      for (let k = 0; k < 4; k++) {
        const ly = by + k * (TILE / 4);
        ctx.fillStyle = shade(pick(rng(hash(y * 4 + k, x >> 2, 5)), plaster), 0);
        ctx.fillRect(bx, ly, TILE, TILE / 4);
        ctx.fillStyle = "rgba(60,50,40,0.28)";
        ctx.fillRect(bx, ly + TILE / 4 - 1.4, TILE, 1.4);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(bx, ly, TILE, 1);
      }
      break;
    }
    case "brick": {
      // Running bond, four courses to a tile (painted, or bare).
      const dark = lum(base) < 0.55;
      ctx.fillStyle = dark ? shade(base, 0.35) : shade(base, -0.14);
      ctx.fillRect(bx, by, TILE, TILE);
      const bh = TILE / 4;
      const bw = TILE / 2;
      for (let k = 0; k < 4; k++) {
        const course = y * 4 + k;
        const off = course % 2 ? bw / 2 : 0;
        for (let i = -1; i < 3; i++) {
          const ex = bx + i * bw + off;
          const col = pick(rng(hash(Math.floor((ex + 1000) / bw), course, 21)), plaster);
          wash(ctx, rect(ex + 1, by + k * bh + 1, bw - 2, bh - 2, 1), col, { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.3, light: 0.25, box });
        }
      }
      break;
    }
    case "tiles": {
      // Square glazed tiles, four by four, with the odd patterned one.
      const t = TILE / 4;
      ctx.fillStyle = shade(base, -0.18);
      ctx.fillRect(bx, by, TILE, TILE);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const tx = bx + i * t;
          const ty = by + j * t;
          ctx.fillStyle = pick(rng(hash(x * 4 + i, y * 4 + j, 23)), plaster);
          ctx.fillRect(tx + 0.7, ty + 0.7, t - 1.4, t - 1.4);
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(tx + 2, ty + 2, t - 6, 1.2);
          if (st.paper && hash(x * 4 + i, y * 4 + j, 29) % 9 === 0) {
            ctx.fillStyle = st.paper.ink;
            ctx.beginPath();
            ctx.moveTo(tx + t / 2, ty + 2.5);
            ctx.lineTo(tx + t - 2.5, ty + t / 2);
            ctx.lineTo(tx + t / 2, ty + t - 2.5);
            ctx.lineTo(tx + 2.5, ty + t / 2);
            ctx.closePath();
            ctx.fill();
          }
        }
      break;
    }
    case "timber": {
      // Timber framing: limed plaster between dark oak posts, a rail, and a brace here and there.
      wash(ctx, rect(bx, by, TILE, TILE, 0), pick(r, plaster), { alpha: 1, edge: 0, soft: 0, grainAmt: 0.25, box });
      const oak = st.panel && st.dado === "none" ? st.panel : "#5e4330";
      ctx.fillStyle = oak;
      if (((x % 3) + 3) % 3 === 0) ctx.fillRect(bx, by, 7, TILE);
      if (at.d === 1) ctx.fillRect(bx, by + TILE / 2 - 3, TILE, 6);
      if (at.d === 2 && ((x % 3) + 3) % 3 === 1) {
        ctx.save();
        ctx.strokeStyle = oak;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(bx - 4, by + TILE + 4);
        ctx.lineTo(bx + TILE + 4, by + 4);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      if (((x % 3) + 3) % 3 === 0) ctx.fillRect(bx + 1, by, 1.2, TILE);
      break;
    }
  }
  ctx.restore();
}

function lum(hex: string): number {
  const n = parseInt(hex.slice(1, 7), 16);
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
}

function paintStripes(ctx: Ctx, bx: number, by: number, ink: string) {
  ctx.fillStyle = ink;
  for (let k = 0; k < 2; k++) {
    ctx.globalAlpha = 0.55;
    ctx.fillRect(bx + 4 + k * 22, by, 9, TILE);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(bx + 16 + k * 22, by, 1.4, TILE);
  }
  ctx.globalAlpha = 1;
}

/** Wallpaper, in a half-drop where it has a motif. */
function paintPaper(ctx: Ctx, bx: number, by: number, x: number, y: number, pattern: PaperPattern, ink: string, ground: string) {
  const leafy = mix(ink, "#6f8f5e", 0.6);
  // The motif's spots on this tile: two per tile, half-dropped.
  const spots: [number, number][] = [
    [bx + 11, by + 11],
    [bx + 33, by + 33],
  ];
  switch (pattern) {
    case "stripe":
      paintStripes(ctx, bx, by, ink);
      return;
    case "dots":
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.7;
      for (const [sx, sy] of [...spots, [bx + 33, by + 11], [bx + 11, by + 33]] as [number, number][]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    case "check": {
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.2;
      for (let k = 0; k < 2; k++) {
        ctx.fillRect(bx + k * 22, by, 11, TILE);
        ctx.fillRect(bx, by + k * 22, TILE, 11);
      }
      ctx.globalAlpha = 1;
      return;
    }
    case "trellis": {
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let k = -1; k <= 2; k++) {
        ctx.moveTo(bx + k * 22, by);
        ctx.lineTo(bx + k * 22 + TILE, by + TILE);
        ctx.moveTo(bx + k * 22 + TILE, by);
        ctx.lineTo(bx + k * 22, by + TILE);
      }
      ctx.stroke();
      ctx.restore();
      for (const [sx, sy] of [[bx, by], [bx + 22, by + 22], [bx + TILE, by], [bx, by + TILE], [bx + TILE, by + TILE]] as [number, number][]) {
        for (let p = 0; p < 4; p++) wash(ctx, ellipse(sx + Math.cos((p * Math.PI) / 2) * 2.2, sy + Math.sin((p * Math.PI) / 2) * 2.2, 1.8, 1.8), ink, { alpha: 0.75, edge: 0.2 });
        wash(ctx, ellipse(sx, sy, 1.2, 1.2), "#f3df9a", { alpha: 0.9, edge: 0.2 });
      }
      return;
    }
    case "sprig":
      for (const [sx, sy] of spots) {
        line(ctx, curve(sx - 3, sy + 5, sx + 2, sy - 4, 2), leafy, 0.9, 0.85);
        wash(ctx, leaf(sx - 1, sy + 2, 4.5, 1.8, -2.4), leafy, { alpha: 0.8, edge: 0.2 });
        wash(ctx, leaf(sx + 1, sy, 4.5, 1.8, -0.6), leafy, { alpha: 0.8, edge: 0.2 });
        for (const [dx, dy] of [[2, -5], [-1, -6], [4, -3]] as const) wash(ctx, ellipse(sx + dx, sy + dy, 1.5, 1.5), ink, { alpha: 0.85, edge: 0.2 });
      }
      return;
    case "rosebud":
      for (const [sx, sy] of spots) {
        line(ctx, curve(sx, sy + 6, sx + 1, sy - 2, 1.5), leafy, 0.9, 0.85);
        wash(ctx, leaf(sx - 1, sy + 3, 4, 1.7, -2.6), leafy, { alpha: 0.8, edge: 0.2 });
        wash(ctx, ellipse(sx + 1, sy - 3.5, 2.6, 3.2), ink, { alpha: 0.9, edge: 0.25, light: 0.3 });
        wash(ctx, ellipse(sx + 0.5, sy - 4.5, 1.2, 1.4), shade(ink, 0.25), { alpha: 0.9, edge: 0.2 });
      }
      return;
    case "damask":
      // A tone-on-tone medallion on every tile, its points touching the next.
      for (const [sx, sy] of [[bx + 22, by + 22]] as [number, number][]) {
        for (let p = 0; p < 4; p++) {
          const a = (p * Math.PI) / 2;
          wash(ctx, leaf(sx + Math.cos(a) * 6, sy + Math.sin(a) * 8, 9, 3.6, a), ink, { alpha: 0.32, edge: 0.15 });
        }
        wash(ctx, ellipse(sx, sy, 3.4, 4.2), ink, { alpha: 0.32, edge: 0.15 });
        for (const [dx, dy] of [[-22, -22], [22, -22], [-22, 22], [22, 22]] as const) wash(ctx, ellipse(sx + dx, sy + dy, 2.2, 2.8), ink, { alpha: 0.28, edge: 0.15 });
      }
      return;
    case "fern":
      for (const [sx, sy] of spots) {
        line(ctx, curve(sx - 6, sy + 7, sx + 6, sy - 7, 2), leafy, 0.9, 0.8);
        for (let i = 0; i < 5; i++) {
          const u = i / 5;
          const px = sx - 6 + u * 12;
          const py = sy + 7 - u * 14;
          wash(ctx, leaf(px, py, 3.6 - u * 1.4, 1.2, -0.3), leafy, { alpha: 0.75, edge: 0.2 });
          wash(ctx, leaf(px, py, 3.6 - u * 1.4, 1.2, -2.2), leafy, { alpha: 0.75, edge: 0.2 });
        }
      }
      return;
    case "stars":
      ctx.fillStyle = ink;
      for (const [sx, sy] of spots) {
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        for (let p = 0; p < 10; p++) {
          const a = -Math.PI / 2 + (p * Math.PI) / 5;
          const rad = p % 2 ? 1.6 : 4;
          ctx.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 0.5;
      for (const [sx, sy] of [[bx + 33, by + 11], [bx + 11, by + 33]] as [number, number][]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    case "shells":
      for (const [sx, sy] of spots) {
        const p = new Path2D();
        p.moveTo(sx, sy + 4);
        p.lineTo(sx - 5, sy - 2);
        p.quadraticCurveTo(sx, sy - 7, sx + 5, sy - 2);
        p.closePath();
        wash(ctx, p, ink, { alpha: 0.6, edge: 0.2, light: 0.3 });
        ctx.strokeStyle = shade(ground, -0.08);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (const dx of [-2.6, 0, 2.6]) {
          ctx.moveTo(sx, sy + 3.5);
          ctx.lineTo(sx + dx, sy - 3.5);
        }
        ctx.stroke();
      }
      return;
  }
}

/** Along the foot of the wall (the lowest tile of its face): panelling, beadboard, tiles or a rail; and the skirting. */
function paintDado(ctx: Ctx, st: RoomStyle, bx: number, by: number, r: () => number) {
  const dado = st.dado ?? (st.finish === "logs" || st.finish === "stone" || st.finish === "tiles" || st.finish === "brick" || st.finish === "boards" ? "none" : "panel");
  const panel = st.panel ?? "#b9946c";
  switch (dado) {
    case "panel":
      ctx.fillStyle = panel;
      ctx.fillRect(bx, by + 16, TILE, TILE - 16);
      ctx.fillStyle = "rgba(90,60,40,0.35)";
      ctx.fillRect(bx, by + 16, TILE, 1.5);
      ctx.strokeStyle = "rgba(90,60,40,0.3)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 4, by + 21, TILE - 8, TILE - 30);
      break;
    case "beadboard":
      ctx.fillStyle = panel;
      ctx.fillRect(bx, by + 15, TILE, TILE - 15);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = "rgba(70,55,40,0.22)";
        ctx.fillRect(bx + i * (TILE / 8), by + 18, 1, TILE - 18);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(bx + i * (TILE / 8) + 1, by + 18, 1, TILE - 18);
      }
      ctx.fillStyle = shade(panel, -0.18);
      ctx.fillRect(bx, by + 14, TILE, 4);
      break;
    case "tiles": {
      const t = TILE / 8;
      ctx.fillStyle = shade(panel, -0.25);
      ctx.fillRect(bx, by + 18, TILE, TILE - 18);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = j === 0 ? shade(panel, -0.12) : pick(r, [panel, shade(panel, 0.05), shade(panel, -0.04)]);
          ctx.fillRect(bx + i * t + 0.5, by + 18 + j * t + 0.5, t - 1, t - 1);
        }
      break;
    }
    case "rail":
      ctx.fillStyle = panel;
      ctx.fillRect(bx, by + 17, TILE, 3);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(bx, by + 17, TILE, 1);
      break;
    case "none":
      break;
  }
  if (st.finish === "logs" || st.finish === "stone") {
    ctx.fillStyle = "rgba(50,35,25,0.3)";
    ctx.fillRect(bx, by + TILE - 3, TILE, 3);
    return;
  }
  // (Painted woodwork has its skirting painted to match.)
  ctx.fillStyle = st.beam ? shade(st.beam, -0.06) : SKIRTING;
  ctx.fillRect(bx, by + TILE - 6, TILE, 6);
}

/** The houses' own floors: wool carpet, slate, herringbone brick, little bathroom tiles, rush matting. (False if it isn't one of them.) */
export function paintHouseFloor(ctx: Ctx, st: RoomStyle, x: number, y: number, salt: number): boolean {
  const r = rng(hash(x, y, 41 + salt));
  const bx = x * TILE;
  const by = y * TILE;
  const box: [number, number, number, number] = [bx, by, TILE, TILE];
  switch (st.floor) {
    case "carpet": {
      const c = st.carpet ?? "#b98a8a";
      ctx.fillStyle = c;
      ctx.fillRect(bx, by, TILE, TILE);
      // A soft pile, and a faint little diamond woven in.
      speckle(ctx, r, bx, by, TILE, TILE, 40, [shade(c, 0.1), shade(c, -0.08)], [0.5, 1.1], 0.5);
      ctx.fillStyle = shade(c, -0.12);
      ctx.globalAlpha = 0.45;
      for (const [sx, sy] of [[bx + 11, by + 11], [bx + 33, by + 33]] as [number, number][]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx + 4, sy);
        ctx.lineTo(sx, sy + 4);
        ctx.lineTo(sx - 4, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return true;
    }
    case "slate": {
      const vertical = (x + y) % 2 === 0;
      const split = between(r, 0.4, 0.6);
      const parts = vertical
        ? [[bx + 1.5, by + 1.5, TILE * split - 2, TILE - 3], [bx + TILE * split + 0.5, by + 1.5, TILE * (1 - split) - 2, TILE - 3]]
        : [[bx + 1.5, by + 1.5, TILE - 3, TILE * split - 2], [bx + 1.5, by + TILE * split + 0.5, TILE - 3, TILE * (1 - split) - 2]];
      ctx.fillStyle = "#4b5256";
      ctx.fillRect(bx, by, TILE, TILE);
      for (const [px, py, pw, ph] of parts) {
        const p = new Path2D();
        p.roundRect(px!, py!, pw!, ph!, 2);
        wash(ctx, p, pick(r, ["#6b7378", "#646c71", "#737b80", "#5f676c"]), { alpha: 1, edge: 0.35, soft: 0, grainAmt: 0.3, light: 0.2, box });
      }
      speckle(ctx, r, bx, by, TILE, TILE, 6, ["#8a9296", "#4f575b"], [0.4, 1], 0.5);
      return true;
    }
    case "brickfloor": {
      // Bricks laid in a basketweave: pairs, turned each way in turn.
      ctx.fillStyle = "#d9c3a8";
      ctx.fillRect(bx, by, TILE, TILE);
      const h = TILE / 2;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const px = bx + i * h;
          const py = by + j * h;
          const across = (x * 2 + i + y * 2 + j) % 2 === 0;
          for (let b = 0; b < 2; b++) {
            const col = pick(r, ["#b5654a", "#a85b42", "#c0704f", "#b06048"]);
            const pr = across ? rect(px + 0.8, py + b * (h / 2) + 0.8, h - 1.6, h / 2 - 1.6, 1) : rect(px + b * (h / 2) + 0.8, py + 0.8, h / 2 - 1.6, h - 1.6, 1);
            wash(ctx, pr, col, { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.35, light: 0.2, box });
          }
        }
      return true;
    }
    case "mosaic": {
      // Little white tiles, six to a tile each way, a blue one here and there.
      const t = TILE / 6;
      ctx.fillStyle = "#b9b3a8";
      ctx.fillRect(bx, by, TILE, TILE);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 6; i++) {
          const blue = hash(x * 6 + i, y * 6 + j, 31) % 23 === 0;
          ctx.fillStyle = blue ? "#7ea6c4" : pick(r, ["#f4f1ea", "#efebe3", "#f7f4ee"]);
          ctx.fillRect(bx + i * t + 0.6, by + j * t + 0.6, t - 1.2, t - 1.2);
        }
      return true;
    }
    case "rush": {
      // Rush matting: squares stitched together, each woven in a herringbone.
      ctx.fillStyle = "#cdb27a";
      ctx.fillRect(bx, by, TILE, TILE);
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 8; k++) {
        const ly = by + k * (TILE / 8) + 2.75;
        ctx.strokeStyle = k % 2 ? "rgba(140,110,60,0.45)" : "rgba(255,240,200,0.35)";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const lx = bx + i * (TILE / 8);
          ctx.moveTo(lx, ly + (k % 2 ? 2 : -2));
          ctx.lineTo(lx + TILE / 16, ly);
          ctx.lineTo(lx + TILE / 8, ly + (k % 2 ? 2 : -2));
        }
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(120,90,50,0.4)";
      ctx.fillRect(bx, by, TILE, 1);
      ctx.fillRect(bx, by, 1, TILE);
      return true;
    }
    case "straw": {
      // Loose straw over a beaten earth floor: the earth showing through here and there, and the
      // straws lying every which way (each one kept inside its own tile, turned back where it would
      // run over the edge, so the tiles meet without a seam).
      ctx.fillStyle = "#c8ad74";
      ctx.fillRect(bx, by, TILE, TILE);
      for (let i = 0; i < 2; i++) if (r() < 0.5) wash(ctx, ellipse(bx + between(r, 12, 32), by + between(r, 12, 32), between(r, 4, 8), between(r, 2.5, 4.5)), "#9a8460", { alpha: 0.32, edge: 0.4, soft: 0, box });
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < 32; i++) {
        const len = between(r, 6, 13);
        const a = between(r, 0, Math.PI);
        const x0 = bx + between(r, 2, TILE - 2);
        const y0 = by + between(r, 2, TILE - 2);
        let dx = Math.cos(a) * len;
        let dy = Math.sin(a) * len;
        if (x0 + dx < bx + 1.5 || x0 + dx > bx + TILE - 1.5) dx = -dx;
        if (y0 + dy < by + 1.5 || y0 + dy > by + TILE - 1.5) dy = -dy;
        ctx.strokeStyle = pick(r, STRAWS);
        ctx.globalAlpha = between(r, 0.5, 0.88);
        ctx.lineWidth = between(r, 0.8, 1.4);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x0 + dx / 2 + between(r, -1.2, 1.2), y0 + dy / 2 + between(r, -1.2, 1.2), x0 + dx, y0 + dy);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }
    default:
      return false;
  }
}

/** A wooden threshold where one room's floor meets another's (along the edge of this tile, `side`). */
export function paintThreshold(ctx: Ctx, x: number, y: number, side: "top" | "left") {
  const bx = x * TILE;
  const by = y * TILE;
  if (side === "top") {
    wash(ctx, rect(bx - 0.5, by - 3, TILE + 1, 6, 1.5), "#9a7a5a", { alpha: 1, edge: 0.4, soft: 0, light: 0.4, grainAmt: 0.25 });
    ctx.fillStyle = "rgba(60,40,25,0.3)";
    ctx.fillRect(bx, by + 3, TILE, 1);
  } else {
    wash(ctx, rect(bx - 3, by - 0.5, 6, TILE + 1, 1.5), "#9a7a5a", { alpha: 1, edge: 0.4, soft: 0, light: 0.4, grainAmt: 0.25 });
    ctx.fillStyle = "rgba(60,40,25,0.3)";
    ctx.fillRect(bx + 3, by, 1, TILE);
  }
}
