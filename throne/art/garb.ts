/*
 * What the North wears, painted in Bloom's own hand: wool tunics and leathers, mail under a
 * house's surcoat, a maester's robe and chain, gowns, the Night's Watch in black, furs, a smith's
 * apron, a lord's doublet; cloaks over it all; helms, crowns, circlets and hoods; and the blades,
 * axes, spears and shields they carry. All of it plugs into Bloom's character painter (`wear`).
 */
import { shade } from "../../bloom/engine/core";
import { curve, ellipse, line, type Ctx } from "../../bloom/engine/paint";
import { buttons, collar, paintCloth as paint, paintLegs, skirtShape, straightTop, torso, wear, type Fitting, type Look, type Pose } from "../../bloom/art/character";

/** Clothes (a look's `outfit`). Bloom's own run 0..14; these are the North's. */
export const GARB = {
  tunic: 100,
  leathers: 101,
  mail: 102,
  plate: 103,
  maester: 104,
  gown: 105,
  septa: 106,
  blacks: 107,
  rags: 108,
  furs: 109,
  smith: 110,
  doublet: 111,
} as const;
export type GarbName = keyof typeof GARB;

/** Headwear (a look's `hat`). Bloom's own run 0..8. */
export const HELM = {
  halfhelm: 100,
  crown: 101,
  circlet: 102,
  hood: 103,
  wimple: 104,
  furhat: 105,
  coif: 106,
  winter: 107,
} as const;

const WOOL = "#7d6a55";
const BREECHES = "#5a4c40";
const HOSE = "#4c4440";
const BOOT = "#3f3128";
const LEATHER = "#7a5638";
const LEATHER_DEEP = "#5a3d27";
const STEEL = "#a9adb2";
const STEEL_DEEP = "#6f747b";
const IRON = "#5d6168";
const GOLD = "#d6b45a";
const SILVER = "#d9dde2";
const FUR = "#8a7a68";
const FUR_LIGHT = "#b9ab97";
const LINEN = "#ece3d0";
const BLACK_WOOL = "#2f2c2e";

/** A house's sigil, for a surcoat or a shield (drawn small, centered on x, y). */
export type Sigil = "wolf" | "fish" | "tower" | "kraken" | "lion" | "stag" | "rose" | "sun" | "flayed" | "falcon" | "dragon" | "none";

/** What a look wears on its surcoat and shield: the house's field and charge colors, and its sigil. */
export type Colors = { field: string; charge: string; sigil: Sigil };

const houseColors = new WeakMap<Look, Colors>();
/** Give a look a house's colors (surcoat and shield): Stark grey and white, Tully blue and red... */
export function bearing(look: Look, c: Colors): Look {
  houseColors.set(look, c);
  return look;
}
export const colorsOf = (look: Look): Colors | undefined => houseColors.get(look);

const isGarb = (o: number) => o >= 100 && o <= 111;

// ---------------------------------------------------------------------------
// Clothes

function trousers(ctx: Ctx, col: string, fit: Fitting, waist: number) {
  paintLegs(ctx, col, waist, fit.side, fit.step);
}

/** A cloak hanging behind (drawn before the body), or over the back (drawn after). */
function cloakBehind(ctx: Ctx, col: string, fit: Fitting) {
  const { top, side } = fit;
  const half = side ? 9 : 12.5;
  const foot = -6;
  const p = new Path2D();
  p.moveTo(side ? 2 : -fit.halfTop - 1, top - 1);
  p.quadraticCurveTo(side ? 9 : -half - 2, (top + foot) / 2, side ? 11 + fit.step * 1.5 : -half, foot);
  p.quadraticCurveTo(side ? 5 : 0, foot + 2.5, side ? -1 : half, foot);
  p.quadraticCurveTo(side ? 0 : half + 2, (top + foot) / 2, side ? -2 : fit.halfTop + 1, top - 1);
  p.closePath();
  paint(ctx, p, shade(col, -0.12), 0.35);
}

function cloakOverBack(ctx: Ctx, col: string, fit: Fitting) {
  const { top, halfTop } = fit;
  const half = 13;
  const foot = -5;
  const p = new Path2D();
  p.moveTo(-halfTop - 1.5, top - 1.5);
  p.quadraticCurveTo(-half - 2, (top + foot) / 2, -half, foot);
  p.quadraticCurveTo(0, foot + 3, half, foot);
  p.quadraticCurveTo(half + 2, (top + foot) / 2, halfTop + 1.5, top - 1.5);
  p.quadraticCurveTo(0, top - 4, -halfTop - 1.5, top - 1.5);
  p.closePath();
  paint(ctx, p, col, 0.42);
  ctx.save();
  ctx.clip(p);
  for (const x of [-7, -2.5, 2.5, 7]) line(ctx, curve(x * 0.6, top + 3, x, foot, x * 0.1), shade(col, -0.22), 0.9, 0.55);
  ctx.restore();
}

/** Fur round the shoulders: a shaggy mantle. */
function furMantle(ctx: Ctx, fit: Fitting, col = FUR) {
  const { top, halfTop, side } = fit;
  const w = side ? halfTop + 3 : halfTop + 4;
  ctx.save();
  for (let i = 0; i < 13; i++) {
    const a = i / 12;
    const x = -w + a * w * 2;
    const y = top + 1 - Math.sin(a * Math.PI) * 2.4;
    paint(ctx, ellipse(x, y + 1.5, 3, 3.2), i % 2 ? col : shade(col, 0.12), 0.25, 0.25);
  }
  ctx.restore();
}

function belt(ctx: Ctx, y: number, half: number, buckle = GOLD) {
  line(ctx, curve(-half, y, half, y, 0.4), "#3a2a1e", 2.1, 1);
  ctx.fillStyle = buckle;
  ctx.fillRect(-1.4, y - 1.2, 2.8, 2.4);
}

/** A tunic shape from the shoulders down to `hem`, flaring a little. */
function tunicShape(fit: Fitting, hem: number, flare = 3): Path2D {
  const halfHem = (fit.side ? 8.5 : 10.5) + flare * 0.5;
  return torso(fit.top, hem, fit.halfTop, halfHem, 2);
}

/** Little rings of mail, over a shape. */
function mailRings(ctx: Ctx, p: Path2D, fit: Fitting, from: number, to: number) {
  ctx.save();
  ctx.clip(p);
  ctx.strokeStyle = STEEL_DEEP;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 0.5;
  for (let y = from; y < to; y += 1.8) {
    const off = (Math.round((y - from) / 1.8) % 2) * 0.9;
    for (let x = -14 + off; x < 14; x += 1.8) {
      ctx.beginPath();
      ctx.arc(x, y, 0.75, 0, Math.PI);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(fit.side ? -6 : -8, from, 4, to - from);
  ctx.restore();
}

/** A sigil, small, at x, y (about 7 across). */
export function drawSigil(ctx: Ctx, s: Sigil, x: number, y: number, col: string, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (s === "wolf") {
    // A direwolf's head, running: ears up, muzzle long.
    const p = new Path2D();
    p.moveTo(-3.6, 2.6);
    p.lineTo(-2.6, -1.2);
    p.lineTo(-2.9, -3.8);
    p.lineTo(-1.2, -2.2);
    p.lineTo(0.2, -3.9);
    p.lineTo(0.6, -1.7);
    p.lineTo(3.8, 0.2);
    p.lineTo(1.2, 1);
    p.lineTo(0.4, 2.8);
    p.closePath();
    ctx.fill(p);
  } else if (s === "fish") {
    ctx.beginPath();
    ctx.ellipse(-0.4, 0, 3, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2.2, 0);
    ctx.lineTo(3.9, -1.8);
    ctx.lineTo(3.9, 1.8);
    ctx.closePath();
    ctx.fill();
  } else if (s === "tower") {
    ctx.fillRect(-1.8, -2.4, 3.6, 5.4);
    for (const dx of [-1.8, -0.3, 1.2]) ctx.fillRect(dx, -3.6, 0.9, 1.4);
  } else if (s === "kraken") {
    ctx.beginPath();
    ctx.ellipse(0, -1.8, 2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 0.8, -0.4);
      ctx.quadraticCurveTo(i * 1.6, 1.6, i * 1.2 + (i % 2 ? 0.8 : -0.8), 3.4);
      ctx.stroke();
    }
  } else if (s === "lion") {
    ctx.beginPath();
    ctx.arc(-0.4, -0.6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1.6, 0.4, 3.6, 2.6);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(2, 0.8);
    ctx.quadraticCurveTo(3.8, -0.4, 3.2, -2.4);
    ctx.stroke();
  } else if (s === "stag") {
    ctx.beginPath();
    ctx.ellipse(0, 0.8, 1.4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.7;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * 0.6, -0.8);
      ctx.lineTo(sx * 2.6, -3.4);
      ctx.moveTo(sx * 1.6, -2.1);
      ctx.lineTo(sx * 0.9, -3.6);
      ctx.stroke();
    }
  } else if (s === "rose") {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s === "sun") {
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.6;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 2.3, Math.sin(a) * 2.3);
      ctx.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6);
      ctx.stroke();
    }
  } else if (s === "flayed") {
    ctx.fillRect(-0.6, -3, 1.2, 6);
    ctx.fillRect(-2.6, -1.4, 5.2, 1.1);
    ctx.beginPath();
    ctx.arc(0, -3.2, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (s === "falcon") {
    // The falcon of the Eyrie, rising, its wings up and spread, out of the crescent moon.
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(0, -0.9, 3.4, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
    const f = new Path2D();
    f.moveTo(0, -3.3);
    f.lineTo(0.6, -2.5);
    f.lineTo(0.75, -1.5);
    f.lineTo(3.9, -3.7);
    f.lineTo(3.3, -2);
    f.lineTo(3.7, -1.5);
    f.lineTo(2.9, -0.9);
    f.lineTo(3.1, -0.3);
    f.lineTo(0.8, 0.6);
    f.lineTo(1.2, 2.3);
    f.lineTo(0, 1.7);
    f.lineTo(-1.2, 2.3);
    f.lineTo(-0.8, 0.6);
    f.lineTo(-3.1, -0.3);
    f.lineTo(-2.9, -0.9);
    f.lineTo(-3.7, -1.5);
    f.lineTo(-3.3, -2);
    f.lineTo(-3.9, -3.7);
    f.lineTo(-0.75, -1.5);
    f.lineTo(-0.6, -2.5);
    f.closePath();
    ctx.fill(f);
  } else if (s === "dragon") {
    // The three-headed dragon: a coiled body, a wing raised behind, three necks reaching up and out.
    const w = new Path2D();
    w.moveTo(-0.4, 0.2);
    w.lineTo(-3.9, -2.9);
    w.lineTo(-3.4, -0.8);
    w.lineTo(-2.6, -1.3);
    w.lineTo(-2.3, 0.3);
    w.lineTo(-1.6, -0.2);
    w.lineTo(-1.2, 1.2);
    w.closePath();
    ctx.fill(w);
    ctx.beginPath();
    ctx.ellipse(0.1, 1.5, 1.8, 1.25, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-1.4, 2.2);
    ctx.quadraticCurveTo(-3.4, 3.4, -3.6, 1.8);
    ctx.stroke();
    for (const [hx, hy, bx] of [
      [-0.5, -3.4, -0.6],
      [1.6, -3.1, 0.3],
      [3.4, -1.4, 0.9],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(bx, 0.6);
      ctx.quadraticCurveTo(bx + (hx - bx) * 0.2, (hy + 0.6) * 0.5, hx, hy);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(hx + 0.35, hy, 0.75, 0.48, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

type Drawn = { sleeve: string; short?: boolean; bare?: boolean };

function drawGarb(ctx: Ctx, look: Look, col: string, fit: Fitting): Drawn | null {
  const o = look.outfit ?? 0;
  const { top, halfTop, side, back } = fit;
  const cloak = look.cloak;
  // A cloak hangs behind (facing us, or side-on): drawn before everything else.
  if (cloak && !back) cloakBehind(ctx, cloak, fit);
  let out: Drawn | null = null;
  if (o === GARB.tunic) {
    const waist = top + 17;
    trousers(ctx, BREECHES, fit, waist);
    const p = tunicShape(fit, top + 27);
    paint(ctx, p, col, 0.4);
    if (!back && !side) {
      line(ctx, curve(-3, top + 0.5, 0, top + 5, 0.5), shade(col, -0.3), 0.8, 0.8);
      line(ctx, curve(3, top + 0.5, 0, top + 5, -0.5), shade(col, -0.3), 0.8, 0.8);
    }
    belt(ctx, waist, side ? halfTop : halfTop + 0.4);
    out = { sleeve: col };
  } else if (o === GARB.leathers) {
    const waist = top + 17;
    trousers(ctx, BREECHES, fit, waist);
    paint(ctx, tunicShape(fit, top + 27), shade(col, -0.05), 0.35);
    // The jerkin of boiled leather over it, studded.
    const j = straightTop(top - 0.5, top + 20, halfTop + 0.6, halfTop - 0.2);
    paint(ctx, j, LEATHER, 0.45);
    if (!back) {
      ctx.fillStyle = "#d7c49a";
      for (let y = top + 4; y < top + 19; y += 4)
        for (const x of side ? [-2, 2] : [-4.5, 0, 4.5]) {
          ctx.beginPath();
          ctx.arc(x, y, 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    belt(ctx, waist, halfTop);
    out = { sleeve: shade(col, -0.05) };
  } else if (o === GARB.mail) {
    const waist = top + 17;
    trousers(ctx, HOSE, fit, waist);
    const hauberk = tunicShape(fit, top + 30, 4);
    paint(ctx, hauberk, STEEL, 0.5);
    mailRings(ctx, hauberk, fit, top - 2, top + 31);
    const c = colorsOf(look);
    // The surcoat over it, in the house's colors, the sigil on the chest.
    const sur = straightTop(top + 0.5, top + 31, halfTop - 1.2, halfTop - 0.4);
    paint(ctx, sur, c?.field ?? col, 0.38);
    if (!side && c && c.sigil !== "none") drawSigil(ctx, c.sigil, 0, top + (back ? 11 : 10), c.charge, 1.05);
    else if (side && c && c.sigil !== "none") drawSigil(ctx, c.sigil, -1, top + 10, c.charge, 0.8);
    belt(ctx, waist, halfTop - 0.4, STEEL);
    out = { sleeve: STEEL };
  } else if (o === GARB.plate) {
    const waist = top + 17;
    trousers(ctx, STEEL_DEEP, fit, waist);
    paint(ctx, tunicShape(fit, top + 28, 4), shade(col, -0.1), 0.35);
    const plate = new Path2D();
    plate.moveTo(-halfTop - 0.5, top);
    plate.quadraticCurveTo(-halfTop - 1.5, top + 10, -halfTop + 1, waist);
    plate.quadraticCurveTo(0, waist + 3, halfTop - 1, waist);
    plate.quadraticCurveTo(halfTop + 1.5, top + 10, halfTop + 0.5, top);
    plate.quadraticCurveTo(0, top - 3, -halfTop - 0.5, top);
    paint(ctx, plate, STEEL, 0.6, 0.6);
    if (!back && !side) line(ctx, curve(0, top + 1, 0, waist, 0), "#ffffff", 0.9, 0.55);
    // Pauldrons.
    for (const s of side ? [0] : [-1, 1]) paint(ctx, ellipse(side ? 0 : s * (halfTop + 0.5), top + 1.5, 4.2, 3.2), STEEL_DEEP, 0.5, 0.5);
    out = { sleeve: STEEL_DEEP };
  } else if (o === GARB.maester || o === GARB.septa) {
    const robeCol = o === GARB.maester ? "#8d8a83" : "#b7b2a8";
    const foot = fit.sit ? fit.hem : -2.5;
    const p = skirtShape(top, halfTop, foot, side ? 10.5 : 12.5, 3);
    paint(ctx, p, robeCol, 0.4);
    ctx.save();
    ctx.clip(p);
    for (const x of [-6, -2, 2, 6]) line(ctx, curve(x * 0.5, top + 6, x, foot, 0), shade(robeCol, -0.2), 0.8, 0.5);
    ctx.restore();
    if (o === GARB.maester && !back) {
      // The chain: links of many metals, about the neck.
      const metals = [IRON, GOLD, SILVER, "#b87333", "#8a8f99", "#cfa35a"];
      for (let i = 0; i < 9; i++) {
        const a = i / 8;
        const x = (side ? -4 : -6) + a * (side ? 8 : 12);
        const y = top + 1.4 + Math.sin(a * Math.PI) * 3.6;
        ctx.fillStyle = metals[i % metals.length]!;
        ctx.beginPath();
        ctx.ellipse(x, y, 1.05, 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o === GARB.septa && !back) {
      // A seven-pointed star on a cord.
      line(ctx, curve(-3, top + 1, 0, top + 7, 0.4), "#d9cdb0", 0.6, 0.9);
      line(ctx, curve(3, top + 1, 0, top + 7, -0.4), "#d9cdb0", 0.6, 0.9);
      drawSigil(ctx, "sun", 0, top + 8.5, "#e9d99a", 0.55);
    }
    line(ctx, curve(-halfTop + 0.5, top + 15, halfTop - 0.5, top + 15, 0.4), shade(robeCol, -0.3), 1.6, 0.9);
    out = { sleeve: robeCol };
  } else if (o === GARB.gown) {
    const waist = top + 13;
    const foot = fit.sit ? fit.hem : -2;
    const skirt = skirtShape(waist, halfTop - 1, foot, side ? 11.5 : 14, 3.4);
    paint(ctx, skirt, col, 0.42);
    ctx.save();
    ctx.clip(skirt);
    for (let x = -12; x <= 12; x += 4) line(ctx, curve(x * 0.4, waist + 2, x, foot, 0), shade(col, -0.2), 0.7, 0.45);
    ctx.restore();
    paint(ctx, torso(top, waist + 0.8, halfTop, halfTop - 1.2, 0.6), shade(col, 0.06), 0.36);
    if (!back && !side) {
      // A square neckline edged in silver thread.
      line(ctx, curve(-3.6, top + 0.6, 3.6, top + 0.6, 0), SILVER, 0.8, 0.8);
      for (let y = top + 3; y < waist; y += 2.6) line(ctx, curve(-1.6, y, 1.6, y + 1.3, 0), SILVER, 0.5, 0.6);
    }
    // A girdle at the waist, its end hanging down.
    line(ctx, curve(-halfTop + 1, waist + 0.4, halfTop - 1, waist + 0.4, 0.3), GOLD, 1.3, 0.95);
    if (!back) line(ctx, curve(side ? -1 : 1.5, waist + 0.5, side ? -1.5 : 2, waist + 10, 0.2), GOLD, 0.9, 0.85);
    out = { sleeve: col };
  } else if (o === GARB.blacks) {
    const waist = top + 17;
    trousers(ctx, "#262426", fit, waist);
    const p = tunicShape(fit, top + 28);
    paint(ctx, p, BLACK_WOOL, 0.28);
    if (!back) {
      const j = straightTop(top - 0.5, top + 19, halfTop + 0.4, halfTop - 0.4);
      paint(ctx, j, "#3a3330", 0.3);
    }
    belt(ctx, waist, halfTop, IRON);
    out = { sleeve: BLACK_WOOL };
  } else if (o === GARB.rags) {
    const waist = top + 17;
    trousers(ctx, "#6b5a47", fit, waist);
    const p = new Path2D();
    const hem = top + 27;
    p.moveTo(-halfTop, top);
    p.quadraticCurveTo(-halfTop - 2, top + 12, -10, hem);
    for (let i = 0; i < 6; i++) p.lineTo(-10 + ((i + 0.5) / 6) * 20, hem + (i % 2 ? 2.6 : -0.4));
    p.lineTo(10, hem);
    p.quadraticCurveTo(halfTop + 2, top + 12, halfTop, top);
    p.closePath();
    paint(ctx, p, "#8c7a62", 0.35);
    paint(ctx, ellipse(side ? 0 : -3.5, top + 18, 2.6, 2.2), "#6e5c48", 0.2, 0.5);
    line(ctx, curve(-halfTop, waist, halfTop, waist, 0.5), "#5d4c3a", 1.4, 0.9);
    out = { sleeve: "#8c7a62" };
  } else if (o === GARB.furs) {
    const waist = top + 17;
    trousers(ctx, "#5e4e40", fit, waist);
    const p = tunicShape(fit, top + 30, 6);
    paint(ctx, p, FUR, 0.4);
    ctx.save();
    ctx.clip(p);
    ctx.strokeStyle = shade(FUR, -0.25);
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.6;
    for (let y = top + 2; y < top + 32; y += 3)
      for (let x = -12 + ((y / 3) % 2) * 1.5; x < 12; x += 3) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.8, y + 2.2);
        ctx.stroke();
      }
    ctx.restore();
    furMantle(ctx, fit, FUR_LIGHT);
    belt(ctx, waist, halfTop + 1, IRON);
    out = { sleeve: FUR };
  } else if (o === GARB.smith) {
    const waist = top + 17;
    trousers(ctx, BREECHES, fit, waist);
    paint(ctx, tunicShape(fit, top + 24), col, 0.35);
    if (!back) {
      const apron = new Path2D();
      apron.moveTo(side ? -4 : -6, top + 4);
      apron.lineTo(side ? -5 : -7.5, top + 33);
      apron.quadraticCurveTo(0, top + 34.5, side ? 4 : 7.5, top + 33);
      apron.lineTo(side ? 4 : 6, top + 4);
      apron.closePath();
      paint(ctx, apron, LEATHER, 0.45);
      line(ctx, curve(side ? -3 : -5, top + 4, side ? -1 : -2.5, top - 1, 0), LEATHER_DEEP, 1, 0.9);
      if (!side) line(ctx, curve(5, top + 4, 2.5, top - 1, 0), LEATHER_DEEP, 1, 0.9);
      ctx.globalAlpha = 0.5;
      paint(ctx, ellipse(side ? 0 : 2, top + 22, 2.6, 1.6), "#3b2a1d", 0.1, 0.2);
      ctx.globalAlpha = 1;
    }
    out = { sleeve: col, short: true };
  } else if (o === GARB.doublet) {
    const waist = top + 18;
    trousers(ctx, "#4a4038", fit, waist);
    const d = straightTop(top, waist + 3, halfTop + 0.3, halfTop - 0.2);
    paint(ctx, d, col, 0.45);
    if (!back && !side) {
      collar(ctx, shade(col, 0.2), top);
      buttons(ctx, GOLD, 0, top + 4, waist + 1);
      for (const s of [-1, 1]) line(ctx, curve(s * 2.2, top + 3, s * 2.4, waist + 2, 0), shade(col, 0.3), 0.6, 0.7);
    }
    belt(ctx, waist + 1, halfTop - 0.2);
    out = { sleeve: shade(col, -0.08) };
  }
  if (!out) return null;
  // Fur round a lord's shoulders, and a cloak over the back.
  if (look.fur && o !== GARB.furs) furMantle(ctx, fit, cloak ? shade(FUR, 0.05) : FUR);
  if (cloak && back) cloakOverBack(ctx, cloak, fit);
  if (cloak && !back && !side) {
    // Its edges, showing either side, and the clasp.
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(-halfTop + 1.5, top + 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  return out;
}

function garbLegs(outfit: number, skin: string): string | null {
  if (!isGarb(outfit)) return null;
  if (outfit === GARB.gown || outfit === GARB.maester || outfit === GARB.septa) return HOSE;
  if (outfit === GARB.plate) return STEEL_DEEP;
  if (outfit === GARB.blacks) return "#262426";
  if (outfit === GARB.rags) return skin;
  return BREECHES;
}

function garbShoe(outfit: number): string | null {
  if (!isGarb(outfit)) return null;
  if (outfit === GARB.plate) return STEEL_DEEP;
  if (outfit === GARB.rags) return "#5b4a3a";
  return BOOT;
}

// ---------------------------------------------------------------------------
// Headwear

function drawHelm(ctx: Ctx, kind: number, hy: number, side: boolean, back: boolean, look: Look): boolean {
  if (kind < 100 || kind > 107) return false;
  if (kind === HELM.halfhelm) {
    const dome = new Path2D();
    dome.moveTo(-10.4, hy - 1.5);
    dome.quadraticCurveTo(-11, hy - 15, 0, hy - 15.5);
    dome.quadraticCurveTo(11, hy - 15, 10.4, hy - 1.5);
    dome.closePath();
    paint(ctx, dome, STEEL, 0.6, 0.6);
    line(ctx, curve(-10.6, hy - 1.6, 10.6, hy - 1.6, 0.6), STEEL_DEEP, 1.8, 1);
    if (!back) {
      // The nasal, down over the nose.
      const nx = side ? -6 : 0;
      paint(ctx, ellipse(nx, hy + 1.5, 0.9, 4.2), STEEL_DEEP, 0.4, 0.4);
    }
    return true;
  }
  if (kind === HELM.crown || kind === HELM.winter) {
    const col = kind === HELM.crown ? GOLD : "#8f7a52";
    const band = new Path2D();
    band.roundRect(side ? -8 : -9.6, hy - 9.5, side ? 16 : 19.2, 4.2, 1);
    paint(ctx, band, col, 0.5, 0.5);
    const tips = kind === HELM.winter ? 7 : 5;
    for (let i = 0; i < tips; i++) {
      const x = (side ? -7 : -8.6) + (i / (tips - 1)) * (side ? 14 : 17.2);
      const tip = new Path2D();
      tip.moveTo(x - 1.3, hy - 9.3);
      tip.lineTo(x, hy - (kind === HELM.winter ? 16.5 : 14));
      tip.lineTo(x + 1.3, hy - 9.3);
      tip.closePath();
      paint(ctx, tip, kind === HELM.winter ? IRON : col, 0.4, 0.4);
    }
    if (kind === HELM.crown && !back) {
      ctx.fillStyle = "#b8343a";
      ctx.beginPath();
      ctx.arc(0, hy - 7.4, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }
  if (kind === HELM.circlet) {
    line(ctx, curve(-9.8, hy - 5.2, 9.8, hy - 5.2, side ? 0.5 : 2.2), SILVER, 1.3, 0.95);
    if (!back) {
      ctx.fillStyle = "#9fc2e0";
      ctx.beginPath();
      ctx.arc(side ? -6 : 0, hy - 4.9, 1, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }
  if (kind === HELM.hood) {
    const col = look.cloak ?? look.tint ?? WOOL;
    const hood = new Path2D();
    if (back) hood.ellipse(0, hy - 1, 11.6, 12.4, 0, 0, Math.PI * 2);
    else {
      hood.moveTo(side ? 4 : -11.5, hy + 8);
      hood.quadraticCurveTo(side ? 13 : -13, hy - 14, 0, hy - 14.5);
      hood.quadraticCurveTo(side ? -12 : 13, hy - 14, side ? -9 : 11.5, hy + 8);
      hood.quadraticCurveTo(side ? -6 : 8, hy - 9, side ? 0 : 0, hy - 9.5);
      hood.quadraticCurveTo(side ? 3 : -8, hy - 9, side ? 4 : -11.5, hy + 8);
      hood.closePath();
    }
    paint(ctx, hood, shade(col, -0.06), 0.35);
    return true;
  }
  if (kind === HELM.wimple) {
    const p = new Path2D();
    if (back) p.ellipse(0, hy - 1, 11.2, 12, 0, 0, Math.PI * 2);
    else {
      p.moveTo(-11, hy + 9);
      p.quadraticCurveTo(-12.4, hy - 13.5, 0, hy - 13.6);
      p.quadraticCurveTo(12.4, hy - 13.5, 11, hy + 9);
      p.quadraticCurveTo(7, hy - 7, 0, hy - 7.6);
      p.quadraticCurveTo(-7, hy - 7, -11, hy + 9);
      p.closePath();
    }
    paint(ctx, p, LINEN, 0.3);
    return true;
  }
  if (kind === HELM.furhat) {
    paint(ctx, ellipse(side ? 1 : 0, hy - 9, 11.4, 6.6), FUR, 0.35);
    for (let i = -4; i <= 4; i++) paint(ctx, ellipse(i * 2.4, hy - 4.2, 1.9, 1.6), FUR_LIGHT, 0.2, 0.2);
    return true;
  }
  if (kind === HELM.coif) {
    const p = new Path2D();
    if (back) p.ellipse(0, hy - 0.5, 11.4, 12.6, 0, 0, Math.PI * 2);
    else {
      p.moveTo(-11, hy + 10.5);
      p.quadraticCurveTo(-12.4, hy - 13.5, 0, hy - 13.4);
      p.quadraticCurveTo(12.4, hy - 13.5, 11, hy + 10.5);
      p.lineTo(7, hy + 10.5);
      p.quadraticCurveTo(7.6, hy - 7.5, 0, hy - 8);
      p.quadraticCurveTo(-7.6, hy - 7.5, -7, hy + 10.5);
      p.closePath();
    }
    paint(ctx, p, STEEL, 0.5);
    mailRings(ctx, p, { top: hy, hem: hy + 10, halfTop: 8, side, back, step: 0, sit: false, skin: "" }, hy - 14, hy + 11);
    return true;
  }
  return false;
}

wear({
  draw: drawGarb,
  legs: (outfit, skin) => garbLegs(outfit, skin),
  shoe: garbShoe,
  long: (outfit) => outfit === GARB.gown || outfit === GARB.maester || outfit === GARB.septa,
  hat: drawHelm,
});

// ---------------------------------------------------------------------------
// Weapons and shields

export type Arm = "sword" | "longsword" | "axe" | "spear" | "dagger" | "staff" | "hammer" | "bow" | "torch" | "none";

/** A blade or a haft, from the hand at (x, y), pointing at `angle` (0 = straight up, clockwise). */
export function drawArm(ctx: Ctx, kind: Arm, x: number, y: number, angle: number, t = 0) {
  if (kind === "none") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (kind === "sword" || kind === "longsword" || kind === "dagger") {
    const len = kind === "longsword" ? 27 : kind === "sword" ? 22 : 9;
    const blade = new Path2D();
    blade.moveTo(-1.2, -2.6);
    blade.lineTo(-1.1, -len + 2.4);
    blade.lineTo(0, -len);
    blade.lineTo(1.1, -len + 2.4);
    blade.lineTo(1.2, -2.6);
    blade.closePath();
    ctx.fillStyle = "#d9dde2";
    ctx.fill(blade);
    ctx.strokeStyle = "#7d838b";
    ctx.lineWidth = 0.55;
    ctx.stroke(blade);
    line(ctx, curve(0, -3.4, 0, -len + 3, 0), "#8e949c", 0.45, 0.8);
    // Crossguard, grip and pommel.
    ctx.fillStyle = kind === "longsword" ? "#5a5f66" : "#7a6a4a";
    ctx.fillRect(-3.6, -3.2, 7.2, 1.5);
    ctx.fillStyle = "#4a3628";
    ctx.fillRect(-0.9, -1.8, 1.8, 4.6);
    ctx.fillStyle = "#8a7a5a";
    ctx.beginPath();
    ctx.arc(0, 3.4, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "axe") {
    line(ctx, curve(0, 5, 0, -19, 0), "#6e4e34", 2, 1);
    const head = new Path2D();
    head.moveTo(0.5, -17.5);
    head.quadraticCurveTo(7.5, -21, 8.5, -13.5);
    head.quadraticCurveTo(6.5, -11.5, 0.5, -12.5);
    head.closePath();
    paint(ctx, head, "#b9bdc2", 0.5, 0.6);
  } else if (kind === "spear") {
    line(ctx, curve(0, 9, 0, -31, 0), "#7a5a3c", 1.7, 1);
    const tip = new Path2D();
    tip.moveTo(-1.6, -30);
    tip.lineTo(0, -37);
    tip.lineTo(1.6, -30);
    tip.closePath();
    paint(ctx, tip, "#c9cdd2", 0.5, 0.6);
  } else if (kind === "staff") {
    line(ctx, curve(0, 12, 0.5, -30, 0.6), "#7d5f43", 2.1, 1);
  } else if (kind === "hammer") {
    line(ctx, curve(0, 6, 0, -16, 0), "#6e4e34", 2, 1);
    paint(ctx, new Path2D("M -4.5 -20 h 9 v 6 h -9 z"), "#8a8f96", 0.5, 0.5);
  } else if (kind === "bow") {
    ctx.strokeStyle = "#7a5a3a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-6, -2, 13, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = "rgba(240,235,220,0.8)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-6 + Math.cos(-1.1) * 13, -2 + Math.sin(-1.1) * 13);
    ctx.lineTo(-6 + Math.cos(1.1) * 13, -2 + Math.sin(1.1) * 13);
    ctx.stroke();
  } else if (kind === "torch") {
    line(ctx, curve(0, 6, 0, -12, 0), "#6e4e34", 2, 1);
    const f = 1 + Math.sin(t * 13) * 0.12;
    const flame = new Path2D();
    flame.moveTo(-3, -12);
    flame.quadraticCurveTo(-3.5, -18 * f, 0, -22 * f);
    flame.quadraticCurveTo(3.5, -18 * f, 3, -12);
    flame.closePath();
    ctx.fillStyle = "#f2b04a";
    ctx.fill(flame);
    ctx.fillStyle = "#fbe7a0";
    ctx.beginPath();
    ctx.ellipse(0, -15, 1.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A round shield, facing us (or side-on, `edge`), in a house's colors. */
export function drawShield(ctx: Ctx, x: number, y: number, c: Colors | undefined, edge = false, r = 8) {
  ctx.save();
  ctx.translate(x, y);
  if (edge) ctx.scale(0.42, 1);
  const field = c?.field ?? "#8a6a4a";
  paint(ctx, ellipse(0, 0, r, r), field, 0.45, 0.6);
  ctx.strokeStyle = "#5d6168";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.6, 0, Math.PI * 2);
  ctx.stroke();
  if (!edge && c && c.sigil !== "none") drawSigil(ctx, c.sigil, 0, 0, c.charge, r / 5.5);
  ctx.fillStyle = "#9a9ea5";
  ctx.beginPath();
  ctx.arc(0, 0, edge ? 1.6 : 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * How someone holds their weapon at a moment of a swing (`swing`: 0 at rest, rising to the top
 * of the back-swing at 0.45, struck through by 0.62, back to rest by 1), as a Pose's reach (the hand
 * goes there and holds it) and gear (the shield on the other arm).
 */
export function armed(pose: Pose, kind: Arm, swing: number, colors?: Colors, shield = false, guard = 0): Pose {
  const side = pose.facing === 2 || pose.facing === 3;
  const back = pose.facing === 1;
  const s = clamp01(swing);
  const top = -38;
  // Three moments of a swing: at rest, raised back, struck through (side-on, forward is to the left).
  type Key = readonly [number, number, number];
  const keys: { rest: Key; raised: Key; struck: Key } =
    kind === "spear"
      ? side
        ? { rest: [-4, top + 19, -1.45], raised: [4, top + 17, -1.45], struck: [-15, top + 18, -1.5] }
        : { rest: [9, top + 20, 0.05], raised: [10, top + 16, 0.05], struck: [6, top + 23, 0.05] }
      : kind === "bow"
        ? side
          ? { rest: [-9, top + 14, -1.57], raised: [-9, top + 14, -1.57], struck: [-9, top + 14, -1.57] }
          : { rest: [8, top + 16, 0.1], raised: [8, top + 16, 0.1], struck: [8, top + 16, 0.1] }
        : side
          ? { rest: [-5, top + 20, -1.0], raised: [3, top - 3, 0.6], struck: [-13, top + 15, -2.15] }
          : { rest: [10, top + 21, 0.25], raised: [11, top - 5, -0.3], struck: [3, top + 21, -2.3] };
  const mixKey = (a: Key, b: Key, k: number): Key => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  let k: Key = s < 0.45 ? mixKey(keys.rest, keys.raised, ease(s / 0.45)) : s < 0.62 ? mixKey(keys.raised, keys.struck, ease((s - 0.45) / 0.17)) : mixKey(keys.struck, keys.rest, ease((s - 0.62) / 0.38));
  // Guarding: the blade up and across, the shield up.
  if (guard > 0) k = mixKey(k, side ? [-7, top + 9, -0.35] : [7, top + 11, -0.75], clamp01(guard));
  const [hx, hy, angle] = k;
  const t = pose.time;
  const gear: Pose["gear"] = shield
    ? (ctx, g) => {
        if (back) drawShield(ctx, -g.halfTop - 1, g.top + 15, colors, false, 9);
        else if (side) drawShield(ctx, -3 - guard * 4, g.top + 16 - guard * 6, colors, guard < 0.5, 9);
        else drawShield(ctx, -g.halfTop - 2 + guard * 5, g.top + 16 - guard * 4, colors, false, 8.5);
      }
    : undefined;
  return {
    ...pose,
    reach: { at: [hx, hy], draw: (ctx, x, y) => drawArm(ctx, kind, x, y, angle, t), front: true },
    ...(gear ? { gear } : {}),
  };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => 1 - (1 - clamp01(t)) * (1 - clamp01(t));
