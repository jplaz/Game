// Every tile of the realm, painted.
//
// Three kinds of painting, which the world renderer puts together:
//   - grounds, painted into the map's cached chunks in layers, each spilling
//     a little over the edges of whatever lies lower, so a lane runs into a
//     meadow instead of meeting it on a ruled line;
//   - structures (walls, roofs, cliffs, floors, furniture that lies flat),
//     painted into the chunks over the ground;
//   - standing things (trees, posts, barrels, the throne), painted once into
//     sprites of their own and drawn in depth order with the people, so you
//     walk behind a tree and in front of it.

import {
  seeded, hash, shade, mix, rgba, blob, slab, poly, ellipse, rect, leaf, curve,
  wash, glaze, shadow, glow, line, speckle, canvas, paper,
} from './paint.js';
import { PAL, HOUSE_COLOURS } from './palette.js';
import { TILE_DEFS, TILE_GROUP, GROUND_OF_CHAR, groundUnder } from '../art/tiles.js';

/** Device pixels per tile in the cached paintings. */
export const PX = 64;

// ---------------------------------------------------------------- grounds --

const FLOOR_GROUND = {
  ...GROUND_OF_CHAR,
  '~': 'water', ':': 'moat', 'i': 'ice', '&': 'scree', 'c': 'carpet',
  '+': 'moat', 't': 'water', 'm': 'chasm', '?': null, '/': null, 'D': null,
  'E': null, '<': 'wood', 'b': 'wood', 'L': 'grass', '^': 'sky',
};

/* Painting order. A ground spills over the edges of any ground lower than
   itself, never the other way, which is what decides which way a shore runs. */
const LAYER = {
  sky: -2, chasm: -1, water: 0, moat: 0, sand: 1, earth: 2, cave: 2, scree: 2,
  grass: 3, ice: 3.5, snow: 4, track: 5, stone: 6, flag: 6, wood: 7, carpet: 8,
};

/** The ground painted on (or under) a tile. */
export function groundOf(map, x, y) {
  const char = tileAt(map, x, y);
  if (char in FLOOR_GROUND && FLOOR_GROUND[char]) return FLOOR_GROUND[char];
  const named = groundUnder(map, x, y);
  if (named && LAYER[named] !== undefined) return named;
  return map.ground && LAYER[map.ground] !== undefined ? map.ground : 'grass';
}

export function tileAt(map, x, y) {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return null;
  const grid = map.grid ?? map.tiles;
  const row = grid[y];
  return (typeof row === 'string' ? row[x] : row?.[x]) ?? null;
}

export function layerOf(ground) {
  return LAYER[ground] ?? 3;
}

const P = PX;
const H = P / 2;

/** Fills the tile and lets a little colour spill over lower neighbours. */
function base(ctx, r, color, t, spillColor = color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, P, P);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    if (!t.lower(dx, dy)) continue;
    for (let i = 0; i < 3; i++) {
      const along = (i + 0.5 + (r() - 0.5) * 0.6) / 3;
      const cx = dx === 0 ? along * P : (dx > 0 ? P : 0);
      const cy = dy === 0 ? along * P : (dy > 0 ? P : 0);
      const path = blob(r, cx, cy, P * (0.2 + r() * 0.1), P * (0.14 + r() * 0.08), 0.25, 9);
      wash(ctx, path, spillColor, { alpha: 0.95, edge: 0.15, grainAmt: 0, soft: 1.5 });
    }
  }
}

function patches(ctx, r, colors, count, alpha = 0.35, size = 0.3) {
  for (let i = 0; i < count; i++) {
    const path = blob(r, r() * P, r() * P, P * size * (0.5 + r() * 0.6), P * size * (0.35 + r() * 0.4), 0.3, 9);
    glaze(ctx, path, colors[Math.floor(r() * colors.length)], alpha * (0.5 + r() * 0.5));
  }
}

function blades(ctx, r, color, count, len = 0.12, alpha = 0.5) {
  for (let i = 0; i < count; i++) {
    const x = r() * P;
    const y = r() * P;
    line(ctx, curve(x, y, x + (r() - 0.5) * P * 0.06, y - P * len * (0.5 + r()), (r() - 0.5) * 3), color, 1.1, alpha);
  }
}

const GROUND_PAINT = {
  grass(ctx, r, t) {
    const g = t.tone.grass;
    base(ctx, r, g, t);
    patches(ctx, r, [shade(g, 0.18), shade(g, -0.16), mix(g, PAL.grassDry, 0.5)], 4, 0.32);
    blades(ctx, r, shade(g, -0.3), 9, 0.1, 0.45);
    blades(ctx, r, shade(g, 0.3), 5, 0.08, 0.45);
    if (r() < 0.18) speckle(ctx, r, 6, 6, P - 12, P - 12, 3, ['#e8e2c8', '#d8c050', '#b8a0c8'], [1, 1.8], 0.7);
  },
  snow(ctx, r, t) {
    base(ctx, r, PAL.snow, t);
    patches(ctx, r, [PAL.snowShade, PAL.snowBlue], 3, 0.22, 0.34);
    patches(ctx, r, [PAL.snowWarm], 2, 0.5, 0.25);
    speckle(ctx, r, 0, 0, P, P, 6, ['#ffffff', '#c8d4e0'], [0.6, 1.2], 0.8);
    if (r() < 0.3) {
      const x = r() * P;
      line(ctx, curve(x, P * 0.7, x + P * 0.3, P * 0.62, 4), PAL.snowShade, 1.4, 0.5);
    }
  },
  ice(ctx, r, t) {
    base(ctx, r, PAL.ice, t);
    patches(ctx, r, [PAL.iceDark, '#e8f2f6'], 3, 0.3);
    for (let i = 0; i < 3; i++) {
      const x = r() * P;
      const y = r() * P;
      line(ctx, curve(x, y, x + (r() - 0.5) * P * 0.7, y + (r() - 0.5) * P * 0.7, (r() - 0.5) * 8), '#f4fbff', 1, 0.8);
    }
  },
  track(ctx, r, t) {
    base(ctx, r, PAL.track, t);
    patches(ctx, r, [PAL.trackLight, PAL.trackDark], 4, 0.3);
    const vertical = t.same(0, -1) || t.same(0, 1);
    const horizontal = t.same(-1, 0) || t.same(1, 0);
    // Cart ruts, along whichever way the lane runs.
    if (vertical || !horizontal) {
      for (const x of [0.34, 0.66]) line(ctx, curve(P * x, 0, P * x + (r() - 0.5) * 3, P, (r() - 0.5) * 4), PAL.trackDark, 2, 0.35);
    }
    if (horizontal) {
      for (const y of [0.36, 0.66]) line(ctx, curve(0, P * y, P, P * y + (r() - 0.5) * 3, (r() - 0.5) * 4), PAL.trackDark, 2, 0.35);
    }
    speckle(ctx, r, 0, 0, P, P, 10, [PAL.trackDark, '#a8a090', '#6a5a48'], [0.8, 2], 0.6);
  },
  earth(ctx, r, t) {
    base(ctx, r, PAL.earth, t);
    patches(ctx, r, [PAL.earthDark, PAL.earthLight], 5, 0.3);
    speckle(ctx, r, 0, 0, P, P, 14, [PAL.earthDark, '#3e3228', '#8a7a62'], [0.8, 2], 0.6);
  },
  sand(ctx, r, t) {
    base(ctx, r, PAL.sand, t);
    patches(ctx, r, [PAL.sandLight, PAL.sandDark], 4, 0.3);
    for (let i = 0; i < 3; i++) {
      const y = P * (0.2 + i * 0.3 + (r() - 0.5) * 0.1);
      line(ctx, curve(P * 0.05, y, P * 0.95, y + (r() - 0.5) * 4, 5 + r() * 4), PAL.sandDark, 1.2, 0.35);
    }
    speckle(ctx, r, 0, 0, P, P, 8, [PAL.sandDark, '#f0e6cc'], [0.6, 1.4], 0.6);
  },
  stone(ctx, r, t) {
    base(ctx, r, PAL.cobbleDark, t, PAL.cobble);
    // Cobbles: three rows of rounded stones, offset course by course.
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 0.5;
      for (let col = -1; col < 4; col++) {
        const cx = ((col + off + 0.5) / 3.5) * P;
        const cy = ((row + 0.5) / 4) * P;
        const tone = [PAL.cobble, PAL.cobbleLight, shade(PAL.cobble, -0.08)][Math.floor(r() * 3)];
        wash(ctx, blob(r, cx, cy, P * 0.13, P * 0.095, 0.18, 8), tone, { alpha: 0.95, edge: 0.4, grainAmt: 0.25, soft: 0.6, light: 0.4, box: [cx - 12, cy - 10, 24, 20] });
      }
    }
  },
  flag(ctx, r, t) {
    base(ctx, r, PAL.flagDark, t, PAL.flag);
    const cells = [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    for (const [x, y, w, h] of cells) {
      const tone = mix(PAL.flag, r() < 0.5 ? PAL.flagLight : PAL.flagDark, r() * 0.35);
      wash(ctx, slab(r, x * P + 1.5, y * P + 1.5, w * P - 3, h * P - 3, 0.9), tone, { alpha: 0.95, edge: 0.3, grainAmt: 0.25, soft: 0.4, light: 0.35, box: [x * P, y * P, w * P, h * P] });
    }
  },
  water(ctx, r, t, deep = PAL.water) {
    const g = ctx.createLinearGradient(0, 0, P, P);
    g.addColorStop(0, shade(deep, 0.1));
    g.addColorStop(1, shade(deep, -0.12));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, P, P);
    patches(ctx, r, [PAL.waterMid, shade(deep, -0.2)], 3, 0.35, 0.35);
    for (let i = 0; i < 3; i++) {
      const x = r() * P * 0.7;
      const y = r() * P;
      line(ctx, curve(x, y, x + P * (0.15 + r() * 0.2), y, -2), PAL.waterLight, 1.2, 0.35);
    }
    // Foam where it meets the land.
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (t.waterAt(dx, dy)) continue;
      const k = 0.14;
      const path = dx === 0
        ? curve(0, dy < 0 ? P * k : P * (1 - k), P, dy < 0 ? P * k : P * (1 - k), (r() - 0.5) * 6)
        : curve(dx < 0 ? P * k : P * (1 - k), 0, dx < 0 ? P * k : P * (1 - k), P, (r() - 0.5) * 6);
      line(ctx, path, PAL.foam, 2.2, 0.55);
    }
  },
  moat(ctx, r, t) {
    GROUND_PAINT.water(ctx, r, t, PAL.moat);
    // Revetment: dressed stone lining the cut.
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (t.waterAt(dx, dy)) continue;
      const k = P * 0.12;
      const box = dx === 0 ? [0, dy < 0 ? 0 : P - k, P, k] : [dx < 0 ? 0 : P - k, 0, k, P];
      wash(ctx, rect(...box), PAL.stoneDark, { alpha: 0.95, edge: 0.3, grainAmt: 0.3, soft: 0 });
    }
  },
  cave(ctx, r, t) {
    base(ctx, r, PAL.cave, t);
    patches(ctx, r, [PAL.caveDark, PAL.caveLight], 4, 0.3);
    speckle(ctx, r, 0, 0, P, P, 16, [PAL.caveDark, PAL.caveLight, '#7a7068'], [0.8, 2.2], 0.6);
  },
  scree(ctx, r, t) {
    base(ctx, r, PAL.scree, t);
    patches(ctx, r, [PAL.caveDark, PAL.cliffLight], 3, 0.25);
    for (let i = 0; i < 7; i++) {
      const cx = r() * P;
      const cy = r() * P;
      wash(ctx, blob(r, cx, cy, P * 0.07, P * 0.05, 0.3, 7), r() < 0.5 ? PAL.cliff : PAL.cliffLight, { alpha: 0.95, edge: 0.45, grainAmt: 0.2, soft: 0.4, light: 0.4, box: [cx - 6, cy - 5, 12, 10] });
    }
  },
  wood(ctx, r, t) {
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(0, 0, P, P);
    for (let i = 0; i < 4; i++) {
      const y = (i / 4) * P;
      const tone = mix(PAL.wood, i % 2 ? PAL.woodLight : PAL.woodDark, 0.15 + r() * 0.2);
      wash(ctx, rect(0, y + 1, P, P / 4 - 2), tone, { alpha: 0.95, edge: 0.25, grainAmt: 0.28, soft: 0, light: 0.2, box: [0, y, P, P / 4] });
      line(ctx, curve(0, y + P / 8, P, y + P / 8 + (r() - 0.5) * 2, (r() - 0.5) * 3), PAL.woodDark, 0.8, 0.35);
      const joint = ((i * 37 + t.x * 13) % 4) / 4 * P + P * 0.12;
      line(ctx, curve(joint, y + 1, joint, y + P / 4 - 1), PAL.woodDark, 1.2, 0.6);
    }
  },
  carpet(ctx, r, t) {
    GROUND_PAINT.wood(ctx, r, t);
    const inset = (dx, dy) => (t.sameChar(dx, dy) ? 0 : P * 0.1);
    const x0 = inset(-1, 0);
    const y0 = inset(0, -1);
    const x1 = P - inset(1, 0);
    const y1 = P - inset(0, 1);
    wash(ctx, rect(x0, y0, x1 - x0, y1 - y0), PAL.carpet, { alpha: 0.97, edge: 0, grainAmt: 0.3, soft: 0 });
    patches(ctx, r, [PAL.carpetDark], 2, 0.3);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (t.sameChar(dx, dy)) continue;
      const k = P * 0.06;
      const box = dx === 0 ? [x0, dy < 0 ? y0 + k : y1 - 2 * k, x1 - x0, k] : [dx < 0 ? x0 + k : x1 - 2 * k, y0, k, y1 - y0];
      glaze(ctx, rect(...box), PAL.gold, 0.85);
    }
  },
  sky(ctx, r) {
    const g = ctx.createLinearGradient(0, 0, 0, P);
    g.addColorStop(0, PAL.skyLight);
    g.addColorStop(1, PAL.sky);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, P, P);
    for (let i = 0; i < 2; i++) glaze(ctx, blob(r, r() * P, r() * P, P * 0.4, P * 0.12, 0.3), '#ffffff', 0.4);
  },
  chasm(ctx, r) {
    const g = ctx.createLinearGradient(0, 0, 0, P);
    g.addColorStop(0, '#3a4450');
    g.addColorStop(1, '#151a20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, P, P);
    glaze(ctx, blob(r, H, H, P * 0.4, P * 0.2, 0.3), '#8aa0b0', 0.15);
  },
};

export function paintGround(ctx, name, r, t) {
  (GROUND_PAINT[name] ?? GROUND_PAINT.grass)(ctx, r, t);
}

// ------------------------------------------------------------- structures --

const ROOFS = {
  R: { kind: 'tile', cap: false }, r: { kind: 'tile', cap: true },
  G: { kind: 'slate', cap: false }, g: { kind: 'slate', cap: true },
  Z: { kind: 'pitch', cap: false }, z: { kind: 'pitch', cap: true },
  Q: { kind: 'clay', cap: false }, q: { kind: 'clay', cap: true },
  Y: { kind: 'thatch', cap: false }, y: { kind: 'thatch', cap: true },
};
const ROOF_COLOURS = {
  tile: [PAL.tile, PAL.tileLight, PAL.tileDark],
  slate: [PAL.slate, PAL.slateLight, PAL.slateDark],
  pitch: [PAL.pitch, PAL.pitchLight, PAL.pitchDark],
  clay: [PAL.clay, PAL.clayLight, PAL.clayDark],
  thatch: [PAL.thatch, PAL.thatchLight, PAL.thatchDark],
};

function isRoof(c) { return c != null && c in ROOFS; }

function paintRoof(ctx, r, t, char) {
  const { kind, cap } = ROOFS[char];
  const [mid, light, dark] = ROOF_COLOURS[kind];
  // Light runs down the slope: brightest at the ridge, shadowed at the eaves.
  const ridgeAbove = !isRoof(t.at(0, -1));
  const eave = !isRoof(t.at(0, 1));
  const g = ctx.createLinearGradient(0, 0, 0, P);
  g.addColorStop(0, ridgeAbove || cap ? light : mix(mid, light, 0.4));
  g.addColorStop(1, eave ? dark : mid);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, P, P);

  const rows = kind === 'thatch' ? 0 : 4;
  for (let row = 0; row < rows; row++) {
    const y = (row / rows) * P;
    const h = P / rows;
    const off = (row + t.y) % 2 ? 0.5 : 0;
    if (kind === 'pitch') {
      for (let i = 0; i < 4; i++) {
        const x = ((i + off) / 4) * P;
        line(ctx, curve(x, y, x, y + h), PAL.pitchDark, 1.2, 0.6);
      }
      line(ctx, curve(0, y + h - 1, P, y + h - 1), PAL.pitchDark, 1.6, 0.5);
      continue;
    }
    const n = kind === 'slate' ? 4 : 3;
    for (let i = -1; i <= n; i++) {
      const x = ((i + off) / n) * P;
      const w = P / n;
      const scallop = new Path2D();
      scallop.moveTo(x, y);
      scallop.lineTo(x + w, y);
      scallop.lineTo(x + w, y + h * 0.7);
      scallop.quadraticCurveTo(x + w / 2, y + h * 1.15, x, y + h * 0.7);
      scallop.closePath();
      const tone = mix(mid, r() < 0.5 ? light : dark, 0.12 + r() * 0.2);
      wash(ctx, scallop, tone, { alpha: 0.6, edge: 0.45, grainAmt: 0.15, soft: 0 });
    }
  }
  if (kind === 'thatch') {
    for (let i = 0; i < 34; i++) {
      const x = r() * P;
      const y = r() * P;
      line(ctx, curve(x, y, x + (r() - 0.5) * 3, y + P * (0.12 + r() * 0.1), 1), r() < 0.5 ? dark : light, 1.2, 0.45);
    }
    for (let row = 1; row < 3; row++) line(ctx, curve(0, (row / 3) * P, P, (row / 3) * P + 2, 3), dark, 1.6, 0.35);
  }
  if (cap || ridgeAbove) {
    // The ridge: a rounded course along the top.
    const ridge = rect(0, 0, P, P * 0.16);
    wash(ctx, ridge, dark, { alpha: 0.9, edge: 0.3, grainAmt: 0.2, soft: 0 });
    line(ctx, curve(0, P * 0.05, P, P * 0.05), light, 1.4, 0.6);
  }
  if (eave) {
    const band = ctx.createLinearGradient(0, P * 0.78, 0, P);
    band.addColorStop(0, rgba(dark, 0));
    band.addColorStop(1, rgba('#1a1612', 0.55));
    ctx.fillStyle = band;
    ctx.fillRect(0, P * 0.78, P, P * 0.22);
    line(ctx, curve(0, P - 1.5, P, P - 1.5), shade(dark, -0.4), 2.4, 0.8);
  }
  for (const dx of [-1, 1]) {
    if (isRoof(t.at(dx, 0))) continue;
    const x = dx < 0 ? 1.5 : P - 1.5;
    line(ctx, curve(x, 0, x, P), shade(dark, -0.35), 2.6, 0.75);
  }
  paper(ctx, 0, 0, P, P, 0.12);
}

/** What a window or door is set into, from the walls beside it. */
function wallKindNear(t) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
    const c = t.at(dx, dy);
    if (c === 'A' || c === 'M' || c === 'V' || c === 'v' || c === 'k') return 'A';
    if (c === 'p' || c === 'e') return 'p';
    if (c === 'I') return 'I';
    if (c === 'H') return 'H';
    if (c === 'C' || c === '@') return c;
  }
  return t.indoor ? 'I' : 'H';
}

function eaveShadow(ctx, t) {
  if (!isRoof(t.at(0, -1))) return;
  const g = ctx.createLinearGradient(0, 0, 0, P * 0.3);
  g.addColorStop(0, 'rgba(18,14,12,0.55)');
  g.addColorStop(1, 'rgba(18,14,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, P, P * 0.3);
}

function plinth(ctx, t, color) {
  const below = t.at(0, 1);
  if (below && (TILE_DEFS[below]?.kind === 'solid')) return;
  wash(ctx, rect(0, P * 0.86, P, P * 0.14), shade(color, -0.35), { alpha: 0.9, edge: 0, grainAmt: 0.3, soft: 0 });
}

const WALL = {
  // Half-timbered: plaster panels in a dark frame, the way a northern town is built.
  H(ctx, r, t) {
    ctx.fillStyle = PAL.plaster;
    ctx.fillRect(0, 0, P, P);
    patches(ctx, r, [PAL.plasterDark, '#e2d8bf'], 3, 0.3);
    const beam = (x0, y0, x1, y1, w = 5) => line(ctx, curve(x0, y0, x1, y1), PAL.timber, w, 0.95);
    beam(0, 3, P, 3, 6);
    beam(0, P - 6, P, P - 6, 7);
    if (!t.same(-1, 0)) beam(3, 0, 3, P, 6);
    if (!t.same(1, 0)) beam(P - 3, 0, P - 3, P, 6);
    if ((t.x + t.y) % 2 === 0) beam(P * 0.15, P * 0.1, P * 0.85, P * 0.88, 4);
    else beam(P * 0.5, P * 0.05, P * 0.5, P * 0.9, 4);
    eaveShadow(ctx, t);
    paper(ctx, 0, 0, P, P, 0.15);
  },
  // Dressed stone: the walls of keeps and halls.
  A(ctx, r, t) {
    ctx.fillStyle = PAL.mortar;
    ctx.fillRect(0, 0, P, P);
    for (let row = 0; row < 4; row++) {
      const off = (row + t.y) % 2 ? 0.5 : 0;
      for (let col = -1; col < 3; col++) {
        const x = ((col + off) / 2) * P;
        const y = (row / 4) * P;
        const tone = mix(PAL.stone, r() < 0.5 ? PAL.stoneLight : PAL.stoneDark, r() * 0.4);
        wash(ctx, slab(r, x + 1.5, y + 1.5, P / 2 - 3, P / 4 - 3, 0.6), tone, { alpha: 0.96, edge: 0.35, grainAmt: 0.3, soft: 0, light: 0.4, box: [x, y, P / 2, P / 4] });
      }
    }
    eaveShadow(ctx, t);
    plinth(ctx, t, PAL.stone);
  },
  p(ctx, r, t) {
    ctx.fillStyle = mix(PAL.plaster, '#ffffff', 0.15);
    ctx.fillRect(0, 0, P, P);
    patches(ctx, r, [PAL.plasterDark, '#f2ead6'], 4, 0.28);
    speckle(ctx, r, 0, 0, P, P, 6, [PAL.plasterDark], [0.8, 1.6], 0.4);
    eaveShadow(ctx, t);
    plinth(ctx, t, PAL.plaster);
    paper(ctx, 0, 0, P, P, 0.12);
  },
  // Inside: wood panelling to the waist, limewash above.
  I(ctx, r, t) {
    ctx.fillStyle = mix(PAL.plaster, PAL.stone, 0.35);
    ctx.fillRect(0, 0, P, P);
    patches(ctx, r, [PAL.plasterDark], 2, 0.25);
    const below = t.at(0, 1);
    if (!below || TILE_DEFS[below]?.kind !== 'solid') {
      wash(ctx, rect(0, P * 0.45, P, P * 0.55), PAL.woodDark, { alpha: 0.96, edge: 0.2, grainAmt: 0.3, soft: 0, light: 0.2, box: [0, P * 0.45, P, P * 0.55] });
      for (let i = 0; i < 3; i++) line(ctx, curve(((i + 0.5) / 3) * P, P * 0.48, ((i + 0.5) / 3) * P, P * 0.96), shade(PAL.woodDark, -0.3), 1.2, 0.6);
      line(ctx, curve(0, P * 0.45, P, P * 0.45), PAL.woodLight, 2, 0.6);
    } else {
      glaze(ctx, rect(0, 0, P, P), '#000000', 0.12);
    }
    paper(ctx, 0, 0, P, P, 0.14);
  },
  // The top of a curtain wall, with merlons on whichever side faces out.
  M(ctx, r, t) {
    ctx.fillStyle = PAL.stoneDark;
    ctx.fillRect(0, 0, P, P);
    wash(ctx, slab(r, 2, 2, P - 4, P - 4, 0.8), PAL.stone, { alpha: 0.95, edge: 0.3, grainAmt: 0.35, soft: 0, light: 0.35, box: [0, 0, P, P] });
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const c = t.at(dx, dy);
      const castle = c && (TILE_GROUP[c] === 'castle');
      if (castle) continue;
      for (let i = 0; i < 2; i++) {
        const k = P * 0.22;
        const box = dx === 0
          ? [i * (P / 2) + P * 0.08, dy < 0 ? 2 : P - k - 2, P * 0.32, k]
          : [dx < 0 ? 2 : P - k - 2, i * (P / 2) + P * 0.08, k, P * 0.32];
        wash(ctx, slab(r, ...box, 0.5), PAL.stoneLight, { alpha: 0.95, edge: 0.45, grainAmt: 0.3, soft: 0, light: 0.4, box });
      }
    }
    if (!t.at(0, 1) || TILE_GROUP[t.at(0, 1)] !== 'castle') {
      // The face of the wall, seen from the south.
      wash(ctx, rect(0, P * 0.7, P, P * 0.3), shade(PAL.stone, -0.25), { alpha: 0.95, edge: 0.2, grainAmt: 0.35, soft: 0 });
      for (let i = 0; i < 3; i++) line(ctx, curve(((i + 0.5) / 3) * P, P * 0.72, ((i + 0.5) / 3) * P, P), PAL.mortar, 1, 0.6);
    }
  },
  C(ctx, r, t) {
    ctx.fillStyle = PAL.cliff;
    ctx.fillRect(0, 0, P, P);
    for (let i = 0; i < 4; i++) {
      const y = (i / 4) * P + r() * 4;
      const tone = mix(PAL.cliff, i % 2 ? PAL.cliffDark : PAL.cliffLight, 0.3 + r() * 0.2);
      wash(ctx, blob(r, P * (0.2 + r() * 0.6), y + P * 0.12, P * 0.42, P * 0.12, 0.25), tone, { alpha: 0.7, edge: 0.4, grainAmt: 0.3, soft: 0.5 });
    }
    for (let i = 0; i < 3; i++) {
      const x = r() * P;
      line(ctx, curve(x, r() * P * 0.3, x + (r() - 0.5) * 10, P * (0.6 + r() * 0.4), (r() - 0.5) * 6), PAL.cliffDark, 1.4, 0.6);
    }
    if (!t.sameGroup(0, -1)) {
      wash(ctx, rect(0, 0, P, P * 0.14), PAL.cliffLight, { alpha: 0.8, edge: 0, grainAmt: 0.2, soft: 0 });
      glaze(ctx, rect(0, 0, P, P * 0.06), t.tone.grass, 0.7);
    }
    if (!t.sameGroup(0, 1)) glaze(ctx, rect(0, P * 0.8, P, P * 0.2), PAL.cliffDark, 0.55);
    paper(ctx, 0, 0, P, P, 0.18);
  },
  '@'(ctx, r, t) {
    ctx.fillStyle = PAL.caveWall;
    ctx.fillRect(0, 0, P, P);
    patches(ctx, r, [PAL.caveWallLight, '#252019'], 4, 0.35);
    for (let i = 0; i < 3; i++) {
      const x = r() * P;
      line(ctx, curve(x, 0, x + (r() - 0.5) * 12, P, (r() - 0.5) * 8), '#1e1a16', 1.4, 0.6);
    }
    if (!t.sameGroup(0, 1)) {
      glaze(ctx, rect(0, P * 0.75, P, P * 0.25), '#140f0c', 0.5);
      line(ctx, curve(0, P * 0.74, P, P * 0.74), PAL.caveWallLight, 1.6, 0.6);
    }
    paper(ctx, 0, 0, P, P, 0.2);
  },
  U(ctx, r, t) {
    paintGround(ctx, groundOf(t.map, t.x, t.y), r, t);
    for (let i = 0; i < 6; i++) {
      const cx = P * (0.2 + r() * 0.6);
      const cy = P * (0.35 + r() * 0.5);
      wash(ctx, blob(r, cx, cy, P * (0.12 + r() * 0.08), P * (0.09 + r() * 0.05), 0.3, 7), r() < 0.5 ? PAL.cliff : PAL.cliffLight, { alpha: 0.96, edge: 0.45, grainAmt: 0.25, soft: 0.4, light: 0.5, box: [cx - 12, cy - 10, 24, 20] });
    }
  },
};

const HOUSE_OF_REGION = {
  'The North': 'stark', 'The Wall': 'stark', 'The Neck': 'stark', 'The Riverlands': 'tully',
  'The Vale': 'arryn', 'The Westerlands': 'lannister', 'The Crownlands': 'lannister',
  'The Reach': 'tyrell', 'The Stormlands': 'baratheon', Dorne: 'martell',
  Dragonstone: 'targaryen', 'The Iron Islands': 'greyjoy',
};

const STRUCTURE = {
  ...WALL,
  w(ctx, r, t) {
    (WALL[wallKindNear(t)] ?? WALL.H)(ctx, r, t);
    const x = P * 0.26;
    const y = P * 0.2;
    const w = P * 0.48;
    const h = P * 0.52;
    const frame = new Path2D();
    frame.moveTo(x, y + h);
    frame.lineTo(x, y + w / 2);
    frame.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    frame.lineTo(x + w, y + h);
    frame.closePath();
    wash(ctx, frame, PAL.timber, { alpha: 1, edge: 0.3, grainAmt: 0.2, soft: 0 });
    const glass = new Path2D();
    const k = 3;
    glass.moveTo(x + k, y + h - k);
    glass.lineTo(x + k, y + w / 2);
    glass.arc(x + w / 2, y + w / 2, w / 2 - k, Math.PI, 0);
    glass.lineTo(x + w - k, y + h - k);
    glass.closePath();
    const lit = ctx.createLinearGradient(0, y, 0, y + h);
    lit.addColorStop(0, '#6a5a3a');
    lit.addColorStop(1, '#2a221a');
    ctx.fillStyle = lit;
    ctx.fill(glass);
    line(ctx, curve(x + w / 2, y + 2, x + w / 2, y + h - 2), PAL.timber, 2, 0.9);
    line(ctx, curve(x + 2, y + h * 0.55, x + w - 2, y + h * 0.55), PAL.timber, 2, 0.9);
    wash(ctx, rect(x - 3, y + h - 2, w + 6, 5), shade(PAL.stone, -0.1), { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
  },
  D(ctx, r, t) {
    const kind = wallKindNear(t);
    (WALL[kind] ?? WALL.H)(ctx, r, t);
    const x = P * 0.18;
    const w = P * 0.64;
    const top = P * 0.12;
    const arch = new Path2D();
    arch.moveTo(x, P);
    arch.lineTo(x, top + w / 2);
    arch.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0);
    arch.lineTo(x + w, P);
    arch.closePath();
    if (kind === 'A' || kind === 'C' || kind === '@') {
      const stoneArch = new Path2D();
      stoneArch.moveTo(x - 5, P);
      stoneArch.lineTo(x - 5, top + w / 2);
      stoneArch.arc(x + w / 2, top + w / 2, w / 2 + 5, Math.PI, 0);
      stoneArch.lineTo(x + w + 5, P);
      stoneArch.closePath();
      wash(ctx, stoneArch, PAL.stoneLight, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0 });
    }
    wash(ctx, arch, PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.35, box: [x, top, w, P - top] });
    ctx.save();
    ctx.clip(arch);
    for (let i = 1; i < 4; i++) line(ctx, curve(x + (w * i) / 4, top, x + (w * i) / 4, P), PAL.woodDark, 1.4, 0.7);
    for (const yy of [0.42, 0.78]) line(ctx, curve(x, P * yy, x + w, P * yy), PAL.iron, 3, 0.9);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x + w * 0.72, P * 0.62, 2.6, 0, Math.PI * 2);
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Worn threshold.
    glaze(ctx, rect(x - 2, P - 4, w + 4, 4), PAL.stoneDark, 0.8);
  },
  E(ctx, r, t) {
    (WALL.C)(ctx, r, t);
    const mouth = blob(r, H, P * 0.62, P * 0.38, P * 0.46, 0.12, 12);
    const g = ctx.createRadialGradient(H, P * 0.75, 2, H, P * 0.6, P * 0.48);
    g.addColorStop(0, '#000000');
    g.addColorStop(0.7, '#14110e');
    g.addColorStop(1, '#2c2620');
    ctx.fillStyle = g;
    ctx.fill(mouth);
    line(ctx, mouth, PAL.cliffDark, 2.5, 0.8);
  },
  k(ctx, r, t) {
    (WALL[wallKindNear(t)] ?? WALL.A)(ctx, r, t);
    hangingSign(ctx, r, 'anvil');
  },
  e(ctx, r, t) {
    WALL.p(ctx, r, t);
    hangingSign(ctx, r, 'chain');
  },
  V(ctx, r, t) {
    WALL.A(ctx, r, t);
    const house = HOUSE_OF_REGION[t.region] ?? 'baratheon';
    banner(ctx, r, HOUSE_COLOURS[house] ?? ['#7a1f24', '#c39a48']);
  },
  v(ctx, r, t) {
    WALL.A(ctx, r, t);
    banner(ctx, r, HOUSE_COLOURS.stark);
  },
  K(ctx, r, t) {
    paintGround(ctx, groundOf(t.map, t.x, t.y), r, t);
    wash(ctx, rect(0, P * 0.38, P, P * 0.62), PAL.woodDark, { alpha: 1, edge: 0.3, grainAmt: 0.3, soft: 0 });
    wash(ctx, rect(0, P * 0.2, P, P * 0.24), PAL.woodLight, { alpha: 1, edge: 0.4, grainAmt: 0.25, soft: 0, light: 0.4, box: [0, P * 0.2, P, P * 0.24] });
    for (let i = 0; i < 2; i++) line(ctx, curve(((i + 0.5) / 2) * P, P * 0.48, ((i + 0.5) / 2) * P, P * 0.94), shade(PAL.woodDark, -0.3), 1.4, 0.7);
  },
  B(ctx, r, t) {
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(0, 0, P, P);
    const spines = ['#7a2a24', '#2f4a6a', '#5a6a2a', '#8a6a2a', '#4a2a4a', '#c8b890'];
    for (let s = 0; s < 3; s++) {
      const y = P * (0.08 + s * 0.3);
      let x = 4;
      while (x < P - 6) {
        const w = 4 + r() * 4;
        const h = P * (0.18 + r() * 0.06);
        wash(ctx, rect(x, y + P * 0.24 - h, w - 0.8, h), spines[Math.floor(r() * spines.length)], { alpha: 0.95, edge: 0.4, grainAmt: 0.2, soft: 0 });
        x += w;
      }
      wash(ctx, rect(0, y + P * 0.24, P, 3), PAL.woodLight, { alpha: 1, edge: 0.3, grainAmt: 0, soft: 0 });
    }
  },
  h(ctx, r, t) {
    WALL.A(ctx, r, t);
    const mouth = new Path2D();
    mouth.moveTo(P * 0.15, P);
    mouth.lineTo(P * 0.15, P * 0.45);
    mouth.quadraticCurveTo(H, P * 0.2, P * 0.85, P * 0.45);
    mouth.lineTo(P * 0.85, P);
    mouth.closePath();
    ctx.fillStyle = '#1a120c';
    ctx.fill(mouth);
    fire(ctx, r, H, P * 0.9, P * 0.3);
    t.lights?.push({ x: t.x + 0.5, y: t.y + 0.85, r: 2.6, color: PAL.fire });
  },
  x(ctx, r, t) {
    ctx.fillStyle = '#6a3a2a';
    ctx.fillRect(0, 0, P, P);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 4; col++) {
        const x = ((col + (row % 2) * 0.5) / 4) * P;
        wash(ctx, rect(x + 1, (row / 6) * P + 1, P / 4 - 2, P / 6 - 2), mix('#7a4030', '#4a2418', r() * 0.6), { alpha: 0.95, edge: 0.3, grainAmt: 0.2, soft: 0 });
      }
    }
    const mouth = rect(P * 0.18, P * 0.45, P * 0.64, P * 0.4, 6);
    ctx.fillStyle = '#1a0c08';
    ctx.fill(mouth);
    glow(ctx, H, P * 0.7, P * 0.32, '#ff7a2a', 0.85);
    speckle(ctx, r, P * 0.22, P * 0.62, P * 0.56, P * 0.18, 18, ['#ffb050', '#ff7020', '#fff0a0'], [1, 2.4], 0.9);
    t.lights?.push({ x: t.x + 0.5, y: t.y + 0.7, r: 2.4, color: '#ff8a3a' });
  },
  '^'(ctx, r, t) { GROUND_PAINT.sky(ctx, r, t); },
};

function hangingSign(ctx, r, icon) {
  line(ctx, curve(P * 0.12, P * 0.18, P * 0.88, P * 0.18), PAL.iron, 2.4, 1);
  for (const x of [0.28, 0.72]) line(ctx, curve(P * x, P * 0.18, P * x, P * 0.3), PAL.iron, 1.2, 1);
  const board = rect(P * 0.2, P * 0.3, P * 0.6, P * 0.36, 3);
  wash(ctx, board, PAL.woodLight, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.4, box: [P * 0.2, P * 0.3, P * 0.6, P * 0.36] });
  if (icon === 'anvil') {
    const a = poly([[P * 0.32, P * 0.42], [P * 0.68, P * 0.42], [P * 0.6, P * 0.5], [P * 0.56, P * 0.58], [P * 0.44, P * 0.58], [P * 0.4, P * 0.5]]);
    wash(ctx, a, PAL.iron, { alpha: 1, edge: 0.2, grainAmt: 0, soft: 0 });
  } else {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(P * (0.34 + i * 0.1), P * 0.48, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
}

function banner(ctx, r, [field, charge]) {
  const cloth = new Path2D();
  cloth.moveTo(P * 0.22, P * 0.06);
  cloth.lineTo(P * 0.78, P * 0.06);
  cloth.lineTo(P * 0.78, P * 0.86);
  cloth.lineTo(H, P * 0.72);
  cloth.lineTo(P * 0.22, P * 0.86);
  cloth.closePath();
  wash(ctx, cloth, field, { alpha: 1, edge: 0.4, grainAmt: 0.25, soft: 0, light: 0.35, box: [P * 0.22, 0, P * 0.56, P] });
  wash(ctx, blob(r, H, P * 0.38, P * 0.13, P * 0.13, 0.15), charge, { alpha: 0.95, edge: 0.3, grainAmt: 0.1, soft: 0 });
  line(ctx, curve(P * 0.18, P * 0.06, P * 0.82, P * 0.06), PAL.iron, 3, 1);
  for (const x of [0.36, 0.64]) line(ctx, curve(P * x, P * 0.1, P * x + 1, P * 0.8), shade(field, -0.3), 1.2, 0.45);
}

function fire(ctx, r, cx, cy, size) {
  glow(ctx, cx, cy - size * 0.4, size * 1.4, PAL.fire, 0.55);
  for (const [k, color] of [[1, PAL.ember], [0.7, PAL.fire], [0.38, PAL.fireHot]]) {
    const f = new Path2D();
    f.moveTo(cx - size * 0.45 * k, cy);
    f.quadraticCurveTo(cx - size * 0.5 * k, cy - size * 0.6 * k, cx, cy - size * 1.2 * k);
    f.quadraticCurveTo(cx + size * 0.5 * k, cy - size * 0.6 * k, cx + size * 0.45 * k, cy);
    f.closePath();
    wash(ctx, f, color, { alpha: 0.95, edge: 0, grainAmt: 0, soft: 2 });
  }
}

export function isStructure(char) {
  return char in STRUCTURE || char in ROOFS;
}

export function paintStructure(ctx, char, r, t) {
  if (char in ROOFS) return paintRoof(ctx, r, t, char);
  STRUCTURE[char](ctx, r, t);
}

// -------------------------------------------------------- flat furnishings --
/* Things that lie on the ground and are walked on or over: painted into the
   chunk over the ground, after every ground has been laid. */
const FLAT = {
  '*'(ctx, r, t) {
    const colours = t.tone.cold > 0.5 ? ['#e8e8f0', '#b8c0d8'] : ['#d8c050', '#c84a4a', '#e8e2d0', '#8a6ab0', '#e89a40'];
    for (let i = 0; i < 9; i++) {
      const x = P * (0.1 + r() * 0.8);
      const y = P * (0.15 + r() * 0.75);
      line(ctx, curve(x, y, x + (r() - 0.5) * 2, y + 5), shade(t.tone.grass, -0.3), 1, 0.7);
      const c = colours[Math.floor(r() * colours.length)];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        wash(ctx, ellipse(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 2, 1.6), c, { alpha: 0.9, edge: 0.3, grainAmt: 0, soft: 0 });
      }
      ctx.fillStyle = '#e8c050';
      ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
  },
  '?'(ctx, r) {
    const p = blob(r, H, H * 1.1, P * 0.36, P * 0.2, 0.2);
    wash(ctx, p, '#3e5862', { alpha: 0.8, edge: 0.4, grainAmt: 0.1, soft: 1 });
    line(ctx, curve(P * 0.3, H, P * 0.55, H - 2, -2), '#a8c0c8', 1.2, 0.6);
  },
  L(ctx, r, t) {
    // The lip of a drop: a grassy edge and a shadowed bank below it.
    wash(ctx, rect(0, P * 0.5, P, P * 0.5), shade(t.tone.grass, -0.35), { alpha: 0.95, edge: 0, grainAmt: 0.3, soft: 0 });
    const lip = new Path2D();
    lip.moveTo(0, P * 0.45);
    for (let i = 0; i <= 8; i++) lip.lineTo((i / 8) * P, P * (0.5 + (r() - 0.5) * 0.08));
    lip.lineTo(P, P * 0.62);
    lip.lineTo(0, P * 0.62);
    lip.closePath();
    wash(ctx, lip, shade(t.tone.grass, -0.15), { alpha: 0.95, edge: 0.5, grainAmt: 0.2, soft: 0 });
    speckle(ctx, r, 0, P * 0.66, P, P * 0.3, 8, [PAL.earthDark, PAL.earth], [1, 2], 0.6);
  },
  '/'(ctx, r, t) {
    ctx.fillStyle = PAL.stoneDark;
    ctx.fillRect(0, 0, P, P);
    for (let i = 0; i < 4; i++) {
      const y = (i / 4) * P;
      wash(ctx, rect(1, y + 1, P - 2, P / 4 - 3), mix(PAL.stone, PAL.stoneLight, 0.3 + i * 0.12), { alpha: 1, edge: 0.4, grainAmt: 0.3, soft: 0, light: 0.3, box: [0, y, P, P / 4] });
      glaze(ctx, rect(1, y + P / 4 - 4, P - 2, 3), '#20201c', 0.4);
    }
  },
  '+'(ctx, r, t) { bridge(ctx, r, t, PAL.woodDark, true); },
  t(ctx, r, t) { bridge(ctx, r, t, PAL.wood, false); },
  m(ctx, r, t) {
    for (let i = 0; i < 6; i++) {
      const y = ((i + 0.5) / 6) * P;
      wash(ctx, slab(r, P * 0.18, y - 3.5, P * 0.64, 7, 0.6), mix(PAL.wood, PAL.woodLight, r() * 0.5), { alpha: 1, edge: 0.5, grainAmt: 0.2, soft: 0 });
    }
    for (const x of [0.16, 0.84]) line(ctx, curve(P * x, 0, P * x, P, 3), '#b8a070', 2, 0.9);
  },
  '<'(ctx, r, t) {
    for (let i = 0; i < 4; i++) {
      const y = (i / 4) * P;
      wash(ctx, rect(P * 0.1, y + 1, P * 0.8, P / 4 - 2), mix(PAL.wood, PAL.woodLight, 0.4 - i * 0.12), { alpha: 1, edge: 0.4, grainAmt: 0.25, soft: 0, light: 0.3, box: [0, y, P, P / 4] });
      glaze(ctx, rect(P * 0.1, y + P / 4 - 4, P * 0.8, 3), '#140e08', 0.5);
    }
  },
  b(ctx, r, t) {
    const frame = rect(P * 0.08, P * 0.05, P * 0.84, P * 0.9, 5);
    wash(ctx, frame, PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
    wash(ctx, rect(P * 0.14, P * 0.12, P * 0.72, P * 0.74, 4), '#d8d0bc', { alpha: 1, edge: 0.3, grainAmt: 0.25, soft: 0, light: 0.3, box: [0, 0, P, P] });
    wash(ctx, rect(P * 0.2, P * 0.14, P * 0.6, P * 0.18, 6), '#f0ece0', { alpha: 1, edge: 0.3, grainAmt: 0.2, soft: 0 });
    wash(ctx, rect(P * 0.14, P * 0.42, P * 0.72, P * 0.44, 4), '#6a4a3a', { alpha: 0.95, edge: 0.3, grainAmt: 0.3, soft: 0, light: 0.3, box: [0, P * 0.4, P, P * 0.5] });
    for (let i = 0; i < 3; i++) line(ctx, curve(P * 0.16, P * (0.5 + i * 0.12), P * 0.84, P * (0.52 + i * 0.12), 2), '#4a3028', 1, 0.5);
  },
};

function bridge(ctx, r, t, colour, draw) {
  const vertical = t.waterAt(-1, 0) && t.waterAt(1, 0);
  for (let i = 0; i < 5; i++) {
    const k = ((i + 0.5) / 5) * P;
    const plank = vertical ? slab(r, 0, k - 5.5, P, 11, 0.5) : slab(r, k - 5.5, 0, 11, P, 0.5);
    wash(ctx, plank, mix(colour, PAL.woodLight, r() * 0.35), { alpha: 1, edge: 0.5, grainAmt: 0.25, soft: 0, light: 0.2, box: [0, 0, P, P] });
  }
  const rail = (a) => (vertical ? curve(a, 0, a, P) : curve(0, a, P, a));
  for (const a of [3, P - 3]) line(ctx, rail(a), draw ? PAL.iron : PAL.woodDark, draw ? 3 : 4, 0.95);
}

export function isFlat(char) {
  return char in FLAT;
}

export function paintFlat(ctx, char, r, t) {
  FLAT[char](ctx, r, t);
}

// --------------------------------------------------------------- standing --
/* Each returns a sprite: a canvas, and where on it the foot of the tile is.
   Sprites are painted at PX per tile and may stand up to two tiles tall. */

function sprite(w, h, footX, footY, paintIt) {
  const c = canvas(w * P, h * P);
  const ctx = c.getContext('2d');
  paintIt(ctx, footX * P, footY * P);
  return { canvas: c, footX: footX * P, footY: footY * P };
}

const STAND = {
  '#'(r, t) {
    const cold = t.tone.cold;
    return sprite(1.7, 2.1, 0.85, 1.92, (ctx, fx, fy) => {
      shadow(ctx, fx + P * 0.12, fy - P * 0.06, P * 0.62, P * 0.2, 0.32);
      const trunk = poly([[fx - 5, fy - 2], [fx - 3.5, fy - P * 0.6], [fx + 3.5, fy - P * 0.6], [fx + 6, fy - 2]]);
      wash(ctx, trunk, PAL.bark, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.3, box: [fx - 8, fy - P, 16, P] });
      const leafBase = mix(PAL.leaf, t.tone.grass, 0.25);
      const clusters = [
        [0, -1.05, 0.62, 0.5], [-0.36, -0.86, 0.42, 0.36], [0.36, -0.88, 0.42, 0.36],
        [-0.18, -1.32, 0.42, 0.36], [0.2, -1.3, 0.4, 0.34],
      ];
      for (const [i, [dx, dy, rx, ry]] of clusters.entries()) {
        const cx = fx + dx * P;
        const cy = fy + dy * P;
        const tone = i === 0 ? shade(leafBase, -0.18) : leafBase;
        wash(ctx, blob(r, cx, cy, rx * P, ry * P, 0.16, 12), tone, { alpha: 0.98, edge: 0.4, grainAmt: 0.25, soft: 1, light: 0.55, box: [cx - rx * P, cy - ry * P, rx * P * 2, ry * P * 2] });
      }
      for (let i = 0; i < 5; i++) {
        const cx = fx + (r() - 0.6) * P * 0.7;
        const cy = fy - P * (1.1 + r() * 0.35);
        glaze(ctx, blob(r, cx, cy, P * 0.14, P * 0.09, 0.3), PAL.leafLight, 0.45);
      }
      if (cold > 0.3) {
        for (let i = 0; i < 4; i++) {
          const cx = fx + (r() - 0.5) * P * 0.8;
          const cy = fy - P * (1.25 + r() * 0.25);
          wash(ctx, blob(r, cx, cy, P * 0.2, P * 0.07, 0.3), '#eef2f6', { alpha: 0.85 * cold, edge: 0.2, grainAmt: 0.1, soft: 0.6 });
        }
      }
    });
  },
  P(r, t) {
    const cold = t.tone.cold;
    return sprite(1.4, 2.3, 0.7, 2.1, (ctx, fx, fy) => {
      shadow(ctx, fx + P * 0.1, fy - P * 0.05, P * 0.5, P * 0.17, 0.32);
      wash(ctx, rect(fx - 3.5, fy - P * 0.4, 7, P * 0.4), PAL.barkDark, { alpha: 1, edge: 0.3, grainAmt: 0.2, soft: 0 });
      const tiers = 4;
      for (let i = 0; i < tiers; i++) {
        const k = i / (tiers - 1);
        const w = P * (0.58 - k * 0.36);
        const top = fy - P * (0.62 + k * 0.42 + 0.42);
        const bottom = fy - P * (0.28 + k * 0.42);
        const tier = new Path2D();
        tier.moveTo(fx, top);
        tier.quadraticCurveTo(fx - w * 0.4, top + (bottom - top) * 0.5, fx - w, bottom);
        tier.quadraticCurveTo(fx, bottom + 6, fx + w, bottom);
        tier.quadraticCurveTo(fx + w * 0.4, top + (bottom - top) * 0.5, fx, top);
        tier.closePath();
        wash(ctx, tier, mix(PAL.pine, PAL.pineLight, k * 0.3), { alpha: 1, edge: 0.45, grainAmt: 0.25, soft: 0.6, light: 0.5, box: [fx - w, top, w * 2, bottom - top] });
        if (cold > 0.3) {
          const snow = new Path2D();
          snow.moveTo(fx - w * 0.9, bottom - 1);
          snow.quadraticCurveTo(fx - w * 0.3, bottom - (bottom - top) * 0.35, fx, top + 2);
          snow.quadraticCurveTo(fx - w * 0.05, bottom - (bottom - top) * 0.2, fx - w * 0.9, bottom - 1);
          wash(ctx, snow, '#eef2f6', { alpha: 0.9 * Math.min(1, cold + 0.2), edge: 0.2, grainAmt: 0.1, soft: 0.4 });
        }
      }
    });
  },
  W(r) {
    return sprite(1.9, 2.2, 0.95, 2.02, (ctx, fx, fy) => {
      shadow(ctx, fx + P * 0.12, fy - P * 0.06, P * 0.7, P * 0.22, 0.32);
      const trunk = new Path2D();
      trunk.moveTo(fx - P * 0.18, fy);
      trunk.quadraticCurveTo(fx - P * 0.1, fy - P * 0.4, fx - P * 0.14, fy - P * 0.95);
      trunk.lineTo(fx + P * 0.14, fy - P * 0.95);
      trunk.quadraticCurveTo(fx + P * 0.1, fy - P * 0.4, fx + P * 0.2, fy);
      trunk.closePath();
      wash(ctx, trunk, PAL.weirBark, { alpha: 1, edge: 0.4, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.2, fy - P, P * 0.4, P] });
      // The face, weeping red.
      const fy0 = fy - P * 0.55;
      for (const dx of [-0.06, 0.06]) {
        ctx.fillStyle = '#3a1a14';
        ctx.beginPath();
        ctx.ellipse(fx + dx * P, fy0, 2.6, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        line(ctx, curve(fx + dx * P, fy0 + 2, fx + dx * P + 0.5, fy0 + P * 0.16, 1), '#a3242c', 1.6, 0.9);
      }
      line(ctx, curve(fx - P * 0.06, fy0 + P * 0.14, fx + P * 0.06, fy0 + P * 0.14, -2), '#3a1a14', 1.6, 0.9);
      const crown = [[0, -1.3, 0.7, 0.42], [-0.44, -1.06, 0.4, 0.32], [0.44, -1.08, 0.4, 0.32], [0, -1.62, 0.46, 0.3]];
      for (const [i, [dx, dy, rx, ry]] of crown.entries()) {
        const cx = fx + dx * P;
        const cy = fy + dy * P;
        wash(ctx, blob(r, cx, cy, rx * P, ry * P, 0.18, 12), i === 0 ? shade(PAL.weirLeaf, -0.15) : PAL.weirLeaf, { alpha: 0.98, edge: 0.4, grainAmt: 0.2, soft: 1, light: 0.5, box: [cx - rx * P, cy - ry * P, rx * P * 2, ry * P * 2] });
      }
      for (let i = 0; i < 6; i++) glaze(ctx, blob(r, fx + (r() - 0.5) * P, fy - P * (1.2 + r() * 0.4), P * 0.12, P * 0.08, 0.3), PAL.weirLeafLight, 0.5);
    });
  },
  n(r) {
    return sprite(1, 2, 0.5, 1.6, (ctx, fx, fy) => {
      const stack = slab(r, fx - P * 0.18, fy - P * 1.25, P * 0.36, P * 0.95, 0.6);
      wash(ctx, stack, PAL.stone, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.45, box: [fx - P * 0.2, fy - P * 1.3, P * 0.4, P] });
      for (let i = 0; i < 4; i++) line(ctx, curve(fx - P * 0.18, fy - P * (0.4 + i * 0.22), fx + P * 0.18, fy - P * (0.4 + i * 0.22)), PAL.mortar, 1, 0.6);
      wash(ctx, rect(fx - P * 0.23, fy - P * 1.32, P * 0.46, P * 0.1), PAL.stoneDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
    });
  },
  '!'(r) {
    return sprite(1, 1.6, 0.5, 1.3, (ctx, fx, fy) => {
      shadow(ctx, fx + 4, fy - 4, P * 0.3, P * 0.1, 0.3);
      wash(ctx, rect(fx - 2.5, fy - P * 0.75, 5, P * 0.72), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
      const board = slab(r, fx - P * 0.36, fy - P * 0.95, P * 0.72, P * 0.36, 0.6);
      wash(ctx, board, PAL.woodLight, { alpha: 1, edge: 0.55, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.4, fy - P, P * 0.8, P * 0.4] });
      for (let i = 0; i < 3; i++) line(ctx, curve(fx - P * 0.26, fy - P * (0.86 - i * 0.08), fx + P * (0.18 - r() * 0.1), fy - P * (0.86 - i * 0.08)), PAL.woodDark, 1.2, 0.6);
    });
  },
  u(r) {
    return sprite(1, 2, 0.5, 1.8, (ctx, fx, fy) => {
      shadow(ctx, fx + 4, fy - 4, P * 0.26, P * 0.09, 0.3);
      wash(ctx, rect(fx - 2.5, fy - P * 1.2, 5, P * 1.18), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
      wash(ctx, rect(fx - P * 0.28, fy - P * 1.22, P * 0.56, 4), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
      raven(ctx, fx + P * 0.18, fy - P * 1.25);
    });
  },
  j(r) {
    return sprite(1, 1.3, 0.5, 1.15, (ctx, fx, fy) => {
      shadow(ctx, fx + 4, fy - 4, P * 0.4, P * 0.12, 0.35);
      const box = slab(r, fx - P * 0.34, fy - P * 0.5, P * 0.68, P * 0.44, 0.5);
      wash(ctx, box, PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.4, fy - P * 0.6, P * 0.8, P * 0.6] });
      const lid = new Path2D();
      lid.moveTo(fx - P * 0.36, fy - P * 0.5);
      lid.quadraticCurveTo(fx, fy - P * 0.72, fx + P * 0.36, fy - P * 0.5);
      lid.closePath();
      wash(ctx, lid, PAL.woodLight, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0 });
      for (const dx of [-0.2, 0.2]) line(ctx, curve(fx + dx * P, fy - P * 0.64, fx + dx * P, fy - P * 0.06), PAL.iron, 3, 0.95);
      wash(ctx, rect(fx - 3, fy - P * 0.46, 6, 7, 1), PAL.gold, { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
    });
  },
  f(r, t) {
    return sprite(1.2, 1.4, 0.6, 1.2, (ctx, fx, fy) => {
      const post = (x) => {
        shadow(ctx, x + 3, fy - 3, 6, 2.5, 0.3);
        wash(ctx, slab(r, x - 3, fy - P * 0.56, 6, P * 0.54, 0.4), PAL.woodDark, { alpha: 1, edge: 0.45, grainAmt: 0.2, soft: 0, light: 0.3, box: [x - 4, fy - P * 0.6, 8, P * 0.6] });
      };
      const rails = (x0, x1) => {
        for (const k of [0.42, 0.22]) line(ctx, curve(x0, fy - P * k, x1, fy - P * k + (r() - 0.5) * 2), PAL.wood, 3.4, 0.95);
      };
      const east = t.sameChar(1, 0);
      const west = t.sameChar(-1, 0);
      const north = t.sameChar(0, -1);
      if (west) rails(fx - H, fx);
      if (east) rails(fx, fx + H);
      if (north) line(ctx, curve(fx, fy - P * 0.4, fx, fy - P * 1.1), PAL.wood, 3.4, 0.9);
      post(fx);
    });
  },
  O(r) { return prop(r, (ctx, fx, fy) => {
    const body = new Path2D();
    body.moveTo(fx - P * 0.26, fy - 3);
    body.quadraticCurveTo(fx - P * 0.34, fy - P * 0.35, fx - P * 0.26, fy - P * 0.68);
    body.lineTo(fx + P * 0.26, fy - P * 0.68);
    body.quadraticCurveTo(fx + P * 0.34, fy - P * 0.35, fx + P * 0.26, fy - 3);
    body.closePath();
    wash(ctx, body, PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.5, box: [fx - P * 0.34, fy - P * 0.7, P * 0.68, P * 0.7] });
    for (const k of [0.16, 0.52]) line(ctx, curve(fx - P * 0.3, fy - P * k, fx + P * 0.3, fy - P * k, 2), PAL.iron, 2.4, 0.9);
    wash(ctx, ellipse(fx, fy - P * 0.68, P * 0.26, P * 0.08), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
  }); },
  '['(r) { return prop(r, (ctx, fx, fy) => {
    const front = slab(r, fx - P * 0.32, fy - P * 0.5, P * 0.64, P * 0.48, 0.4);
    wash(ctx, front, PAL.woodLight, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.3, box: [fx - P * 0.34, fy - P * 0.5, P * 0.68, P * 0.5] });
    const top = poly([[fx - P * 0.32, fy - P * 0.5], [fx - P * 0.22, fy - P * 0.68], [fx + P * 0.42, fy - P * 0.68], [fx + P * 0.32, fy - P * 0.5]]);
    wash(ctx, top, mix(PAL.woodLight, '#ffffff', 0.12), { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0 });
    line(ctx, curve(fx - P * 0.3, fy - P * 0.48, fx + P * 0.3, fy - P * 0.06), PAL.woodDark, 2.4, 0.8);
    line(ctx, curve(fx + P * 0.3, fy - P * 0.48, fx - P * 0.3, fy - P * 0.06), PAL.woodDark, 2.4, 0.8);
  }); },
  $(r) { return prop(r, (ctx, fx, fy) => {
    const bale = slab(r, fx - P * 0.38, fy - P * 0.52, P * 0.76, P * 0.5, 1.2);
    wash(ctx, bale, PAL.thatch, { alpha: 1, edge: 0.4, grainAmt: 0.3, soft: 0.4, light: 0.5, box: [fx - P * 0.4, fy - P * 0.55, P * 0.8, P * 0.55] });
    for (let i = 0; i < 16; i++) {
      const x = fx + (r() - 0.5) * P * 0.7;
      line(ctx, curve(x, fy - P * 0.5, x + (r() - 0.5) * 4, fy - P * 0.06), r() < 0.5 ? PAL.thatchDark : PAL.thatchLight, 1, 0.6);
    }
    for (const k of [0.2, 0.38]) line(ctx, curve(fx - P * 0.38, fy - P * k, fx + P * 0.38, fy - P * k), '#5a4a2a', 1.6, 0.7);
  }); },
  '0'(r) { return sprite(1.2, 1.7, 0.6, 1.5, (ctx, fx, fy) => {
    shadow(ctx, fx + 4, fy - 4, P * 0.46, P * 0.15, 0.35);
    const ring = new Path2D();
    ring.moveTo(fx - P * 0.36, fy - P * 0.42);
    ring.lineTo(fx - P * 0.36, fy - P * 0.06);
    ring.quadraticCurveTo(fx, fy + P * 0.06, fx + P * 0.36, fy - P * 0.06);
    ring.lineTo(fx + P * 0.36, fy - P * 0.42);
    ring.closePath();
    wash(ctx, ring, PAL.stone, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.4, fy - P * 0.5, P * 0.8, P * 0.5] });
    wash(ctx, ellipse(fx, fy - P * 0.42, P * 0.36, P * 0.12), PAL.stoneLight, { alpha: 1, edge: 0.5, grainAmt: 0.2, soft: 0 });
    wash(ctx, ellipse(fx, fy - P * 0.42, P * 0.26, P * 0.07), '#1a2228', { alpha: 1, edge: 0, grainAmt: 0, soft: 0 });
    for (const dx of [-0.3, 0.3]) line(ctx, curve(fx + dx * P, fy - P * 0.46, fx + dx * P, fy - P * 1.08), PAL.woodDark, 3.4, 1);
    const roof = poly([[fx - P * 0.44, fy - P * 1.02], [fx, fy - P * 1.3], [fx + P * 0.44, fy - P * 1.02]]);
    wash(ctx, roof, PAL.pitch, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0 });
    line(ctx, curve(fx, fy - P * 0.95, fx, fy - P * 0.62), '#8a7a5a', 1, 0.8);
    wash(ctx, rect(fx - 4, fy - P * 0.62, 8, 7, 2), PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0, soft: 0 });
  }); },
  ')'(r) { return prop(r, (ctx, fx, fy) => {
    const stump = slab(r, fx - P * 0.24, fy - P * 0.36, P * 0.48, P * 0.32, 0.6);
    wash(ctx, stump, PAL.bark, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.3, fy - P * 0.4, P * 0.6, P * 0.4] });
    wash(ctx, ellipse(fx, fy - P * 0.36, P * 0.24, P * 0.09), '#b8946a', { alpha: 1, edge: 0.5, grainAmt: 0.2, soft: 0 });
    ctx.beginPath();
    ctx.ellipse(fx, fy - P * 0.36, P * 0.12, P * 0.045, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#8a6a48';
    ctx.lineWidth = 1;
    ctx.stroke();
  }); },
  '('(r) { return prop(r, (ctx, fx, fy) => {
    const stone = blob(r, fx, fy - P * 0.3, P * 0.38, P * 0.3, 0.16, 10);
    wash(ctx, stone, PAL.cliff, { alpha: 1, edge: 0.5, grainAmt: 0.35, soft: 0.4, light: 0.6, box: [fx - P * 0.4, fy - P * 0.6, P * 0.8, P * 0.6] });
    glaze(ctx, blob(r, fx - P * 0.1, fy - P * 0.42, P * 0.14, P * 0.08, 0.3), PAL.cliffLight, 0.6);
  }, 0.42); },
  ']'(r) { return prop(r, (ctx, fx, fy) => {
    const trough = poly([[fx - P * 0.42, fy - P * 0.36], [fx + P * 0.42, fy - P * 0.36], [fx + P * 0.36, fy - 3], [fx - P * 0.36, fy - 3]]);
    wash(ctx, trough, PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.3, box: [fx - P * 0.42, fy - P * 0.4, P * 0.84, P * 0.4] });
    wash(ctx, rect(fx - P * 0.36, fy - P * 0.36, P * 0.72, P * 0.08), '#3e5a66', { alpha: 1, edge: 0.3, grainAmt: 0, soft: 0 });
  }, 0.46); },
  '>'(r) { return sprite(1.4, 1.5, 0.7, 1.3, (ctx, fx, fy) => {
    shadow(ctx, fx + 4, fy - 4, P * 0.6, P * 0.16, 0.35);
    const bed = slab(r, fx - P * 0.55, fy - P * 0.66, P * 1.1, P * 0.34, 0.5);
    wash(ctx, bed, PAL.wood, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.3, box: [fx - P * 0.6, fy - P * 0.7, P * 1.2, P * 0.4] });
    for (const dx of [-0.32, 0.32]) {
      ctx.beginPath();
      ctx.arc(fx + dx * P, fy - P * 0.24, P * 0.2, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.woodDark;
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx + dx * P, fy - P * 0.24, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = PAL.iron;
      ctx.fill();
    }
    wash(ctx, blob(r, fx, fy - P * 0.78, P * 0.42, P * 0.14, 0.3), PAL.thatch, { alpha: 1, edge: 0.4, grainAmt: 0.3, soft: 0.4 });
  }); },
  '"'(r) { return prop(r, (ctx, fx, fy) => {
    const drift = blob(r, fx, fy - P * 0.22, P * 0.46, P * 0.24, 0.18, 11);
    wash(ctx, drift, PAL.snow, { alpha: 1, edge: 0.3, grainAmt: 0.15, soft: 0.8, light: 0.6, box: [fx - P * 0.5, fy - P * 0.5, P, P * 0.5] });
    glaze(ctx, blob(r, fx + P * 0.12, fy - P * 0.12, P * 0.3, P * 0.1, 0.3), PAL.snowBlue, 0.35);
  }, 0.5); },
  T(r) { return prop(r, (ctx, fx, fy) => {
    for (const dx of [-0.34, 0.34]) wash(ctx, rect(fx + dx * P - 2.5, fy - P * 0.4, 5, P * 0.38), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
    const top = slab(r, fx - P * 0.46, fy - P * 0.62, P * 0.92, P * 0.28, 0.5);
    wash(ctx, top, PAL.woodLight, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.5, fy - P * 0.65, P, P * 0.3] });
    wash(ctx, ellipse(fx - P * 0.12, fy - P * 0.5, P * 0.1, P * 0.05), '#d8d0bc', { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
    wash(ctx, rect(fx + P * 0.12, fy - P * 0.6, 5, 8, 1), '#c8b070', { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
  }, 0.5); },
  // The Iron Throne: a thousand swords, or as many as will fit on a tile.
  X(r) { return sprite(1.6, 2.2, 0.8, 1.95, (ctx, fx, fy) => {
    shadow(ctx, fx + 6, fy - 6, P * 0.7, P * 0.2, 0.45);
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (i / 25 - 0.5) * Math.PI * 0.95;
      const len = P * (0.7 + r() * 0.55);
      const x0 = fx + Math.cos(a) * P * 0.1;
      const y0 = fy - P * 0.6;
      line(ctx, curve(x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len * 0.95), r() < 0.5 ? PAL.iron : PAL.ironLight, 2.2, 0.95);
    }
    const seat = slab(r, fx - P * 0.32, fy - P * 0.75, P * 0.64, P * 0.72, 0.6);
    wash(ctx, seat, PAL.iron, { alpha: 1, edge: 0.6, grainAmt: 0.3, soft: 0, light: 0.4, box: [fx - P * 0.4, fy - P * 0.8, P * 0.8, P * 0.8] });
    wash(ctx, rect(fx - P * 0.22, fy - P * 0.45, P * 0.44, P * 0.12), '#7a1f24', { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
    for (let i = 0; i < 6; i++) line(ctx, curve(fx - P * 0.3 + i * P * 0.12, fy - P * 0.08, fx - P * 0.32 + i * P * 0.12, fy - P * 0.4), PAL.ironLight, 1.4, 0.8);
  }); },
  F(r, t) {
    t.lights?.push({ x: t.x + 0.5, y: t.y + 0.2, r: 3, color: PAL.fire });
    return sprite(1, 1.8, 0.5, 1.6, (ctx, fx, fy) => {
      shadow(ctx, fx + 4, fy - 4, P * 0.3, P * 0.1, 0.35);
      for (const dx of [-0.16, 0, 0.16]) line(ctx, curve(fx + dx * P * 0.4, fy - 2, fx + dx * P * 1.4, fy - P * 0.62), PAL.iron, 2.6, 1);
      const bowl = new Path2D();
      bowl.moveTo(fx - P * 0.3, fy - P * 0.66);
      bowl.quadraticCurveTo(fx, fy - P * 0.44, fx + P * 0.3, fy - P * 0.66);
      bowl.closePath();
      wash(ctx, bowl, PAL.iron, { alpha: 1, edge: 0.5, grainAmt: 0.2, soft: 0 });
      fire(ctx, r, fx, fy - P * 0.66, P * 0.3);
    });
  },
  a(r) { return prop(r, (ctx, fx, fy) => {
    wash(ctx, slab(r, fx - P * 0.16, fy - P * 0.36, P * 0.32, P * 0.34, 0.5), PAL.woodDark, { alpha: 1, edge: 0.5, grainAmt: 0.3, soft: 0 });
    const anvil = poly([[fx - P * 0.4, fy - P * 0.56], [fx + P * 0.3, fy - P * 0.56], [fx + P * 0.42, fy - P * 0.5], [fx + P * 0.2, fy - P * 0.44], [fx + P * 0.14, fy - P * 0.36], [fx - P * 0.18, fy - P * 0.36], [fx - P * 0.22, fy - P * 0.44]]);
    wash(ctx, anvil, PAL.iron, { alpha: 1, edge: 0.5, grainAmt: 0.2, soft: 0, light: 0.6, box: [fx - P * 0.4, fy - P * 0.6, P * 0.8, P * 0.3] });
  }, 0.4); },
  l(r) { return sprite(1, 1.7, 0.5, 1.5, (ctx, fx, fy) => {
    shadow(ctx, fx + 4, fy - 4, P * 0.4, P * 0.12, 0.3);
    for (const dx of [-0.34, 0.34]) wash(ctx, rect(fx + dx * P - 2.5, fy - P * 0.95, 5, P * 0.93), PAL.woodDark, { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0 });
    line(ctx, curve(fx - P * 0.38, fy - P * 0.8, fx + P * 0.38, fy - P * 0.8), PAL.wood, 3.4, 1);
    for (let i = 0; i < 4; i++) {
      const x = fx - P * 0.24 + i * P * 0.16;
      line(ctx, curve(x, fy - P * 1.05, x, fy - P * 0.12), PAL.ironLight, 2, 0.95);
      line(ctx, curve(x - 4, fy - P * 0.9, x + 4, fy - P * 0.9), PAL.gold, 1.8, 0.9);
    }
  }); },
  N(r) { return sprite(1, 1.7, 0.5, 1.5, (ctx, fx, fy) => {
    shadow(ctx, fx + 4, fy - 4, P * 0.36, P * 0.11, 0.3);
    const cage = new Path2D();
    cage.moveTo(fx - P * 0.3, fy - 3);
    cage.lineTo(fx - P * 0.3, fy - P * 0.7);
    cage.quadraticCurveTo(fx, fy - P * 1.05, fx + P * 0.3, fy - P * 0.7);
    cage.lineTo(fx + P * 0.3, fy - 3);
    raven(ctx, fx, fy - P * 0.4);
    for (let i = 0; i < 5; i++) {
      const x = fx - P * 0.3 + i * P * 0.15;
      line(ctx, curve(x, fy - 3, x, fy - P * (0.7 + 0.18 * Math.sin((i / 4) * Math.PI))), PAL.iron, 1.4, 0.95);
    }
    line(ctx, cage, PAL.iron, 2, 1);
  }); },
};

/** A small thing that stands on its own tile, with its shadow under it. */
function prop(r, paintIt, shadowW = 0.4) {
  return sprite(1.2, 1.5, 0.6, 1.3, (ctx, fx, fy) => {
    shadow(ctx, fx + 4, fy - 4, P * shadowW, P * 0.13, 0.35);
    paintIt(ctx, fx, fy);
  });
}

function raven(ctx, x, y) {
  const body = new Path2D();
  body.moveTo(x - 7, y + 2);
  body.quadraticCurveTo(x - 2, y - 7, x + 5, y - 4);
  body.lineTo(x + 9, y - 3);
  body.lineTo(x + 5, y - 1);
  body.quadraticCurveTo(x + 2, y + 5, x - 7, y + 2);
  body.closePath();
  wash(ctx, body, '#15151a', { alpha: 1, edge: 0.3, grainAmt: 0, soft: 0 });
  ctx.fillStyle = '#d8c050';
  ctx.fillRect(x + 4, y - 4.5, 1.5, 1.5);
}

export function standsUp(char) {
  return char in STAND;
}

/** Tall grass and scree: tufts drawn in front of whoever stands in them. */
export function hasTufts(char) {
  return char === ',' || char === ';' || char === '&';
}

const spriteCache = new Map();

export function standingSprite(char, map, x, y, t) {
  const variant = hash(x, y) % 3;
  let mask = '';
  if (char === 'f') mask = `${t.sameChar(1, 0) ? 1 : 0}${t.sameChar(-1, 0) ? 1 : 0}${t.sameChar(0, -1) ? 1 : 0}`;
  const key = `${char}|${variant}|${mask}|${t.region}`;
  let s = spriteCache.get(key);
  if (!s) {
    s = STAND[char](seeded(hash(char.charCodeAt(0), variant, 7)), t);
    spriteCache.set(key, s);
  }
  if (char === 'F') t.lights?.push({ x: x + 0.5, y: y + 0.2, r: 3, color: PAL.fire });
  return s;
}

const tuftCache = new Map();
export function tuftSprite(char, t, variant) {
  const key = `${char}|${variant}|${t.region}`;
  let s = tuftCache.get(key);
  if (s) return s;
  const r = seeded(hash(char.charCodeAt(0), variant, 99));
  s = sprite(1, 1.3, 0, 1, (ctx, fx, fy) => {
    const snowy = char === ';';
    const scree = char === '&';
    const colours = scree ? [PAL.cliff, PAL.cliffLight, PAL.cliffDark]
      : snowy ? ['#8a8a5a', '#a8a070', '#6a6a48'] : [shade(t.tone.grass, -0.25), t.tone.grass, shade(t.tone.grass, 0.18)];
    if (scree) {
      for (let i = 0; i < 6; i++) {
        const cx = fx + P * (0.1 + r() * 0.8);
        const cy = fy - P * (0.08 + r() * 0.5);
        wash(ctx, blob(r, cx, cy, P * 0.09, P * 0.06, 0.3, 7), colours[i % 3], { alpha: 0.95, edge: 0.45, grainAmt: 0.2, soft: 0.3, light: 0.4, box: [cx - 7, cy - 6, 14, 12] });
      }
      return;
    }
    for (let i = 0; i < 26; i++) {
      const bx = fx + P * (0.04 + r() * 0.92);
      const by = fy - P * (0.02 + r() * 0.3);
      const len = P * (0.28 + r() * 0.24);
      wash(ctx, leaf(bx, by, len, 2.2, (r() - 0.5) * 0.7, 0.2), colours[Math.floor(r() * 3)], { alpha: 0.92, edge: 0.3, grainAmt: 0, soft: 0 });
    }
  });
  tuftCache.set(key, s);
  return s;
}

export { PAL };
