/*
 * The estate's other trees: silver birches and a may-flowering hawthorn for the meadow,
 * beeches and one great ancient oak for the wood, Italian cypresses, a grove of olives,
 * lemon trees in terracotta, a Scots pine above the waterfall, Japanese maples (green ones
 * that blaze scarlet in autumn, and deep red ones), a cloud-pruned pine, and alders by the
 * mill race.
 */
import { between, hash, pick, rng } from "../engine/core";
import { blob, curve, ellipse, glaze, leaf, line, petal, rect, shadow, speckle, wash, type Ctx } from "../engine/paint";
import type { SpriteDef } from "../engine/sprites";
import type { TreeKind } from "../content/areas/types";
import { P } from "./palette";
import { bareBranches, crownColours, type AutumnTone } from "./seasons";
import type { SeasonLook } from "../game/seasons";

/** Trees that lose their leaves in winter (the others are evergreen). */
const DECIDUOUS: Partial<Record<TreeKind, AutumnTone>> = { birch: "gold", hawthorn: "warm", beech: "copper", ancient: "warm", maple: "scarlet", redmaple: "scarlet", alder: "copper" };

// (Each tall enough below the foot of the trunk for the whole of its shadow: a picture that stopped
// short cut the shadow off in a hard straight line across the ground, plain to see on snow.)
const SIZES: Partial<Record<TreeKind, { w: number; h: number; ax: number; ay: number }>> = {
  birch: { w: 150, h: 246, ax: 75, ay: 228 },
  hawthorn: { w: 170, h: 188, ax: 85, ay: 168 },
  beech: { w: 230, h: 274, ax: 115, ay: 246 },
  ancient: { w: 300, h: 320, ax: 150, ay: 284 },
  cypress: { w: 70, h: 250, ax: 35, ay: 238 },
  olive: { w: 190, h: 190, ax: 95, ay: 168 },
  lemon: { w: 120, h: 160, ax: 60, ay: 148 },
  pine: { w: 170, h: 290, ax: 85, ay: 268 },
  maple: { w: 210, h: 178, ax: 105, ay: 158 },
  redmaple: { w: 180, h: 160, ax: 90, ay: 140 },
  cloudpine: { w: 230, h: 218, ax: 104, ay: 198 },
  alder: { w: 180, h: 258, ax: 90, ay: 238 },
};

/** A Japanese maple's leaf: five (or seven) pointed lobes spread like a hand. */
function palmLeaf(x: number, y: number, R: number, rot: number, lobes = 5): Path2D {
  const p = new Path2D();
  const spread = lobes === 7 ? 2.6 : 2.2;
  p.moveTo(x, y);
  for (let k = 0; k < lobes; k++) {
    const a = rot - spread / 2 + (k / (lobes - 1)) * spread - Math.PI / 2;
    const len = R * (1 - Math.abs(k - (lobes - 1) / 2) * 0.12);
    const w = (spread / lobes) * 0.42;
    p.lineTo(x + Math.cos(a - w) * len * 0.42, y + Math.sin(a - w) * len * 0.42);
    p.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    p.lineTo(x + Math.cos(a + w) * len * 0.42, y + Math.sin(a + w) * len * 0.42);
  }
  p.closePath();
  return p;
}

export function moreTreeSprite(kind: TreeKind, look?: SeasonLook): SpriteDef | null {
  const size = SIZES[kind];
  if (!size) return null;
  // Evergreens look the same all year (snow settles on them in winter all the same).
  const l = DECIDUOUS[kind] ? look : undefined;
  return { key: `tree-${kind}${l ? `-${l.key}` : ""}`, ...size, snow: 2.2, draw: (ctx) => drawTree(ctx, kind, size.ax, size.ay, l) };
}

function trunkPath(x: number, y: number, top: number, w: number, lean = 0) {
  const t = new Path2D();
  t.moveTo(x - w, y);
  t.quadraticCurveTo(x - w * 0.6 + lean * 0.4, (y + top) / 2, x - w * 0.45 + lean, top);
  t.lineTo(x + w * 0.45 + lean, top);
  t.quadraticCurveTo(x + w * 0.6 + lean * 0.4, (y + top) / 2, x + w, y);
  t.quadraticCurveTo(x, y + 4, x - w, y);
  return t;
}

function crown(ctx: Ctx, r: () => number, x: number, cy: number, R: number, ry: number, n: number, lit: readonly string[], dark: readonly string[], leafAmt = 1) {
  for (let i = 0; i < Math.round(n * leafAmt); i++) {
    const a = (i / n) * Math.PI * 2 + r();
    const d = between(r, 0.25, 0.62) * R;
    const bx = x + Math.cos(a) * d * 1.1;
    const by = cy + Math.sin(a) * d * ry;
    const col = by < cy - 10 && bx < x ? pick(r, lit) : pick(r, dark);
    wash(ctx, blob(r, bx, by, between(r, 0.4, 0.56) * R, between(r, 0.34, 0.48) * R, 0.16, 10), col, { alpha: 0.94, edge: 0.28, soft: 2.2, light: 0.45, grainAmt: 0.22, box: [bx - R, by - R, R * 2, R * 2] });
  }
  for (let i = 0; i < Math.round(n * 12 * leafAmt); i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * R;
    const lx = x + Math.cos(a) * d * 1.08;
    const ly = cy + Math.sin(a) * d * ry;
    const isLit = lx < x && ly < cy;
    wash(ctx, leaf(lx, ly, between(r, 4, 7), 2.2, r() * 6.28), isLit ? pick(r, lit) : pick(r, dark), { alpha: 0.8, edge: 0.15, soft: 0, grainAmt: 0 });
  }
  if (leafAmt > 0.3) glaze(ctx, ellipse(x + R * 0.35, cy + R * 0.4, R * 0.7, R * 0.4), P.leafDark, 0.16);
}

function drawTree(ctx: Ctx, kind: TreeKind, ax: number, ay: number, look?: SeasonLook) {
  const r = rng(hash(kind.length * 13, kind.charCodeAt(0), 29));
  const L = look ? look.leaf : 1;
  const tone = DECIDUOUS[kind] ?? "warm";
  const colours = (lit: readonly string[], dark: readonly string[]) => crownColours(lit, dark, look, tone);
  const bare = (x: number, y: number, R: number, color: string, w: number, ry = 0.75) => {
    if (L < 0.65) bareBranches(ctx, rng(hash(kind.length, 43)), x, y, R, color, w, ry);
  };
  switch (kind) {
    case "birch": {
      shadow(ctx, ax + 8, ay, 56, 16, 0.26);
      // A slender white trunk with dark marks, leaning a little.
      const top = ay - 170;
      wash(ctx, trunkPath(ax, ay, top, 8, 6), "#efece4", { alpha: 1, edge: 0.45, light: 0.2, grainAmt: 0.3, box: [ax - 10, top, 26, ay - top] });
      for (let i = 0; i < 14; i++) {
        const y = top + 10 + r() * (ay - top - 16);
        const x = ax + (y - ay) / (top - ay) * 6 + between(r, -5, 4);
        line(ctx, curve(x, y, x + between(r, 3, 7), y + between(r, -1, 1), 0), "#3e3a36", between(r, 1, 2.2), 0.8);
      }
      line(ctx, curve(ax + 3, top + 40, ax - 26, top + 6, 6), "#e8e4da", 2.4, 0.95);
      line(ctx, curve(ax + 5, top + 30, ax + 34, top - 4, -6), "#e8e4da", 2.2, 0.95);
      // Light, open foliage of little diamond leaves (gold in autumn; bare, fine twigs in winter).
      const cy = top - 6;
      bare(ax + 6, top + 20, 110, "#5f554d", 3.2, 0.9);
      const soft = colours(["#a9c47e", "#93b26c", "#bccf8e"], []).lit;
      const fine = colours(["#b8cd8a", "#9fbd77", "#87a764", "#cddc9e"], []).lit;
      for (let i = 0; i < Math.round(7 * L); i++) wash(ctx, blob(r, ax + 6 + between(r, -40, 40), cy + between(r, -46, 24), between(r, 18, 28), between(r, 14, 22), 0.2, 9), pick(r, soft), { alpha: 0.72, edge: 0.2, soft: 2.5, light: 0.45, grainAmt: 0.2 });
      for (let i = 0; i < Math.round(150 * L); i++) wash(ctx, leaf(ax + 6 + between(r, -54, 54), cy + between(r, -62, 36), between(r, 3, 5), 2.2, r() * 6.28), pick(r, fine), { alpha: 0.85, edge: 0.15, soft: 0, grainAmt: 0 });
      return;
    }
    case "hawthorn": {
      shadow(ctx, ax + 6, ay, 70, 18, 0.26);
      const top = ay - 64;
      wash(ctx, trunkPath(ax, ay, top, 7, -4), "#6b5a4a", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [ax - 12, top, 24, ay - top] });
      const cy = top - 40;
      bare(ax, top + 6, 86, "#6b5a4a", 4.4);
      const c = colours(["#93b277", "#a9c48a"], ["#5f8752", "#4f7547", "#6f9461"]);
      crown(ctx, r, ax, cy, 62, 0.72, 9, c.lit, c.dark, L);
      // Red haws in autumn and winter.
      if (look && look.turn > 0.3)
        for (let i = 0; i < 46; i++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 58;
          wash(ctx, ellipse(ax + Math.cos(a) * d * 1.08, cy + Math.sin(a) * d * 0.72, 2.2, 2), pick(r, ["#b8322a", "#c94a34", "#a52a24"]), { alpha: 0.95, edge: 0.4, light: 0.5, soft: 0 });
        }
      // May blossom all over (in its season).
      for (let i = 0; i < (look ? Math.round(120 * look.blossom) : 120); i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 60;
        const fx = ax + Math.cos(a) * d * 1.08;
        const fy = cy + Math.sin(a) * d * 0.72;
        for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 1.8, 1.2, (k / 5) * 6.28), pick(r, [P.white, "#fbf2f0", P.blush]), { alpha: 0.92, edge: 0.1, soft: 0 });
      }
      return;
    }
    case "beech": {
      shadow(ctx, ax + 10, ay, 96, 26, 0.3);
      const top = ay - 126;
      wash(ctx, trunkPath(ax, ay, top, 16), "#8c8a80", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.35, box: [ax - 18, top, 36, ay - top] });
      // Smooth grey bark, roots spreading into the moss.
      for (const s of [-1, 1]) line(ctx, curve(ax + s * 12, ay - 4, ax + s * 30, ay + 4, s * 3), "#8c8a80", 5, 0.95);
      line(ctx, curve(ax - 4, top + 26, ax - 46, top - 18, 8), "#8c8a80", 6, 0.95);
      line(ctx, curve(ax + 4, top + 20, ax + 50, top - 22, -8), "#8c8a80", 5, 0.95);
      bare(ax, top + 10, 150, "#8c8a80", 6);
      const c = colours(["#9fbf6a", "#b3cc7e", "#8fb25e"], ["#4f7a3e", "#5f8a4a", "#3f6a36", "#6a9450"]);
      crown(ctx, r, ax, top - 46, 96, 0.7, 12, c.lit, c.dark, L);
      return;
    }
    case "ancient": {
      // The great old oak at the heart of the wood: a vast trunk, a hollow, moss and ferns.
      shadow(ctx, ax + 14, ay, 130, 34, 0.32);
      const top = ay - 150;
      const t = new Path2D();
      t.moveTo(ax - 40, ay + 2);
      t.quadraticCurveTo(ax - 22, ay - 40, ax - 26, top);
      t.lineTo(ax + 28, top);
      t.quadraticCurveTo(ax + 22, ay - 40, ax + 44, ay + 2);
      t.quadraticCurveTo(ax, ay + 10, ax - 40, ay + 2);
      wash(ctx, t, "#6e5a45", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4, box: [ax - 44, top, 90, ay - top + 10] });
      for (let i = 0; i < 18; i++) line(ctx, curve(ax + between(r, -26, 26), ay - 2, ax + between(r, -22, 22), top + 12, between(r, -6, 6)), "#4e3e30", 1, 0.4);
      // Roots, and a soft hollow with a little door-sized shadow.
      for (const [dx, s] of [[-36, -1], [-14, -1], [18, 1], [40, 1]] as const) line(ctx, curve(ax + dx, ay - 6, ax + dx + s * 26, ay + 8, s * 4), "#6e5a45", 7, 0.95);
      wash(ctx, ellipse(ax + 4, ay - 30, 11, 17), "#2e2318", { alpha: 0.85, edge: 0.2, soft: 2 });
      speckle(ctx, r, ax - 36, ay - 120, 72, 110, 60, [P.moss, "#7d9a4f", "#91a95c"], [1.4, 3.6], 0.65);
      for (const [dx, dy, s] of [[-50, -14, 1], [-70, 18, 0.8], [60, -8, -1], [86, -40, -0.9]] as const) line(ctx, curve(ax, top + 30 + dy, ax + dx, top + dy - 30, s * 10), "#6e5a45", 9, 0.95);
      bare(ax, top + 10, 200, "#6e5a45", 9, 0.62);
      const c = colours(["#93b277", "#a9c48a", P.sage], ["#3f5f3b", "#4a6b42", P.leafDeep, "#355236"]);
      crown(ctx, r, ax, top - 50, 128, 0.62, 16, c.lit, c.dark, L);
      // Ferns at its foot.
      for (const fx of [ax - 56, ax + 58]) for (let k = -3; k <= 3; k++) wash(ctx, leaf(fx, ay + 2, 22, 4, k * 0.38, 0.1), pick(r, ["#5f8a44", "#6f9a54"]), { alpha: 0.9, edge: 0.3, soft: 0 });
      return;
    }
    case "cypress": {
      shadow(ctx, ax + 6, ay, 24, 9, 0.28);
      wash(ctx, rect(ax - 3, ay - 18, 6, 18, 2), P.woodDeep, { alpha: 1, edge: 0.4, light: 0.3 });
      // A tall dark flame of green.
      const body = new Path2D();
      body.moveTo(ax, ay - 228);
      body.bezierCurveTo(ax + 30, ay - 170, ax + 30, ay - 50, ax + 14, ay - 12);
      body.quadraticCurveTo(ax, ay - 6, ax - 14, ay - 12);
      body.bezierCurveTo(ax - 30, ay - 50, ax - 30, ay - 170, ax, ay - 228);
      wash(ctx, body, "#3f5a34", { alpha: 1, edge: 0.35, soft: 1, light: 0.4, grainAmt: 0.25, box: [ax - 30, ay - 230, 60, 220] });
      for (let i = 0; i < 120; i++) {
        const y = ay - 220 + r() * 206;
        const half = Math.sin(((y - (ay - 228)) / 216) * Math.PI) * 24;
        wash(ctx, leaf(ax + between(r, -half, half), y, between(r, 5, 8), 2.4, between(r, -0.5, 0.5)), pick(r, ["#4f6a40", "#5f7a4a", "#35502e", "#6a8452"]), { alpha: 0.8, edge: 0.15, soft: 0, grainAmt: 0 });
      }
      return;
    }
    case "olive": {
      shadow(ctx, ax + 8, ay, 80, 20, 0.26);
      // Two gnarled trunks twisting round each other.
      const top = ay - 74;
      wash(ctx, trunkPath(ax - 6, ay, top, 11, 14), "#9a8c78", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.4, box: [ax - 20, top, 40, ay - top] });
      wash(ctx, trunkPath(ax + 8, ay, top + 6, 8, -12), "#8a7c68", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4, box: [ax - 10, top, 30, ay - top] });
      for (let i = 0; i < 8; i++) line(ctx, curve(ax + between(r, -10, 10), ay - 4, ax + between(r, -8, 8), top + 8, between(r, -6, 6)), "#6b5f50", 1, 0.45);
      line(ctx, curve(ax, top + 14, ax - 44, top - 16, 10), "#9a8c78", 5, 0.95);
      line(ctx, curve(ax + 4, top + 10, ax + 46, top - 20, -10), "#9a8c78", 4.4, 0.95);
      const cy = top - 30;
      crown(ctx, r, ax, cy, 72, 0.6, 10, ["#b8c2a4", "#c6ceb4", "#a9b496"], ["#7f8c6a", "#8f9a7a", "#6f7c5c"]);
      for (let i = 0; i < 34; i++) wash(ctx, ellipse(ax + between(r, -64, 64), cy + between(r, -30, 30), 1.8, 2.4), pick(r, ["#4a4a3a", "#6f7a3e", "#3a3a32"]), { alpha: 0.9, edge: 0.3, light: 0.5, soft: 0 });
      return;
    }
    case "lemon": {
      // A lemon tree grown in a great terracotta pot.
      shadow(ctx, ax + 4, ay, 40, 10, 0.28);
      const pot = new Path2D();
      pot.moveTo(ax - 26, ay - 40);
      pot.lineTo(ax + 26, ay - 40);
      pot.lineTo(ax + 19, ay);
      pot.lineTo(ax - 19, ay);
      pot.closePath();
      wash(ctx, pot, "#c97f55", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.35, box: [ax - 26, ay - 42, 52, 44] });
      wash(ctx, rect(ax - 29, ay - 46, 58, 8, 3), "#d8926a", { alpha: 1, edge: 0.45, light: 0.4 });
      // A swag of leaves moulded on the pot.
      for (let i = 0; i < 7; i++) wash(ctx, leaf(ax - 18 + i * 6, ay - 24 + Math.sin(i) * 2, 5, 2, 1.57), "#b06a45", { alpha: 0.8, edge: 0.3, soft: 0 });
      wash(ctx, rect(ax - 3, ay - 92, 6, 48, 2), P.woodDeep, { alpha: 1, edge: 0.4, light: 0.3 });
      const cy = ay - 108;
      crown(ctx, r, ax, cy, 44, 0.8, 8, ["#6f9f58", "#82b066"], ["#3f6f3a", "#4f7f44", "#2f5a2e"]);
      for (let i = 0; i < 16; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 38;
        const fx = ax + Math.cos(a) * d;
        const fy = cy + Math.sin(a) * d * 0.75;
        wash(ctx, ellipse(fx, fy, 5, 4), "#f3d64a", { alpha: 0.98, edge: 0.45, light: 0.55, soft: 0.2, box: [fx - 5, fy - 4, 10, 8] });
      }
      return;
    }
    case "pine": {
      shadow(ctx, ax + 10, ay, 70, 20, 0.28);
      const top = ay - 190;
      wash(ctx, trunkPath(ax, ay, top, 10, 4), "#a0603e", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.35, box: [ax - 12, top, 28, ay - top] });
      for (let i = 0; i < 10; i++) line(ctx, curve(ax + between(r, -6, 6), ay - 4, ax + between(r, -4, 4), top + 8, 0), "#7a4a30", 0.9, 0.4);
      // Flat-topped clouds of dark needles.
      for (const [dy, R2] of [[0, 60], [40, 50], [74, 36]] as const) {
        const cy = top - 20 + dy;
        for (let i = 0; i < 6; i++) wash(ctx, blob(r, ax + between(r, -R2, R2), cy + between(r, -10, 10), between(r, 22, 32), between(r, 12, 18), 0.2, 9), pick(r, ["#35502e", "#41603a", "#2c4428", "#4d6c44"]), { alpha: 0.95, edge: 0.3, soft: 2, light: 0.35, grainAmt: 0.22 });
      }
      return;
    }
    case "maple":
    case "redmaple": {
      // A Japanese maple: low and wide, its branches in layers, a lace of hand-shaped leaves.
      // (The green one turns scarlet in autumn; the red one is wine-dark all summer, then flame.)
      const red = kind === "redmaple";
      const R = red ? 70 : 84;
      shadow(ctx, ax + 8, ay, R * 0.9, 18, 0.26);
      const top = ay - (red ? 46 : 54);
      wash(ctx, trunkPath(ax - 4, ay, top, 7, -10), "#7d746a", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.3, box: [ax - 24, top, 40, ay - top] });
      wash(ctx, trunkPath(ax + 6, ay, top + 8, 5, 14), "#8a8076", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.3, box: [ax - 8, top, 36, ay - top] });
      for (const [dx, dy, s] of [[-R * 0.75, -26, 1], [R * 0.8, -20, -1], [-R * 0.3, -48, 1], [R * 0.4, -52, -1]] as const) line(ctx, curve(ax, top + 6, ax + dx, top + dy, s * 8), "#7d746a", 3.4, 0.95);
      bare(ax, top + 4, R * 1.5, "#6f665c", 3.2, 0.55);
      const c = red ? colours(["#b8484e", "#c85e56", "#a83e48", "#d07060"], ["#7e2c38", "#8e3640", "#6e2430", "#9a3e44"]) : colours(["#b6d27a", "#a3c86a", "#c6dc8a"], ["#6f9a4a", "#5f8a40", "#7fa858", "#4f7a3a"]);
      // Three tiers, each a flat cloud of leaves, the top one smallest.
      const tiers = red ? ([[0, 0.62, 1], [-30, 0.5, 0.78]] as const) : ([[0, 0.7, 1], [-28, 0.56, 0.86], [-54, 0.42, 0.62]] as const);
      for (const [dy, ry, k] of tiers) {
        const cy = top - 18 + dy;
        const Rk = R * k;
        for (let i = 0; i < Math.round(9 * L); i++) {
          const bx = ax + between(r, -Rk * 0.85, Rk * 0.85);
          const by = cy + between(r, -Rk * ry * 0.35, Rk * ry * 0.3);
          wash(ctx, blob(r, bx, by, between(r, 0.26, 0.4) * Rk, between(r, 0.14, 0.22) * Rk, 0.2, 10), by < cy && bx < ax ? pick(r, c.lit) : pick(r, c.dark), { alpha: red ? 0.62 : 0.9, edge: 0.25, soft: 2, light: 0.45, grainAmt: 0.2, box: [bx - Rk, by - Rk, Rk * 2, Rk * 2] });
        }
        for (let i = 0; i < Math.round((red ? 230 : 170) * k * L); i++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r());
          const lx = ax + Math.cos(a) * d * Rk;
          const ly = cy + Math.sin(a) * d * Rk * ry * 0.42;
          const lit = ly < cy && lx < ax + Rk * 0.2;
          wash(ctx, palmLeaf(lx, ly, between(r, 4, 6.5), between(r, -0.6, 0.6), i % 3 ? 5 : 7), lit ? pick(r, c.lit) : pick(r, c.dark), { alpha: 0.88, edge: 0.15, soft: 0, grainAmt: 0 });
        }
      }
      return;
    }
    case "cloudpine": {
      // A cloud-pruned pine: a twisting trunk, long arms, and flat pads of needles like clouds.
      shadow(ctx, ax + 10, ay, 86, 18, 0.26);
      const trunk = new Path2D();
      trunk.moveTo(ax - 12, ay);
      trunk.bezierCurveTo(ax - 18, ay - 50, ax + 26, ay - 70, ax + 6, ay - 120);
      trunk.bezierCurveTo(ax - 4, ay - 140, ax + 4, ay - 156, ax + 10, ay - 166);
      trunk.lineTo(ax + 18, ay - 162);
      trunk.bezierCurveTo(ax + 14, ay - 150, ax + 10, ay - 136, ax + 18, ay - 118);
      trunk.bezierCurveTo(ax + 38, ay - 70, ax - 2, ay - 48, ax + 12, ay);
      trunk.closePath();
      wash(ctx, trunk, "#6a4e3c", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4, box: [ax - 20, ay - 170, 60, 172] });
      for (let i = 0; i < 9; i++) line(ctx, curve(ax + between(r, -6, 10), ay - between(r, 4, 40), ax + between(r, 0, 20), ay - between(r, 60, 140), between(r, -6, 6)), "#4e382a", 0.9, 0.45);
      // The arms, each ending in a cloud.
      const pads = [[-74, -86, 34, 1], [70, -104, 30, 0.95], [-40, -132, 26, 0.85], [44, -150, 24, 0.8], [8, -178, 22, 0.75], [-80, -40, 26, 0.85]] as const;
      for (const [dx, dy] of pads) line(ctx, curve(ax + 10, ay + dy * 0.7 - 8, ax + dx * 0.85, ay + dy + 6, dx > 0 ? -10 : 10), "#6a4e3c", 4.4, 0.95);
      for (const [dx, dy, w, k] of pads) {
        const px = ax + dx;
        const py = ay + dy;
        wash(ctx, blob(r, px, py + 4, w * 1.15, w * 0.34, 0.12, 12), "#2f4a2e", { alpha: 0.98, edge: 0.3, soft: 1.5, light: 0.3, grainAmt: 0.2 });
        wash(ctx, blob(r, px - 2, py - 1, w * 1.02, w * 0.3, 0.14, 12), "#3f5e38", { alpha: 0.98, edge: 0.3, soft: 1.5, light: 0.4, grainAmt: 0.22 });
        for (let i = 0; i < Math.round(46 * k); i++) {
          const nx = px + between(r, -w, w);
          const ny = py - 4 + between(r, -w * 0.16, w * 0.2);
          line(ctx, curve(nx, ny, nx + between(r, -3, 3), ny - between(r, 2, 5), 0), pick(r, ["#5f8250", "#4f7044", "#6f9258", "#86a868"]), 1, 0.8);
        }
      }
      return;
    }
    case "alder": {
      // An alder by the water: a dark straight trunk and a rounded crown, catkins in winter.
      shadow(ctx, ax + 8, ay, 64, 18, 0.26);
      const top = ay - 112;
      wash(ctx, trunkPath(ax, ay, top, 10, 3), "#5f5650", { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4, box: [ax - 12, top, 28, ay - top] });
      for (let i = 0; i < 10; i++) line(ctx, curve(ax + between(r, -6, 6), ay - 4, ax + between(r, -4, 4), top + 8, 0), "#463e39", 0.9, 0.45);
      bare(ax, top + 8, 120, "#5f5650", 4.4, 0.85);
      const c = colours(["#7fa060", "#8fb06a", "#6f9454"], ["#3f5f36", "#4a6b3e", "#35552f", "#56784a"]);
      crown(ctx, r, ax, top - 50, 74, 0.86, 11, c.lit, c.dark, L);
      if (L < 0.65)
        for (let i = 0; i < 30; i++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 70;
          const cx = ax + Math.cos(a) * d;
          const cy = top - 50 + Math.sin(a) * d * 0.8;
          line(ctx, curve(cx, cy, cx + between(r, -1, 1), cy + 7, 0.5), i % 3 ? "#7a5a48" : "#5a4436", 2, 0.9);
        }
      return;
    }
    default:
      return;
  }
}
