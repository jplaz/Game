/*
 * Buildings and landmarks: the thatched cottage, the two-tier fountain, the trees, the
 * garden gate and the brambles. Each is a SpriteDef: painted once, stamped every frame.
 */
import { between, hash, pick, rgba, rng, shade } from "../engine/core";
import { blob, closedCurve, curve, ellipse, glaze, leaf, line, petal, poly, rect, shadow, speckle, wash, type Ctx } from "../engine/paint";
import type { SpriteDef } from "../engine/sprites";
import type { FountainStyle, TreeKind } from "../content/areas/types";
import { P } from "./palette";
import { moreTreeSprite } from "./trees";
import { bareBranches, blossomOver, crownColours } from "./seasons";
import type { SeasonLook } from "../game/seasons";
import { drawEavesTrims, drawStepTrims, drawWallTrims, trimsKey } from "./cottage-trims";
import type { Trims } from "../content/cottage-trims";

// ---------------------------------------------------------------------------
// The cottage

export const COTTAGE_SPRITE: SpriteDef = {
  key: "cottage",
  w: 400,
  h: 360,
  ax: 200,
  ay: 336,
  draw: (ctx) => drawCottage(ctx, P.door),
  // Snow lies deep on the thatch in winter (the whole upper roof).
  snow: 84,
  // Her front door (drawDoor's, from the top of its curve to its foot on the step; painted any color, it's the same door).
  door: { x: 176, y: 245, w: 48, h: 79, arch: 13 },
};

/**
 * The cottage with its front door painted this color (content/front-door.ts), and whatever she's
 * put up on the front of it (content/cottage-trims.ts): the same cottage, sage green and plain as
 * ever unless she's painted it or dressed it.
 */
const paintedCottages = new Map<string, SpriteDef>();
export function cottageSprite(door: string, trims: Trims = {}): SpriteDef {
  const plainDoor = door.toLowerCase() === P.door.toLowerCase();
  const dressed = trimsKey(trims);
  if (plainDoor && !dressed) return COTTAGE_SPRITE;
  const key = `cottage${plainDoor ? "" : `-door-${door.replace("#", "")}`}${dressed ? `-t-${dressed}` : ""}`;
  let def = paintedCottages.get(key);
  if (!def) {
    const t = { ...trims };
    def = { ...COTTAGE_SPRITE, key, draw: (ctx) => drawCottage(ctx, door, t) };
    paintedCottages.set(key, def);
  }
  return def;
}

/** Where on the cottage's picture a tap counts as a tap on the cottage (its walls and its thatch, not the air round it). */
export const COTTAGE_FRONT = { x0: 32, x1: 368, y0: 28, y1: 340 } as const;

function drawCottage(ctx: Ctx, doorPaint: string, trims: Trims = {}) {
  const r = rng(4242);
  const L = 58; // facade left
  const R = 342; // facade right
  const top = 196; // where the walls meet the eaves
  const base = 330;
  shadow(ctx, 200, base + 4, 190, 20, 0.28);

  // Stone plinth.
  wash(ctx, rect(L - 6, base - 18, R - L + 12, 22, 6), P.stoneDeep, { alpha: 0.97, edge: 0.4, light: 0.2, box: [L - 6, base - 18, R - L + 12, 22] });

  // Walls: warm cream stone with faint courses.
  const walls = rect(L, top - 10, R - L, base - top - 6, 3);
  wash(ctx, walls, P.wall, { alpha: 0.98, edge: 0.35, soft: 1, light: 0.25, grainAmt: 0.26, box: [L, top, R - L, base - top] });
  ctx.save();
  ctx.clip(walls);
  for (let y = top; y < base; y += 12) {
    let x = L - between(r, 0, 20);
    while (x < R) {
      const w = between(r, 16, 30);
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = P.wallDeep;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, w - 2, 10, 3);
      ctx.stroke();
      x += w;
    }
  }
  // Shade under the eaves.
  const eave = ctx.createLinearGradient(0, top - 10, 0, top + 34);
  eave.addColorStop(0, "rgba(70,52,36,0.45)");
  eave.addColorStop(1, "rgba(70,52,36,0)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = eave;
  ctx.fillRect(L, top - 10, R - L, 44);
  ctx.restore();

  // Windows with window boxes.
  for (const wx of [92, 248]) drawWindow(ctx, r, wx, 236, 60, 52, true);

  // Door with its little hood.
  drawDoor(ctx, 200, base - 6, doorPaint);
  // (What she's put in the windows, on the door and around it.)
  drawWallTrims(ctx, trims);

  // Climbing rose up the left of the house, ivy on the right.
  drawClimbingRose(ctx, r, L + 8, base - 10, top + 4);
  drawIvy(ctx, r, R - 10, base - 8, top + 10);

  // Thatched roof.
  drawThatch(ctx, r, L, R, top);
  // (And along the eaves.)
  drawEavesTrims(ctx, trims);

  // Chimney on the right, poking through the thatch.
  const cx = 274;
  wash(ctx, rect(cx, 40, 34, 92, 3), P.stone, { alpha: 0.98, edge: 0.45, light: 0.35, grainAmt: 0.25, box: [cx, 40, 34, 92] });
  for (let y = 46; y < 128; y += 9) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = P.stoneDark;
    ctx.beginPath();
    ctx.moveTo(cx + 2, y);
    ctx.lineTo(cx + 32, y);
    ctx.stroke();
    ctx.restore();
  }
  wash(ctx, rect(cx - 3, 34, 40, 9, 2), P.stoneDeep, { alpha: 0.98, edge: 0.5, light: 0.3, box: [cx - 3, 34, 40, 9] });
  wash(ctx, rect(cx + 9, 20, 16, 16, 2), "#c0856a", { alpha: 0.98, edge: 0.5, light: 0.4, box: [cx + 9, 20, 16, 16] });
  // Thatch wrapping the foot of the chimney.
  wash(ctx, closedCurve([[cx - 8, 132], [cx - 2, 112], [cx + 17, 106], [cx + 36, 112], [cx + 42, 132], [cx + 17, 138]]), P.thatch, { alpha: 0.95, edge: 0.3, soft: 1, light: 0.3, box: [cx - 8, 104, 50, 36] });

  // Topiary in pots by the door.
  for (const tx of [156, 244]) {
    wash(ctx, poly([[tx - 9, base - 22], [tx + 9, base - 22], [tx + 7, base - 4], [tx - 7, base - 4]]), "#c27f5f", { alpha: 0.98, edge: 0.5, light: 0.4, box: [tx - 10, base - 24, 20, 22] });
    wash(ctx, blob(r, tx, base - 34, 13, 14, 0.08, 10), P.leafDeep, { alpha: 0.98, edge: 0.3, soft: 1, light: 0.5, box: [tx - 14, base - 50, 28, 30] });
    speckle(ctx, r, tx - 11, base - 46, 22, 22, 14, [P.leaf, P.leafDark, "#7aa166"], [0.8, 1.8], 0.7);
  }
  // (By the step.)
  drawStepTrims(ctx, trims);
}

function drawThatch(ctx: Ctx, r: () => number, L: number, R: number, top: number) {
  const mid = (L + R) / 2;
  const outline: [number, number][] = [
    [L - 26, top + 6],
    [L - 18, top - 20],
    [L + 8, top - 86],
    [L + 46, top - 140],
    [mid - 40, top - 168],
    [mid, top - 172],
    [mid + 40, top - 168],
    [R - 46, top - 140],
    [R - 8, top - 86],
    [R + 18, top - 20],
    [R + 26, top + 6],
    [mid, top + 12],
  ];
  const roof = closedCurve(outline);
  wash(ctx, roof, P.thatch, { alpha: 0.98, edge: 0.35, soft: 1.5, light: 0.45, grainAmt: 0.28, box: [L - 30, top - 180, R - L + 60, 200] });
  ctx.save();
  ctx.clip(roof);
  // Straw strokes following the slope.
  for (let i = 0; i < 420; i++) {
    const x = between(r, L - 30, R + 30);
    const y = between(r, top - 175, top + 10);
    const dir = x < mid ? -1 : 1;
    const len = between(r, 8, 18);
    ctx.globalAlpha = between(r, 0.18, 0.4);
    ctx.strokeStyle = pick(r, [P.thatchDeep, P.thatchDark, "#e2c58c", P.gold]);
    ctx.lineWidth = between(r, 0.6, 1.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * len * 0.5, y + len);
    ctx.stroke();
  }
  // Darker, layered underside at the eaves.
  const g = ctx.createLinearGradient(0, top - 30, 0, top + 12);
  g.addColorStop(0, "rgba(120,88,48,0)");
  g.addColorStop(1, "rgba(98,70,38,0.55)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(L - 30, top - 30, R - L + 60, 44);
  ctx.restore();
  // The scalloped ridge along the top.
  const ridge = new Path2D();
  for (let x = mid - 90; x < mid + 90; x += 18) {
    const yTop = top - 160 + Math.abs(x + 9 - mid) * 0.22;
    ridge.moveTo(x, yTop);
    ridge.quadraticCurveTo(x + 9, yTop + 12, x + 18, yTop);
  }
  line(ctx, ridge, P.thatchDark, 1.5, 0.5);
  // Her balcony, up in the thatch over the front door (where a little eyebrow window used to be).
  drawBalconyDormer(ctx, mid, top);
}

const BALCONY_IRON = "#2f3833";
const BALCONY_BRASS = "#c9a46a";

/**
 * Her balcony, seen from the garden (content/areas/balcony.ts): a dormer in the thatch over the
 * front door, with French doors in it, and a little balcony out in front of them on a stone ledge,
 * an iron railing round it hung with a box of flowers. (It has its own dice, so the rest of the
 * cottage looks just as it always has.)
 */
function drawBalconyDormer(ctx: Ctx, cx: number, top: number) {
  const r = rng(4545);
  const floor = top - 10;
  const doorW = 40;
  const doorH = 50;
  const doorTop = floor - doorH;
  const wallL = cx - 34;
  const wallR = cx + 34;
  const wallTop = doorTop - 16;
  // The dormer's walls, cream like the house's, with the shade under its little roof.
  wash(ctx, rect(wallL, wallTop, wallR - wallL, floor - wallTop, 2), P.wall, { alpha: 0.98, edge: 0.35, light: 0.25, grainAmt: 0.22, box: [wallL, wallTop, wallR - wallL, floor - wallTop] });
  const eave = ctx.createLinearGradient(0, wallTop, 0, wallTop + 22);
  eave.addColorStop(0, "rgba(70,52,36,0.42)");
  eave.addColorStop(1, "rgba(70,52,36,0)");
  ctx.save();
  ctx.fillStyle = eave;
  ctx.fillRect(wallL, wallTop, wallR - wallL, 22);
  ctx.restore();
  // The French doors: white frames, three panes in each over a panel, lace inside.
  const L = cx - doorW / 2;
  wash(ctx, rect(L - 4, doorTop - 4, doorW + 8, doorH + 4, 2), P.white, { alpha: 1, edge: 0.4, light: 0.2, box: [L - 4, doorTop - 4, doorW + 8, doorH + 4] });
  for (const side of [0, 1]) {
    const x = L + side * (doorW / 2);
    const w = doorW / 2;
    const gx = x + 3;
    const gy = doorTop + 3;
    const gw = w - 6;
    const gh = doorH - 17;
    const glass = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
    glass.addColorStop(0, "#d3e2e4");
    glass.addColorStop(0.55, "#9db5bb");
    glass.addColorStop(1, "#7d969e");
    ctx.fillStyle = glass;
    ctx.fillRect(gx, gy, gw, gh);
    wash(ctx, rect(gx, gy, gw, gh * 0.4, 1), "#f6ead2", { alpha: 0.34, edge: 0.1, soft: 1 });
    for (const k of [1, 2]) line(ctx, curve(gx, gy + (gh * k) / 3, gx + gw, gy + (gh * k) / 3, 0), "#f3efe6", 1.6, 1);
    line(ctx, curve(gx + 2, gy + gh * 0.3, gx + gw * 0.5, gy + 3, 0), "#ffffff", 1, 0.45);
    wash(ctx, rect(x + 3, doorTop + doorH - 12, w - 6, 8, 1), "#ebe4d6", { alpha: 1, edge: 0.3, light: 0.2 });
  }
  line(ctx, curve(cx, doorTop, cx, floor, 0), "#d7cfc0", 1, 0.9);
  for (const hx of [cx - 3, cx + 3]) wash(ctx, ellipse(hx, doorTop + doorH * 0.56, 1.2, 1.7), BALCONY_BRASS, { alpha: 1, edge: 0.3, light: 0.5 });
  // Its own little thatched roof, a gable over the doors.
  const cap = closedCurve([[cx - 50, wallTop + 10], [cx - 34, wallTop - 14], [cx, wallTop - 40], [cx + 34, wallTop - 14], [cx + 50, wallTop + 10], [cx, wallTop + 4]]);
  wash(ctx, cap, shade(P.thatch, 0.06), { alpha: 0.98, edge: 0.35, soft: 1, light: 0.4, grainAmt: 0.26, box: [cx - 52, wallTop - 42, 104, 56] });
  ctx.save();
  ctx.clip(cap);
  for (let i = 0; i < 110; i++) {
    const x = between(r, cx - 52, cx + 52);
    const y = between(r, wallTop - 42, wallTop + 12);
    const len = between(r, 6, 12);
    ctx.globalAlpha = between(r, 0.18, 0.4);
    ctx.strokeStyle = pick(r, [P.thatchDeep, P.thatchDark, "#e2c58c", P.gold]);
    ctx.lineWidth = between(r, 0.6, 1.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (x < cx ? -1 : 1) * len * 0.5, y + len);
    ctx.stroke();
  }
  const under = ctx.createLinearGradient(0, wallTop - 6, 0, wallTop + 12);
  under.addColorStop(0, "rgba(120,88,48,0)");
  under.addColorStop(1, "rgba(98,70,38,0.5)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = under;
  ctx.fillRect(cx - 52, wallTop - 6, 104, 18);
  ctx.restore();
  // The balcony's stone ledge, out over the thatch, with a scalloped white trim under it, and its shadow.
  shadow(ctx, cx, floor + 11, 58, 5, 0.3);
  for (let x = cx - 54; x < cx + 54; x += 9) wash(ctx, ellipse(x + 4.5, floor + 5, 4.6, 3.2), P.white, { alpha: 0.98, edge: 0.35, light: 0.2 });
  wash(ctx, rect(cx - 57, floor - 3, 114, 8, 2), P.stone, { alpha: 0.98, edge: 0.4, light: 0.35, grainAmt: 0.2, box: [cx - 57, floor - 3, 114, 8] });
  line(ctx, curve(cx - 56, floor - 2, cx + 56, floor - 2, 0), "#ffffff", 1, 0.35);
  // The railing: dark iron, close balusters, a band near the top, and brass knobs on the posts.
  const rail = floor - 22;
  line(ctx, curve(cx - 54, floor - 4, cx + 54, floor - 4, 0), BALCONY_IRON, 1.8, 1);
  for (let x = cx - 50; x <= cx + 50; x += 5) line(ctx, curve(x, rail + 1, x, floor - 4, 0), BALCONY_IRON, 0.9, 0.95);
  line(ctx, curve(cx - 54, rail + 6, cx + 54, rail + 6, 0), BALCONY_IRON, 0.8, 0.9);
  wash(ctx, rect(cx - 56, rail - 2, 112, 3.4, 1.5), BALCONY_IRON, { alpha: 1, edge: 0.4, light: 0.35 });
  for (const px of [cx - 54, cx, cx + 54]) {
    wash(ctx, rect(px - 1.7, rail - 3, 3.4, floor - rail, 1), BALCONY_IRON, { alpha: 1, edge: 0.4, light: 0.35 });
    wash(ctx, ellipse(px, rail - 4.4, 2.2, 2.2), BALCONY_BRASS, { alpha: 1, edge: 0.3, light: 0.5 });
  }
  // A box of flowers hung on the front of the railing, trailing over.
  const by = rail + 8;
  for (const [x0, x1] of [[cx - 48, cx - 6], [cx + 6, cx + 48]] as const) {
    wash(ctx, rect(x0, by, x1 - x0, 8, 2), P.wood, { alpha: 0.98, edge: 0.5, light: 0.3, box: [x0, by, x1 - x0, 8] });
    for (let i = 0; i < 9; i++) wash(ctx, blob(r, between(r, x0 + 2, x1 - 2), by - 1 + r() * 3, 3.6, 3.2, 0.2, 7), pick(r, [P.leafDeep, P.leaf]), { alpha: 0.9, edge: 0.2, soft: 0.5 });
    for (let i = 0; i < 7; i++) {
      const fx = between(r, x0 + 2, x1 - 2);
      const fy = by - 3 + r() * 4;
      const c = pick(r, [P.rose, P.coral, P.blush, P.white]);
      for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 2, 1.3, (k / 5) * 6.28), c, { alpha: 0.95, edge: 0.3, soft: 0 });
    }
    for (let i = 0; i < 3; i++) {
      const sx = between(r, x0 + 3, x1 - 3);
      line(ctx, curve(sx, by + 6, sx + between(r, -4, 4), by + 17, 2), P.leafDeep, 1, 0.7);
    }
  }
}

function drawWindow(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number, box: boolean) {
  // Frame and glass.
  wash(ctx, rect(x - 4, y - 4, w + 8, h + 8, 3), P.white, { alpha: 0.98, edge: 0.4, light: 0.2, box: [x - 4, y - 4, w + 8, h + 8] });
  const glass = ctx.createLinearGradient(x, y, x + w, y + h);
  glass.addColorStop(0, "#c9dbe0");
  glass.addColorStop(0.5, "#8fa9b3");
  glass.addColorStop(1, "#6f8a96");
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
  // Lace curtain hints and a warm glow.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.5, x + 3, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.moveTo(x + w, y);
  ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.5, x + w - 3, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, y + 3);
  ctx.lineTo(x + w * 0.1, y + h * 0.4);
  ctx.stroke();
  ctx.restore();
  // Glazing bars.
  ctx.fillStyle = P.white;
  ctx.fillRect(x + w / 2 - 1.5, y, 3, h);
  ctx.fillRect(x, y + h / 2 - 1.5, w, 3);
  if (!box) return;
  // Window box with trailing flowers.
  const by = y + h + 6;
  wash(ctx, rect(x - 8, by, w + 16, 13, 2), P.wood, { alpha: 0.98, edge: 0.5, light: 0.3, box: [x - 8, by, w + 16, 13] });
  for (let i = 0; i < 16; i++) {
    const fx = x - 6 + r() * (w + 12);
    const fy = by - 2 + r() * 6;
    wash(ctx, blob(r, fx, fy, 4.5, 4, 0.2, 7), pick(r, [P.leafDeep, P.leaf]), { alpha: 0.9, edge: 0.2, soft: 0.5 });
  }
  for (let i = 0; i < 12; i++) {
    const fx = x - 4 + r() * (w + 8);
    const fy = by - 4 + r() * 6;
    const c = pick(r, [P.rose, P.coral, P.blush, P.white]);
    for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 2.6, 1.6, (k / 5) * 6.28), c, { alpha: 0.95, edge: 0.3, soft: 0 });
  }
  // Trailing stems over the front.
  for (let i = 0; i < 6; i++) {
    const sx = x - 4 + r() * (w + 8);
    line(ctx, curve(sx, by + 10, sx + between(r, -6, 6), by + 26, 3), P.leafDeep, 1.2, 0.7);
  }
}

function drawDoor(ctx: Ctx, cx: number, bottom: number, paint: string) {
  const w = 48;
  const h = 84;
  const x = cx - w / 2;
  const y = bottom - h;
  // Door step.
  wash(ctx, rect(cx - 34, bottom - 2, 68, 9, 3), P.stone, { alpha: 0.98, edge: 0.45, light: 0.3, box: [cx - 34, bottom - 2, 68, 9] });
  // Stone surround with an arched top.
  const surround = new Path2D();
  surround.moveTo(x - 7, bottom);
  surround.lineTo(x - 7, y + 18);
  surround.quadraticCurveTo(cx, y - 18, x + w + 7, y + 18);
  surround.lineTo(x + w + 7, bottom);
  surround.closePath();
  wash(ctx, surround, P.stoneDeep, { alpha: 0.98, edge: 0.4, light: 0.25, box: [x - 8, y - 18, w + 16, h + 18] });
  const door = new Path2D();
  door.moveTo(x, bottom);
  door.lineTo(x, y + 18);
  door.quadraticCurveTo(cx, y - 8, x + w, y + 18);
  door.lineTo(x + w, bottom);
  door.closePath();
  wash(ctx, door, paint, { alpha: 0.99, edge: 0.45, light: 0.35, grainAmt: 0.25, box: [x, y - 8, w, h + 8] });
  // Planks, a little window, the knob.
  ctx.save();
  ctx.clip(door);
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = shade(paint, -0.4);
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 4) * i, y);
    ctx.lineTo(x + (w / 4) * i, bottom);
    ctx.stroke();
  }
  ctx.restore();
  wash(ctx, ellipse(cx, y + 18, 9, 8), "#a8c2c8", { alpha: 0.95, edge: 0.5, light: 0.3 });
  ctx.fillStyle = P.goldDeep;
  ctx.beginPath();
  ctx.arc(x + w - 9, y + h * 0.58, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // A little thatched hood over the door.
  wash(ctx, closedCurve([[cx - 44, y + 2], [cx - 30, y - 20], [cx, y - 30], [cx + 30, y - 20], [cx + 44, y + 2], [cx, y - 4]]), P.thatch, { alpha: 0.97, edge: 0.35, soft: 1, light: 0.35, box: [cx - 46, y - 32, 92, 36] });
}

function drawClimbingRose(ctx: Ctx, r: () => number, x: number, bottom: number, top: number) {
  for (let i = 0; i < 5; i++) line(ctx, curve(x + between(r, -4, 10), bottom, x + between(r, 0, 40), top + between(r, 0, 30), between(r, -12, 12)), P.woodDeep, 1.4, 0.6);
  for (let i = 0; i < 70; i++) {
    const lx = x + between(r, -6, 46) * (0.4 + 0.6 * r());
    const ly = between(r, top, bottom);
    wash(ctx, leaf(lx, ly, between(r, 4, 7), 2.2, r() * 6.28), pick(r, [P.leafDeep, P.leaf, P.leafDark]), { alpha: 0.9, edge: 0.25, soft: 0, grainAmt: 0 });
  }
  for (let i = 0; i < 18; i++) {
    const fx = x + between(r, -2, 44) * (0.3 + 0.7 * r());
    const fy = between(r, top + 4, bottom - 20);
    drawRoseHead(ctx, r, fx, fy, between(r, 3.2, 4.6), pick(r, [P.rose, P.roseDeep, P.blush]));
  }
}

export function drawRoseHead(ctx: Ctx, r: () => number, x: number, y: number, s: number, col: string) {
  wash(ctx, blob(r, x, y, s, s * 0.9, 0.15, 8), col, { alpha: 0.97, edge: 0.45, soft: 0.4, light: 0.3, box: [x - s, y - s, s * 2, s * 2] });
  line(ctx, curve(x - s * 0.5, y, x + s * 0.4, y - s * 0.2, s * 0.4), shade(col, -0.35), 0.7, 0.7);
  line(ctx, curve(x - s * 0.2, y + s * 0.35, x + s * 0.5, y + s * 0.2, -s * 0.3), shade(col, -0.3), 0.6, 0.6);
}

function drawIvy(ctx: Ctx, r: () => number, x: number, bottom: number, top: number) {
  for (let i = 0; i < 3; i++) line(ctx, curve(x, bottom, x - between(r, 10, 30), top, between(r, -10, 10)), P.woodDeep, 1, 0.5);
  for (let i = 0; i < 46; i++) {
    const lx = x - between(r, 0, 34) * r();
    const ly = between(r, top, bottom);
    const s = between(r, 3, 5);
    const p = new Path2D();
    p.moveTo(lx, ly + s);
    p.lineTo(lx - s, ly - s * 0.2);
    p.lineTo(lx - s * 0.3, ly - s * 0.4);
    p.lineTo(lx, ly - s);
    p.lineTo(lx + s * 0.3, ly - s * 0.4);
    p.lineTo(lx + s, ly - s * 0.2);
    p.closePath();
    wash(ctx, p, pick(r, [P.leafDark, P.leafDeep, "#4f7247"]), { alpha: 0.9, edge: 0.3, soft: 0, grainAmt: 0 });
  }
}

/** Chimney smoke comes out here (sprite-local → world offset from the cottage anchor). */
export const CHIMNEY_OFFSET = { x: 291 - 200, y: 20 - 336 };

// ---------------------------------------------------------------------------
// The fountain (sprite for the stone; the water is drawn live while it flows)

export const FOUNTAIN_W = 200;
export const FOUNTAIN_H = 200;
export const FOUNTAIN_AX = 100;
export const FOUNTAIN_AY = 162;
/** Key points, relative to the anchor. */
export const FOUNTAIN_PTS = { basin: { x: 0, y: -20, rx: 76, ry: 25 }, bowl: { x: 0, y: -92, rx: 28, ry: 9 }, spout: { x: 0, y: -120 } };

/** Each style of fountain, and where its water comes from and falls (relative to the anchor). */
export function fountainPts(style: FountainStyle) {
  return FOUNTAIN_STYLES[style]?.pts ?? FOUNTAIN_PTS;
}
/** Other areas register their own fountains (they're painted in the area's own module). */
export const FOUNTAIN_STYLES: Partial<Record<FountainStyle, { sprite: (restored: boolean) => SpriteDef; pts: typeof FOUNTAIN_PTS }>> = {};

export function fountainSprite(restored: boolean, style: FountainStyle = "cottage"): SpriteDef {
  const custom = style === "cottage" ? undefined : FOUNTAIN_STYLES[style];
  if (custom) return custom.sprite(restored);
  return {
    key: `fountain-${restored ? "flowing" : "dry"}`,
    w: FOUNTAIN_W,
    h: FOUNTAIN_H,
    ax: FOUNTAIN_AX,
    ay: FOUNTAIN_AY,
    draw: (ctx) => drawFountain(ctx, restored),
  };
}

function drawFountain(ctx: Ctx, restored: boolean) {
  const r = rng(808);
  const cx = FOUNTAIN_AX;
  const by = FOUNTAIN_AY;
  const { basin, bowl } = FOUNTAIN_PTS;
  shadow(ctx, cx, by + 6, 92, 22, 0.3);
  // Basin wall (a short stone cylinder).
  const rimY = by + basin.y;
  const wall = new Path2D();
  wall.ellipse(cx, rimY, basin.rx + 6, basin.ry + 3, 0, 0, Math.PI);
  wall.lineTo(cx - basin.rx - 6, rimY + 22);
  wall.ellipse(cx, rimY + 22, basin.rx + 6, basin.ry + 3, 0, Math.PI, 0, true);
  wall.closePath();
  const wallFill = new Path2D();
  wallFill.rect(cx - basin.rx - 6, rimY, (basin.rx + 6) * 2, 22);
  wallFill.addPath(ellipse(cx, rimY + 22, basin.rx + 6, basin.ry + 3));
  wash(ctx, wallFill, P.stoneDeep, { alpha: 0.98, edge: 0.4, light: 0.35, grainAmt: 0.3, box: [cx - 90, rimY - 10, 180, 60] });
  // Stone blocks on the wall.
  ctx.save();
  ctx.clip(wallFill);
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = P.stoneDark;
  for (let i = -5; i <= 5; i++) {
    const x = cx + i * 15;
    ctx.beginPath();
    ctx.moveTo(x, rimY + 4);
    ctx.lineTo(x, rimY + 40);
    ctx.stroke();
  }
  ctx.restore();
  // Rim.
  wash(ctx, ellipse(cx, rimY, basin.rx + 6, basin.ry + 3), P.stone, { alpha: 0.99, edge: 0.45, light: 0.35, grainAmt: 0.25, box: [cx - 90, rimY - 30, 180, 60] });
  // Inside: water, or a dry mossy floor with fallen leaves.
  const inside = ellipse(cx, rimY + 1, basin.rx - 2, basin.ry - 3);
  if (restored) {
    const g = ctx.createRadialGradient(cx - 10, rimY - 4, 4, cx, rimY, basin.rx);
    g.addColorStop(0, "#6f9fae");
    g.addColorStop(1, "#a8ccd3");
    ctx.fillStyle = g;
    ctx.fill(inside);
    wash(ctx, inside, P.water, { alpha: 0.25, edge: 0.4, soft: 0 });
  } else {
    wash(ctx, inside, "#a59d86", { alpha: 0.98, edge: 0.3, light: 0.2, grainAmt: 0.3, box: [cx - 80, rimY - 25, 160, 50] });
    speckle(ctx, r, cx - 60, rimY - 14, 120, 28, 40, [P.moss, "#8a9a5a", P.stoneDark], [1, 3], 0.6);
    for (let i = 0; i < 9; i++) {
      const lx = cx + between(r, -55, 55);
      const ly = rimY + between(r, -12, 12);
      wash(ctx, leaf(lx, ly, between(r, 5, 8), 2.6, r() * 6.28), pick(r, ["#c49a5a", "#b07a48", "#d1b06e"]), { alpha: 0.95, edge: 0.4, soft: 0 });
    }
  }
  // Pedestal and upper bowl.
  const colTop = by + bowl.y;
  const column = new Path2D();
  column.moveTo(cx - 9, rimY + 2);
  column.quadraticCurveTo(cx - 6, (rimY + colTop) / 2, cx - 12, colTop + 6);
  column.lineTo(cx + 12, colTop + 6);
  column.quadraticCurveTo(cx + 6, (rimY + colTop) / 2, cx + 9, rimY + 2);
  column.closePath();
  wash(ctx, column, P.stone, { alpha: 0.99, edge: 0.45, light: 0.45, grainAmt: 0.25, box: [cx - 14, colTop, 28, rimY - colTop] });
  const bowlUnder = new Path2D();
  bowlUnder.ellipse(cx, colTop, bowl.rx, bowl.ry, 0, 0, Math.PI);
  bowlUnder.quadraticCurveTo(cx, colTop + 22, cx + bowl.rx, colTop);
  bowlUnder.closePath();
  wash(ctx, bowlUnder, P.stoneDeep, { alpha: 0.99, edge: 0.45, light: 0.3, box: [cx - 30, colTop - 10, 60, 34] });
  wash(ctx, ellipse(cx, colTop, bowl.rx, bowl.ry), P.stone, { alpha: 0.99, edge: 0.45, light: 0.35, box: [cx - 30, colTop - 10, 60, 20] });
  wash(ctx, ellipse(cx, colTop + 1, bowl.rx - 4, bowl.ry - 3), restored ? "#8fbcc6" : "#a59d86", { alpha: 0.98, edge: 0.3, soft: 0 });
  // Finial.
  wash(ctx, rect(cx - 4, colTop - 22, 8, 22, 2), P.stone, { alpha: 0.99, edge: 0.45, light: 0.4, box: [cx - 5, colTop - 24, 10, 24] });
  wash(ctx, blob(r, cx, colTop - 28, 7, 8, 0.05, 9), P.stone, { alpha: 0.99, edge: 0.5, light: 0.5, box: [cx - 8, colTop - 36, 16, 16] });
  // Moss and age.
  speckle(ctx, r, cx - 80, rimY - 6, 160, 30, restored ? 18 : 40, [P.moss, "#8aa060"], [1, 2.6], 0.55);
  if (!restored) {
    // A crack, and ivy creeping up the pedestal.
    line(ctx, curve(cx + 30, rimY + 6, cx + 40, rimY + 26, 3), P.stoneDark, 0.8, 0.6);
    for (let i = 0; i < 14; i++) wash(ctx, leaf(cx + between(r, -10, 10), between(r, colTop, rimY), 5, 2.2, r() * 6.28), P.leafDeep, { alpha: 0.85, edge: 0.3, soft: 0 });
  }
}

// ---------------------------------------------------------------------------
// Trees

/** A tree, in this month's look (without a look: high summer, as it always was). */
export function treeSprite(kind: TreeKind, look?: SeasonLook): SpriteDef {
  const more = kind === "apple" || kind === "oak" || kind === "willow" ? null : moreTreeSprite(kind, look);
  if (more) return more;
  // (Tall enough below the trunk for the whole of its shadow, or the shadow's cut off in a straight line.)
  const size = kind === "oak" ? { w: 230, h: 264, ax: 115, ay: 236 } : kind === "willow" ? { w: 210, h: 242, ax: 105, ay: 218 } : { w: 190, h: 222, ax: 95, ay: 198 };
  return { key: `tree-${kind}${look ? `-${look.key}` : ""}`, ...size, snow: 2.2, draw: (ctx) => drawTree(ctx, kind, size.ax, size.ay, look) };
}

function drawTree(ctx: Ctx, kind: TreeKind, ax: number, ay: number, look?: SeasonLook) {
  const r = rng(hash(kind.length, 17));
  const isOak = kind === "oak";
  const isWillow = kind === "willow";
  shadow(ctx, ax + 8, ay, isOak ? 92 : 74, isOak ? 26 : 22, 0.3);
  // Trunk with a couple of branches.
  const trunkTop = ay - (isOak ? 110 : isWillow ? 120 : 92);
  const trunk = new Path2D();
  trunk.moveTo(ax - 13, ay);
  trunk.quadraticCurveTo(ax - 6, ay - 40, ax - 9, trunkTop);
  trunk.lineTo(ax + 9, trunkTop);
  trunk.quadraticCurveTo(ax + 6, ay - 40, ax + 15, ay);
  trunk.quadraticCurveTo(ax, ay + 4, ax - 13, ay);
  wash(ctx, trunk, P.woodDeep, { alpha: 0.99, edge: 0.45, light: 0.35, grainAmt: 0.35, box: [ax - 16, trunkTop, 32, ay - trunkTop + 4] });
  for (let i = 0; i < 6; i++) line(ctx, curve(ax + between(r, -7, 7), ay - 4, ax + between(r, -7, 7), trunkTop + 10, between(r, -3, 3)), P.woodDark, 0.8, 0.35);
  line(ctx, curve(ax - 4, trunkTop + 30, ax - 40, trunkTop - 6, 8), P.woodDeep, 6, 0.95);
  line(ctx, curve(ax + 4, trunkTop + 24, ax + 42, trunkTop - 10, -8), P.woodDeep, 5, 0.95);

  const cy = trunkTop - (isOak ? 40 : 30);
  // How much leaf the tree has this month, and in what colours.
  const L = look ? look.leaf : 1;
  if (isWillow) {
    const dome = crownColours(["#9fb36d", "#b5c47e", "#8aa462"], [], look, "gold").lit;
    const strand = crownColours(["#9fb36d", "#b5c47e", "#7f9a56", "#c3cf8e"], [], look, "gold").lit;
    if (L < 0.6) bareBranches(ctx, rng(hash(kind.length, 31)), ax, trunkTop + 6, 100, P.woodDeep, 5, 0.6);
    // A soft dome, then long trailing strands (bare golden withies in winter).
    for (let i = 0; i < Math.round(7 * L); i++) {
      const bx = ax + between(r, -60, 60);
      const byy = cy + between(r, -46, 10);
      wash(ctx, blob(r, bx, byy, between(r, 30, 46), between(r, 24, 34), 0.18, 10), pick(r, dome), { alpha: 0.92, edge: 0.25, soft: 2, light: 0.4, grainAmt: 0.2, box: [bx - 50, byy - 40, 100, 80] });
    }
    for (let i = 0; i < 70; i++) {
      const sx = ax + between(r, -86, 86);
      const sy = cy + between(r, -40, 10);
      const len = between(r, 40, 110);
      const col = L < 0.2 ? pick(r, ["#b59b5a", "#a88d4e", "#c4ab6a", "#9c844a"]) : pick(r, strand);
      line(ctx, curve(sx, sy, sx + between(r, -6, 6), Math.min(ay - 6, sy + len), between(r, -6, 6)), col, between(r, 1, 2.2) * (L < 0.2 ? 0.7 : 1), 0.75);
      for (let k = 0; k < Math.round(4 * L); k++) {
        const t = r();
        wash(ctx, leaf(sx + between(r, -2, 2), sy + len * t, 5, 1.6, Math.PI + between(r, -0.3, 0.3)), col, { alpha: 0.8, edge: 0.15, soft: 0, grainAmt: 0 });
      }
    }
    return;
  }
  // Round canopy: overlapping washes, lit from the top left.
  const R = isOak ? 82 : 66;
  const blobs = isOak ? 11 : 9;
  const big = crownColours([P.leaf, "#93b277", P.sage], [P.leafDeep, P.leaf, "#5f8752", P.hedge], look, "warm");
  const small = crownColours(["#a9c48a", "#b9cf98", P.leaf], [P.leafDeep, P.leafDark, "#6a8f5c"], look, "warm");
  // Bare (or nearly bare) months: the branches show.
  if (L < 0.65) bareBranches(ctx, rng(hash(kind.length, 37)), ax, trunkTop + 8, R * 1.3, P.woodDeep, isOak ? 7 : 6);
  for (let i = 0; i < Math.round(blobs * L); i++) {
    const a = (i / blobs) * Math.PI * 2 + r();
    const d = between(r, 0.25, 0.62) * R;
    const bx = ax + Math.cos(a) * d * 1.1;
    const byy = cy + Math.sin(a) * d * 0.78;
    const col = byy < cy - 10 && bx < ax ? pick(r, big.lit) : pick(r, big.dark);
    wash(ctx, blob(r, bx, byy, between(r, 32, 46) * (isOak ? 1.15 : 1), between(r, 26, 38), 0.16, 10), col, { alpha: 0.94, edge: 0.28, soft: 2.2, light: 0.45, grainAmt: 0.22, box: [bx - 60, byy - 60, 120, 120] });
  }
  // Leaf texture and dappled light.
  for (let i = 0; i < Math.round(130 * L); i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * R;
    const lx = ax + Math.cos(a) * d * 1.08;
    const ly = cy + Math.sin(a) * d * 0.8;
    const lit = lx < ax && ly < cy;
    wash(ctx, leaf(lx, ly, between(r, 4, 7), 2.2, r() * 6.28), lit ? pick(r, small.lit) : pick(r, small.dark), { alpha: 0.8, edge: 0.15, soft: 0, grainAmt: 0 });
  }
  if (L > 0.3) glaze(ctx, ellipse(ax + R * 0.35, cy + R * 0.4, R * 0.7, R * 0.4), P.leafDark, 0.18);
  if (kind === "apple" && look) {
    // Blossom in spring; red apples the rest of the year (a few left on the bare branches in winter).
    if (look.blossom > 0) blossomOver(ctx, rng(hash(kind.length, 41)), ax, cy, R, 0.75, Math.round(80 * look.blossom), [P.blush, "#fbeaea", P.white, "#f6d6dc"]);
    if (look.fruit) redApples(ctx, r, ax, cy, R, L < 0.65);
  } else if (kind === "apple") {
    redApples(ctx, r, ax, cy, R, false);
    for (let i = 0; i < 10; i++) {
      const fx = ax + between(r, -R, R);
      const fy = cy + between(r, -R * 0.6, R * 0.5);
      for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 2.6, 1.6, (k / 5) * 6.28), P.blush, { alpha: 0.9, edge: 0.2, soft: 0 });
    }
  }
}

/** The reds of a ripe apple. */
export const APPLE_REDS = ["#c62f2a", "#b8262a", "#d33a2e", "#a92527"] as const;

/** Red apples on an apple tree, each on its stalk with a light on it (fewer, close in by the branches, once the leaves are down). */
function redApples(ctx: Ctx, r: () => number, ax: number, cy: number, R: number, bare: boolean) {
  for (let i = 0; i < (bare ? 9 : 16); i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * R * (bare ? 0.6 : 0.85);
    const fx = ax + Math.cos(a) * d;
    const fy = cy + Math.sin(a) * d * 0.75;
    line(ctx, curve(fx, fy - 3.4, fx + 0.8, fy - 6.2, 0), P.woodDark, 0.9, 0.9);
    wash(ctx, ellipse(fx, fy, 4.4, 4.2), pick(r, APPLE_REDS), { alpha: 0.98, edge: 0.45, light: 0.45, soft: 0.3, box: [fx - 5, fy - 5, 10, 10] });
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(fx - 1.4, fy - 1.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// The garden gate, set into the hedge (shut until the south path is cleared)

function gatePillars(ctx: Ctx, r: () => number) {
  for (const px of [12, 128]) {
    wash(ctx, rect(px - 11, 26, 22, 80, 2), P.stone, { alpha: 0.99, edge: 0.45, light: 0.4, grainAmt: 0.3, box: [px - 12, 26, 24, 80] });
    wash(ctx, rect(px - 14, 22, 28, 8, 2), P.stoneDeep, { alpha: 0.99, edge: 0.45, light: 0.3, box: [px - 14, 22, 28, 8] });
    wash(ctx, blob(r, px, 13, 9, 9, 0.05, 9), P.stone, { alpha: 0.99, edge: 0.45, light: 0.55, box: [px - 10, 4, 20, 20] });
    speckle(ctx, r, px - 10, 28, 20, 70, 16, [P.moss, "#8ba364"], [1, 2.2], 0.6);
  }
}

function gateRose(ctx: Ctx, r: () => number) {
  // A rambling rose over the left pillar.
  for (let i = 0; i < 26; i++) wash(ctx, leaf(between(r, 2, 34), between(r, 8, 70), 5, 2.2, r() * 6.28), pick(r, [P.leafDeep, P.leaf]), { alpha: 0.9, edge: 0.25, soft: 0 });
  for (let i = 0; i < 6; i++) drawRoseHead(ctx, r, between(r, 4, 32), between(r, 10, 60), 3.6, pick(r, [P.rose, P.blush]));
}

export function gateSprite(open: boolean): SpriteDef {
  return {
    key: open ? "gate-open" : "gate",
    w: 140,
    h: 120,
    ax: 70,
    ay: 106,
    draw: (ctx) => {
      const r = rng(515);
      shadow(ctx, 70, 104, 64, 10, 0.25);
      if (!open) {
        gatePillars(ctx, r);
        // The gate: an arched top rail and pickets.
        const top = (x: number) => 46 - Math.sin(((x - 22) / 96) * Math.PI) * 16;
        for (let x = 26; x <= 114; x += 9) {
          const p = new Path2D();
          p.roundRect(x - 3, top(x), 6, 100 - top(x), 2);
          wash(ctx, p, P.white, { alpha: 0.98, edge: 0.4, light: 0.2, box: [x - 3, top(x), 6, 100 - top(x)] });
        }
        for (const y of [58, 88]) wash(ctx, rect(22, y, 96, 6, 2), "#efe9de", { alpha: 0.98, edge: 0.45, box: [22, y, 96, 6] });
        gateRose(ctx, r);
        return;
      }
      // Open: the two halves swung back against the hedge, seen almost edge-on.
      for (const side of [-1, 1]) {
        const hx = side < 0 ? 24 : 116;
        for (let k = 0; k < 6; k++) {
          const x = hx + side * k * 2.6;
          const t = 50 - Math.sin((k / 5) * Math.PI) * 6;
          const p = new Path2D();
          p.roundRect(x - 1.6, t, 3.2, 100 - t, 1.5);
          wash(ctx, p, shade(P.white, -0.04 * k), { alpha: 0.98, edge: 0.4, box: [x - 2, t, 4, 100 - t] });
        }
        for (const y of [60, 88]) line(ctx, curve(hx, y, hx + side * 15, y + 3, 0), "#e6dfd2", 3.2, 0.95);
      }
      gatePillars(ctx, r);
      gateRose(ctx, r);
    },
  };
}
export const GATE_SPRITE = gateSprite(false);

// ---------------------------------------------------------------------------
// A doorway in a side wall: two stone posts and an ivy arch; a wooden gate, shut or open

export function wallDoorSprite(side: "east" | "west", open: boolean): SpriteDef {
  const W = 96;
  const H = 176;
  return {
    key: `walldoor-${side}-${open ? "open" : "shut"}`,
    w: W,
    h: H,
    ax: W / 2,
    ay: H - 10,
    draw: (ctx) => {
      const r = rng(side === "east" ? 616 : 617);
      const cx = W / 2;
      const y1 = H - 10; // the bottom of the opening
      const y0 = y1 - 88; // the top of the opening (two tiles)
      const tall = 50;
      const inward = side === "east" ? -1 : 1; // towards the garden
      shadow(ctx, cx + inward * 6, y1, 30, 7, 0.22);
      // The gate: a white picket panel across the opening, seen at an angle; or swung open into the garden.
      const panel = (from: number, to: number, swing: number) => {
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          const by = from + (to - from) * t;
          const bx = cx + swing * t;
          const top = by - 34 + Math.sin(t * Math.PI) * -4;
          line(ctx, curve(bx, by, bx, top, 0), "#e9e3d6", 3.4, 1);
          line(ctx, curve(bx, by, bx, top, 0), P.white, 2.2, 1);
        }
        for (const h of [10, 26]) line(ctx, curve(cx, from - h, cx + swing, to - h, 0), "#e6dfd2", 2.6, 0.95);
      };
      if (!open) panel(y0 + 10, y1 - 8, inward * 10);
      else panel(y0 + 10, y0 + 40, inward * 26);
      // Stone gateposts with ball finials.
      for (const py of [y0 + 4, y1 - 2]) {
        wash(ctx, rect(cx - 11, py - tall, 22, tall, 3), P.stone, { alpha: 0.99, edge: 0.45, light: 0.4, grainAmt: 0.3, box: [cx - 12, py - tall, 24, tall] });
        wash(ctx, rect(cx - 14, py - tall - 4, 28, 7, 2), P.stoneDeep, { alpha: 0.99, edge: 0.45, light: 0.3, box: [cx - 14, py - tall - 4, 28, 7] });
        wash(ctx, blob(r, cx, py - tall - 12, 8, 8, 0.05, 9), P.stone, { alpha: 0.99, edge: 0.45, light: 0.55, box: [cx - 9, py - tall - 21, 18, 18] });
        speckle(ctx, r, cx - 10, py - tall + 4, 20, tall - 8, 12, [P.moss, "#8ba364"], [1, 2], 0.6);
      }
      // A rose arbour from post to post, spilling over on both sides.
      const beamTop = y0 + 4 - tall - 8;
      const beamBot = y1 - 2 - tall - 8;
      line(ctx, curve(cx, beamTop, cx, beamBot, 0), P.woodDeep, 6, 0.95);
      for (let i = 0; i < 60; i++) {
        const t = r();
        const ly = beamTop + (beamBot - beamTop) * t + between(r, -6, 6);
        const lx = cx + between(r, -20, 20) * (0.6 + Math.sin(t * Math.PI) * 0.6);
        wash(ctx, leaf(lx, ly, between(r, 4, 6.5), 2.4, r() * 6.28), pick(r, [P.leafDeep, P.leaf, "#6d9161"]), { alpha: 0.92, edge: 0.25, soft: 0 });
      }
      for (let i = 0; i < 12; i++) {
        const t = r();
        drawRoseHead(ctx, r, cx + between(r, -18, 18), beamTop + (beamBot - beamTop) * t + between(r, -4, 10), between(r, 3.2, 4.2), pick(r, [P.rose, P.blush, "#f6efe2"]));
      }
      // Trailing stems hanging down at the sides.
      for (let i = 0; i < 6; i++) {
        const sx = cx + (i % 2 ? 1 : -1) * between(r, 14, 22);
        const sy = beamTop + between(r, 10, beamBot - beamTop);
        line(ctx, curve(sx, sy, sx + between(r, -3, 3), sy + between(r, 16, 30), 2), P.leafDeep, 1, 0.7);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// The moon gate: a round opening in the hedge, and through it, a glimpse of night

export const MOON_GATE_SPRITE: SpriteDef = {
  key: "moongate",
  w: 150,
  h: 160,
  ax: 75,
  ay: 146,
  draw: (ctx) => {
    const r = rng(1717);
    const cx = 75;
    const cy = 86;
    const R = 50;
    shadow(ctx, cx, 146, 56, 8, 0.25);
    // The night beyond.
    const sky = ctx.createLinearGradient(0, cy - R, 0, cy + R);
    sky.addColorStop(0, "#2c3560");
    sky.addColorStop(1, "#4a5a86");
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 6, 0, Math.PI * 2);
    ctx.fillStyle = sky;
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 24; i++) {
      const sx = cx + between(r, -R, R);
      const sy = cy + between(r, -R, R * 0.4);
      ctx.fillStyle = `rgba(255,250,230,${between(r, 0.4, 0.95)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, between(r, 0.5, 1.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(250,246,226,0.95)";
    ctx.beginPath();
    ctx.arc(cx + 18, cy - 22, 8, 0, Math.PI * 2);
    ctx.fill();
    // Dark lawn and silhouetted hedges far off.
    wash(ctx, ellipse(cx, cy + R * 0.75, R * 1.2, R * 0.5), "#2f4a45", { alpha: 0.95, edge: 0, soft: 3 });
    ctx.restore();
    // The stone ring.
    const ring = new Path2D();
    ring.arc(cx, cy, R + 9, 0, Math.PI * 2);
    ring.arc(cx, cy, R - 6, 0, Math.PI * 2, true);
    wash(ctx, ring, P.stone, { alpha: 0.99, edge: 0.45, light: 0.45, grainAmt: 0.3, box: [cx - R - 10, cy - R - 10, R * 2 + 20, R * 2 + 20] });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      line(ctx, curve(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6), cx + Math.cos(a) * (R + 9), cy + Math.sin(a) * (R + 9), 0), P.stoneDark, 0.8, 0.35);
    }
    speckle(ctx, r, cx - R, cy - R, R * 2, R * 2, 30, [P.moss, "#8ba364"], [1, 2.4], 0.5);
    // White climbing roses and jasmine around it.
    for (let i = 0; i < 40; i++) {
      const a = between(r, Math.PI * 0.85, Math.PI * 2.15);
      const d = R + between(r, 4, 16);
      wash(ctx, leaf(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 5, 2.2, r() * 6.28), pick(r, [P.leafDeep, P.leaf]), { alpha: 0.9, edge: 0.25, soft: 0 });
    }
    for (let i = 0; i < 9; i++) {
      const a = between(r, Math.PI * 0.9, Math.PI * 2.1);
      const d = R + between(r, 6, 14);
      drawRoseHead(ctx, r, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3.4, pick(r, [P.white, "#f6efe2", P.blush]));
    }
  },
};

// ---------------------------------------------------------------------------
// Brambles (one sprite per tile, a few variations)

export function brambleSprite(variant: number): SpriteDef {
  return {
    key: `bramble-${variant}`,
    w: 64,
    h: 62,
    ax: 32,
    ay: 50,
    draw: (ctx) => {
      const r = rng(9000 + variant * 31);
      shadow(ctx, 32, 48, 28, 8, 0.25);
      // Arching thorny canes.
      for (let i = 0; i < 9; i++) {
        const x0 = between(r, 6, 58);
        const x1 = between(r, 4, 60);
        const cane = curve(x0, 50, x1, between(r, 14, 34), between(r, -14, 14));
        line(ctx, cane, pick(r, ["#7a4a3e", "#8c5a44", "#6b4436"]), between(r, 1.4, 2.2), 0.9);
      }
      // Dark, toothy leaves.
      for (let i = 0; i < 34; i++) {
        const lx = between(r, 4, 60);
        const ly = between(r, 14, 50);
        wash(ctx, leaf(lx, ly, between(r, 5, 8), between(r, 2.4, 3.4), r() * 6.28), pick(r, ["#4f6e43", "#5e7f4e", "#40593a", "#6a8a55"]), { alpha: 0.95, edge: 0.4, soft: 0.3, grainAmt: 0.1 });
      }
      // Thorns, blossoms and a few berries.
      for (let i = 0; i < 12; i++) {
        const tx = between(r, 6, 58);
        const ty = between(r, 18, 48);
        line(ctx, curve(tx, ty, tx + 2, ty - 2.5, 0), "#5a3a30", 0.9, 0.9);
      }
      for (let i = 0; i < 3; i++) {
        const fx = between(r, 10, 54);
        const fy = between(r, 16, 40);
        for (let k = 0; k < 5; k++) wash(ctx, petal(fx, fy, 3, 2, (k / 5) * 6.28), P.white, { alpha: 0.95, edge: 0.25, soft: 0 });
        ctx.fillStyle = P.butter;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        const bx = between(r, 10, 54);
        const by = between(r, 22, 46);
        wash(ctx, ellipse(bx, by, 2.4, 2.4), pick(r, ["#3b2a3e", "#5c2f45", "#a4484a"]), { alpha: 0.97, edge: 0.4, light: 0.5, soft: 0 });
      }
    },
  };
}

/** A soft sparkle used to mark things that can be picked up. */
export function drawSparkle(ctx: Ctx, x: number, y: number, s: number, alpha: number, color = "#fff6d8") {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.15, y - s * 0.15, x + s, y);
  ctx.quadraticCurveTo(x + s * 0.15, y + s * 0.15, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.15, y + s * 0.15, x - s, y);
  ctx.quadraticCurveTo(x - s * 0.15, y - s * 0.15, x, y - s);
  ctx.fill();
  ctx.restore();
}

export { rgba };

/** The potting table by the cottage wall: weathered boards, pots, seedlings, a trowel and a little can. */
export const POTTING_TABLE: SpriteDef = {
  key: "potting-table",
  w: 116,
  h: 104,
  ax: 58,
  ay: 92,
  draw: (ctx) => {
    const r = rng(2611);
    shadow(ctx, 58, 92, 52, 9, 0.28);
    const wood = "#b08a62";
    const deep = "#8a6a4a";
    // Legs and a lower shelf with stacked pots.
    for (const x of [12, 104]) wash(ctx, rect(x - 3.5, 46, 7, 46, 2), deep, { alpha: 1, edge: 0.45, light: 0.3 });
    wash(ctx, rect(8, 74, 100, 6, 2), wood, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
    for (let i = 0; i < 4; i++) {
      const x = 24 + i * 20;
      wash(ctx, poly([[x - 8, 61], [x + 8, 61], [x + 6, 74], [x - 6, 74]]), i % 2 ? "#c97f55" : "#c47a50", { alpha: 1, edge: 0.45, light: 0.4 });
      wash(ctx, rect(x - 9, 59, 18, 4, 1.5), "#d08c62", { alpha: 1, edge: 0.4, light: 0.4 });
    }
    // The back board, with a hand fork and a trowel hanging on nails.
    wash(ctx, rect(6, 6, 104, 30, 3), shade(wood, -0.05), { alpha: 1, edge: 0.45, light: 0.25, grainAmt: 0.35 });
    for (let i = 1; i < 4; i++) line(ctx, curve(8, 6 + i * 7.5, 108, 6 + i * 7.5, 0), deep, 0.8, 0.35);
    line(ctx, curve(78, 10, 78, 30, 0), "#9a9a9a", 2.2, 1);
    wash(ctx, rect(75, 6, 6, 7, 2), deep, { alpha: 1, edge: 0.4 });
    line(ctx, curve(92, 12, 92, 30, 0), "#9a9a9a", 2.4, 1);
    wash(ctx, poly([[88, 22], [96, 22], [94, 32], [90, 32]]), "#a9a9a9", { alpha: 1, edge: 0.4, light: 0.4 });
    wash(ctx, rect(89, 6, 6, 8, 2), deep, { alpha: 1, edge: 0.4 });
    // The top: boards with a lip.
    wash(ctx, poly([[2, 40], [114, 40], [110, 52], [6, 52]]), wood, { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.3 });
    for (let i = 1; i < 4; i++) line(ctx, curve(4 + i * 27, 41, 6 + i * 27, 51, 0), deep, 0.8, 0.4);
    // A seed tray of seedlings, seed packets, a pot with a geranium, a little watering can.
    wash(ctx, rect(10, 32, 34, 9, 2), "#6a4a34", { alpha: 1, edge: 0.4 });
    for (let i = 0; i < 7; i++) wash(ctx, leaf(14 + i * 4.6, 32, 4.6, 1.8, between(r, -0.5, 0.5)), "#7fb25a", { alpha: 0.95, edge: 0.3, soft: 0 });
    for (let i = 0; i < 3; i++) wash(ctx, rect(48 + i * 9, 29 - (i % 2) * 2, 8, 12, 1), pick(r, [P.blush, P.butter, P.lavender, P.sky]), { alpha: 1, edge: 0.4, light: 0.3 });
    wash(ctx, poly([[79, 30], [93, 30], [91, 41], [81, 41]]), "#c97f55", { alpha: 1, edge: 0.45, light: 0.4 });
    for (let i = 0; i < 5; i++) wash(ctx, blob(r, 86 + between(r, -6, 6), 24 + between(r, -4, 3), 4, 3, 0.2, 8), "#6f9a54", { alpha: 0.95, edge: 0.3, soft: 0 });
    for (let i = 0; i < 4; i++) wash(ctx, ellipse(86 + between(r, -6, 6), 20 + between(r, -3, 3), 2.4, 2.2), P.poppy, { alpha: 0.95, edge: 0.3, soft: 0 });
    wash(ctx, blob(r, 104, 34, 8, 6.5, 0.05, 10), "#8fae94", { alpha: 1, edge: 0.45, light: 0.45 });
    line(ctx, curve(110, 32, 117, 26, 0), "#8fae94", 1.8, 1);
  },
};

/** The hen house: a little painted coop on legs, with a ramp, a nest box and straw. */
export const HEN_HOUSE: SpriteDef = {
  snow: 30,
  key: "hen-house",
  w: 124,
  h: 132,
  ax: 62,
  ay: 118,
  draw: (ctx) => {
    const r = rng(7713);
    shadow(ctx, 62, 118, 56, 11, 0.28);
    // Straw scattered at its feet.
    for (let i = 0; i < 26; i++) line(ctx, curve(between(r, 10, 114), between(r, 108, 122), between(r, 10, 114), between(r, 108, 122), between(r, -2, 2)), pick(r, ["#e8cf7a", "#d9bb5e", "#f0dc96"]), 1.2, 0.8);
    // Legs.
    for (const x of [22, 102]) wash(ctx, rect(x - 3, 92, 6, 24, 1.5), "#8a6a4a", { alpha: 1, edge: 0.45 });
    // The house: soft green-blue boards.
    const body = rect(14, 48, 96, 48, 3);
    wash(ctx, body, "#a9c0b4", { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.25 });
    for (let i = 1; i < 8; i++) line(ctx, curve(14 + i * 12, 50, 14 + i * 12, 95, 0), "#8aa598", 0.9, 0.5);
    // A little arched door, open, and the ramp down to the grass.
    wash(ctx, poly([[50, 96], [50, 76], [56, 69], [68, 69], [74, 76], [74, 96]]), "#5a4636", { alpha: 1, edge: 0.4 });
    wash(ctx, poly([[46, 96], [78, 96], [64, 122], [38, 122]]), "#b08a62", { alpha: 1, edge: 0.45, light: 0.3 });
    for (let i = 1; i < 5; i++) line(ctx, curve(46 - i * 1.6, 96 + i * 5, 78 - i * 2.8, 96 + i * 5, 0), "#8a6a4a", 1.2, 0.8);
    // The nest box on the side, its lid a little open.
    wash(ctx, rect(104, 64, 18, 26, 2), "#b9cfc3", { alpha: 1, edge: 0.45, light: 0.3 });
    wash(ctx, poly([[102, 62], [124, 58], [124, 64], [102, 66]]), "#b5654e", { alpha: 1, edge: 0.45, light: 0.3 });
    // The roof, with a row of shingles.
    wash(ctx, poly([[4, 54], [62, 14], [120, 54], [112, 58], [62, 24], [12, 58]]), "#b5654e", { alpha: 1, edge: 0.5, light: 0.35 });
    wash(ctx, poly([[12, 58], [62, 24], [112, 58], [104, 58], [62, 32], [20, 58]]), "#c97a62", { alpha: 1, edge: 0.4, light: 0.3 });
    for (let i = 1; i < 4; i++) line(ctx, curve(62 - i * 12, 24 + i * 8.4, 62 + i * 12, 24 + i * 8.4, 0), "#9a5242", 0.9, 0.5);
    // A tiny round window, and a hen's feather caught on the ramp.
    wash(ctx, ellipse(62, 54, 6, 6), "#e9e2c8", { alpha: 1, edge: 0.5 });
    line(ctx, curve(56, 54, 68, 54, 0), "#8aa598", 0.8, 0.8);
    wash(ctx, ellipse(52, 108, 3, 1.4), "#f4efe4", { alpha: 0.9, edge: 0.2 });
  },
};

/** The goat's shed: an open-fronted timber lean-to with hay, a hay rack and a water trough. */
export const GOAT_SHED: SpriteDef = {
  key: "goat-shed",
  w: 132,
  h: 118,
  ax: 66,
  ay: 104,
  // (Open at the front, between its posts: in under the roof.)
  door: { x: 20, y: 40, w: 92, h: 60, open: true },
  draw: (ctx) => {
    const r = rng(4410);
    shadow(ctx, 66, 104, 60, 11, 0.28);
    const wood = "#a8805b";
    const deep = "#7c5c40";
    // Back wall and sides.
    wash(ctx, rect(12, 30, 108, 70, 2), shade(wood, -0.12), { alpha: 1, edge: 0.45, light: 0.2, grainAmt: 0.3 });
    for (let i = 1; i < 9; i++) line(ctx, curve(12 + i * 12, 32, 12 + i * 12, 99, 0), deep, 0.8, 0.45);
    // Inside: a heap of hay, and a hay rack on the wall.
    wash(ctx, blob(r, 66, 92, 40, 12, 0.25, 12), "#e2c56a", { alpha: 1, edge: 0.35, light: 0.4 });
    for (let i = 0; i < 40; i++) line(ctx, curve(between(r, 30, 102), between(r, 84, 100), between(r, 30, 102), between(r, 84, 100), between(r, -3, 3)), pick(r, ["#d9bb5e", "#f0dc96", "#c9a74a"]), 1, 0.8);
    wash(ctx, rect(40, 44, 52, 22, 2), deep, { alpha: 0.9, edge: 0.4 });
    for (let i = 0; i < 7; i++) line(ctx, curve(44 + i * 7.4, 46, 44 + i * 7.4, 64, 0), "#5a4232", 1.2, 0.9);
    for (let i = 0; i < 14; i++) line(ctx, curve(between(r, 44, 88), 46, between(r, 44, 88), between(r, 30, 44), between(r, -3, 3)), "#e2c56a", 1, 0.9);
    // Front posts and the sloping roof.
    for (const x of [14, 118]) wash(ctx, rect(x - 4, 28, 8, 74, 2), wood, { alpha: 1, edge: 0.45, light: 0.3 });
    wash(ctx, poly([[2, 32], [130, 18], [130, 28], [2, 42]]), "#8a7a6a", { alpha: 1, edge: 0.5, light: 0.3 });
    for (let i = 1; i < 6; i++) line(ctx, curve(2 + i * 21, 32 - i * 2.3, 2 + i * 21, 42 - i * 2.3, 0), "#6a5a4a", 1, 0.6);
    // The trough in front.
    wash(ctx, poly([[84, 96], [126, 96], [122, 110], [88, 110]]), "#8a8a84", { alpha: 1, edge: 0.45, light: 0.35 });
    wash(ctx, ellipse(105, 97.5, 18, 2.6), "#93bcc6", { alpha: 0.95, edge: 0.3, light: 0.4 });
  },
};
