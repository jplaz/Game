/*
 * The yard's things and the halls' furnishings, in Bloom's hand: braziers, banner poles, weapon
 * racks, practice dummies, butts for the archers, barrels, crates, a cart, the well, a woodpile;
 * inside, the high seat, the long tables laid for a feast, benches, hearths, wall banners, torches
 * in their sconces, wolf pelts, a maester's books and his ravens.
 */
import { between, pick, rng, shade } from "../../bloom/engine/core";
import { blob, curve, ellipse, glow, line, poly, rect, shadow, speckle, wash, type Ctx } from "../../bloom/engine/paint";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { banner, granite, STARK } from "./castle";
import { drawArm, drawShield, type Colors } from "./garb";

const OAK = "#6a4a33";
const OAK_DEEP = "#4b3424";
const PINE = "#8a6a4a";
const IRON = "#3c3c3e";
const STRAW = "#cfa95f";

const spr = (key: string, w: number, h: number, ax: number, ay: number, draw: (ctx: Ctx) => void, extra: Partial<SpriteDef> = {}): SpriteDef => ({ key, w, h, ax, ay, draw, ...extra });

function plank(ctx: Ctx, x: number, y: number, w: number, h: number, col = OAK) {
  wash(ctx, rect(x, y, w, h, 2), col, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.35, box: [x, y, w, h] });
}

// ---------------------------------------------------------------------------
// The yard

/** An iron brazier on three legs, its bowl full of coals (the flames are drawn live over it). */
export const BRAZIER: SpriteDef = spr("tb-brazier", 50, 70, 25, 66, (ctx) => {
  shadow(ctx, 25, 66, 18, 5, 0.3);
  for (const [x0, x1] of [
    [12, 6],
    [25, 25],
    [38, 44],
  ] as const)
    line(ctx, curve(x0 + (x1 - x0) * 0.1, 34, x1, 66, 0), IRON, 2.4, 1);
  const bowl = new Path2D();
  bowl.moveTo(6, 26);
  bowl.quadraticCurveTo(25, 46, 44, 26);
  bowl.closePath();
  wash(ctx, bowl, "#2f2f31", { alpha: 1, edge: 0.4, light: 0.3 });
  wash(ctx, ellipse(25, 26, 19, 5), "#5a2a18", { alpha: 1, edge: 0.3 });
  glow(ctx, 25, 25, 18, "#ff8a3a", 0.6);
  speckle(ctx, rng(3), 10, 22, 30, 6, 16, ["#ff9a4a", "#ffcf7a", "#c2401f"], [0.8, 1.8], 0.9);
});
/** Where a brazier's fire burns (from its anchor). */
export const BRAZIER_FIRE = { dx: 0, dy: -40 };

/** A tall pole with a long banner hanging from its crossbar. */
export function bannerPole(c: Colors = STARK, seed = 1): SpriteDef {
  return spr(`tb-bannerpole-${c.sigil}-${seed}`, 70, 220, 35, 214, (ctx) => {
    shadow(ctx, 35, 214, 14, 4, 0.3);
    line(ctx, curve(35, 214, 35, 8, 0), "#5a4330", 3.4, 1);
    banner(ctx, 14, 24, 42, 120, c, seed % 2 ? 2 : -2);
    wash(ctx, ellipse(35, 7, 3.6, 3.6), "#c9a54a", { alpha: 1, edge: 0.4 });
  });
}

/** A weapon rack: swords, spears and an axe, a shield leaning against it. */
export const WEAPON_RACK: SpriteDef = spr("tb-rack", 120, 96, 60, 90, (ctx) => {
  shadow(ctx, 60, 90, 52, 6, 0.28);
  plank(ctx, 8, 30, 104, 7);
  plank(ctx, 8, 70, 104, 7);
  for (const x of [12, 106]) plank(ctx, x - 4, 20, 8, 70, OAK_DEEP);
  drawArm(ctx, "spear", 24, 86, -0.05);
  drawArm(ctx, "spear", 32, 86, 0.04);
  drawArm(ctx, "sword", 48, 84, 0);
  drawArm(ctx, "sword", 60, 84, 0.02);
  drawArm(ctx, "longsword", 72, 86, -0.02);
  drawArm(ctx, "axe", 92, 84, 0.08);
  drawShield(ctx, 98, 70, STARK, false, 13);
});

/** A practice dummy: a post, a crossbar for arms, a straw body and a sack for a head, a battered shield. */
export const DUMMY: SpriteDef = spr("tb-dummy", 70, 100, 35, 94, (ctx) => {
  const r = rng(77);
  shadow(ctx, 35, 94, 16, 5, 0.3);
  line(ctx, curve(35, 94, 35, 20, 0), "#5a4330", 4, 1);
  line(ctx, curve(12, 44, 58, 44, 0), "#5a4330", 3.4, 1);
  const body = blob(r, 35, 58, 13, 20, 0.12);
  wash(ctx, body, STRAW, { alpha: 1, edge: 0.4, light: 0.35 });
  ctx.save();
  ctx.clip(body);
  for (let i = 0; i < 18; i++) line(ctx, curve(between(r, 22, 48), between(r, 38, 78), between(r, 22, 48), between(r, 38, 78), 2), "#a8843f", 0.8, 0.7);
  ctx.restore();
  for (const y of [48, 66]) line(ctx, curve(23, y, 47, y, 2), "#6b5233", 1.6, 1);
  wash(ctx, ellipse(35, 28, 10, 11), "#c8b48a", { alpha: 1, edge: 0.4, light: 0.3 });
  line(ctx, curve(30, 27, 40, 27, 0), "#6b5233", 1, 0.7);
  drawShield(ctx, 15, 56, { field: "#8c6e4a", charge: "#5a4330", sigil: "none" }, false, 9);
});

/** An archery butt: a straw boss on a stand, its rings painted. */
export const BUTT: SpriteDef = spr("tb-butt", 70, 90, 35, 86, (ctx) => {
  shadow(ctx, 35, 86, 20, 5, 0.3);
  line(ctx, curve(16, 86, 30, 30, 0), "#5a4330", 3, 1);
  line(ctx, curve(54, 86, 40, 30, 0), "#5a4330", 3, 1);
  wash(ctx, ellipse(35, 46, 24, 24), STRAW, { alpha: 1, edge: 0.4, light: 0.3 });
  for (const [rr, col] of [
    [19, "#efe7d6"],
    [14, "#3f5f8a"],
    [9, "#b8342e"],
    [4, "#e8c25a"],
  ] as const)
    wash(ctx, ellipse(35, 46, rr, rr), col, { alpha: 1, edge: 0.3, soft: 0 });
  for (const [ax, ay, ang] of [
    [31, 43, -0.6],
    [41, 50, -0.4],
  ] as const) {
    line(ctx, curve(ax, ay, ax + Math.cos(ang) * 16, ay + Math.sin(ang) * 16, 0), "#7a5a3a", 1.2, 1);
    wash(ctx, poly([[ax + Math.cos(ang) * 14, ay + Math.sin(ang) * 14 - 2], [ax + Math.cos(ang) * 18, ay + Math.sin(ang) * 18], [ax + Math.cos(ang) * 14, ay + Math.sin(ang) * 14 + 2]]), "#e9e6df", { alpha: 1, edge: 0.3, soft: 0 });
  }
});

/** A barrel (or a pair, or three). */
export function barrels(n: 1 | 2 | 3, seed = 1): SpriteDef {
  const W = n === 1 ? 40 : n === 2 ? 70 : 90;
  return spr(`tb-barrels-${n}-${seed}`, W, 70, W / 2, 64, (ctx) => {
    shadow(ctx, W / 2, 64, W / 2 - 4, 6, 0.28);
    const spots = n === 1 ? [[20, 64]] : n === 2 ? [[19, 64], [50, 62]] : [[18, 66], [70, 64], [44, 40]];
    for (const [x, y] of spots as [number, number][]) {
      const b = new Path2D();
      b.moveTo(x - 13, y - 36);
      b.quadraticCurveTo(x - 17, y - 18, x - 13, y);
      b.lineTo(x + 13, y);
      b.quadraticCurveTo(x + 17, y - 18, x + 13, y - 36);
      b.closePath();
      wash(ctx, b, PINE, { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.3 });
      for (const k of [0.2, 0.78]) line(ctx, curve(x - 15, y - 36 + 36 * k, x + 15, y - 36 + 36 * k, 1.2), IRON, 2, 1);
      wash(ctx, ellipse(x, y - 36, 13, 4), shade(PINE, 0.1), { alpha: 1, edge: 0.4 });
    }
    void seed;
  });
}

/** Crates stacked. */
export function crates(seed = 1): SpriteDef {
  return spr(`tb-crates-${seed}`, 80, 80, 40, 74, (ctx) => {
    const r = rng(1300 + seed);
    shadow(ctx, 40, 74, 36, 6, 0.28);
    for (const [x, y, s] of [
      [6, 42, 32],
      [40, 44, 30],
      [20, 12, 30],
    ] as const) {
      plank(ctx, x, y, s, s, pick(r, [PINE, "#9a7a55", "#7f6040"]));
      line(ctx, curve(x + 2, y + 2, x + s - 2, y + s - 2, 0), OAK_DEEP, 1.4, 0.8);
      line(ctx, curve(x + 2, y + s / 2, x + s - 2, y + s / 2, 0), OAK_DEEP, 1, 0.6);
    }
  });
}

/** Sacks of grain against a wall. */
export const SACKS: SpriteDef = spr("tb-sacks", 70, 50, 35, 46, (ctx) => {
  const r = rng(41);
  shadow(ctx, 35, 46, 30, 5, 0.25);
  for (const [x, y] of [
    [18, 44],
    [46, 45],
    [32, 30],
  ] as const) {
    wash(ctx, blob(r, x, y - 12, 14, 13, 0.1), "#cdb88f", { alpha: 1, edge: 0.4, light: 0.35 });
    line(ctx, curve(x - 4, y - 25, x + 4, y - 25, 0), "#8a7450", 1.6, 1);
  }
});

/** Hay heaped, and a fork stuck in it. */
export const HAY: SpriteDef = spr("tb-hay", 90, 60, 45, 54, (ctx) => {
  const r = rng(51);
  shadow(ctx, 45, 54, 40, 6, 0.25);
  wash(ctx, blob(r, 45, 36, 40, 20, 0.15), STRAW, { alpha: 1, edge: 0.35, light: 0.4 });
  for (let i = 0; i < 40; i++) {
    const x = between(r, 10, 80);
    const y = between(r, 20, 52);
    line(ctx, curve(x, y, x + between(r, -6, 6), y + between(r, -4, 4), 1), pick(r, ["#b8903f", "#e2c27a", "#a8843f"]), 0.8, 0.8);
  }
  line(ctx, curve(64, 6, 58, 40, 0), "#6b5233", 2, 1);
});

/** A two-wheeled cart, its shafts down. */
export const CART: SpriteDef = spr("tb-cart", 130, 90, 65, 84, (ctx) => {
  shadow(ctx, 65, 84, 58, 7, 0.28);
  line(ctx, curve(6, 80, 40, 56, 0), OAK_DEEP, 3, 1);
  plank(ctx, 30, 40, 92, 26, PINE);
  for (let x = 34; x < 120; x += 10) line(ctx, curve(x, 42, x, 64, 0), OAK_DEEP, 0.8, 0.6);
  for (const wx of [56, 100]) {
    ctx.strokeStyle = OAK_DEEP;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(wx, 66, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(wx, 66);
      ctx.lineTo(wx + Math.cos(a) * 15, 66 + Math.sin(a) * 15);
      ctx.stroke();
    }
  }
  wash(ctx, blob(rng(5), 76, 36, 30, 10, 0.2), "#cdb88f", { alpha: 1, edge: 0.35, light: 0.3 });
});

/** The yard's well: a stone ring, a little roof, the bucket on its rope. */
export const WELL: SpriteDef = spr("tb-well", 90, 120, 45, 112, (ctx) => {
  const r = rng(61);
  shadow(ctx, 45, 112, 38, 7, 0.28);
  granite(ctx, r, 10, 78, 70, 34, { course: 11, long: 14 });
  wash(ctx, ellipse(45, 78, 35, 8), "#8f8c86", { alpha: 1, edge: 0.4 });
  wash(ctx, ellipse(45, 78, 27, 5), "#1f2a33", { alpha: 1, edge: 0.3 });
  for (const x of [16, 74]) line(ctx, curve(x, 80, x, 26, 0), OAK, 3.2, 1);
  wash(ctx, poly([[4, 32], [45, 6], [86, 32], [80, 36], [45, 14], [10, 36]]), "#5d6470", { alpha: 1, edge: 0.4, light: 0.25 });
  line(ctx, curve(16, 40, 74, 40, 0), OAK_DEEP, 2.6, 1);
  line(ctx, curve(45, 40, 45, 62, 0), "#b9a77a", 0.9, 1);
  wash(ctx, rect(39, 60, 12, 10, 2), PINE, { alpha: 1, edge: 0.4 });
});

/** A woodpile under a lean-to, an axe in the chopping block. */
export const WOODPILE: SpriteDef = spr("tb-woodpile", 110, 80, 55, 74, (ctx) => {
  const r = rng(71);
  shadow(ctx, 55, 74, 50, 6, 0.28);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 7 - row; i++) {
      const x = 14 + i * 12 + row * 6;
      const y = 66 - row * 11;
      wash(ctx, ellipse(x, y, 6.5, 5.5), "#b0895e", { alpha: 1, edge: 0.45, light: 0.3 });
      wash(ctx, ellipse(x, y, 3.4, 2.8), "#d9bf8f", { alpha: 1, edge: 0.3, soft: 0 });
    }
  wash(ctx, rect(86, 52, 20, 22, 4), OAK, { alpha: 1, edge: 0.45, light: 0.3 });
  drawArm(ctx, "axe", 96, 56, 0.7);
  void r;
});

/** A kennel: a little timber house with a straw floor. */
export const KENNEL: SpriteDef = spr("tb-kennel", 120, 100, 60, 94, (ctx) => {
  shadow(ctx, 60, 94, 54, 7, 0.28);
  plank(ctx, 12, 44, 96, 50, PINE);
  for (let x = 16; x < 106; x += 9) line(ctx, curve(x, 46, x, 92, 0), OAK_DEEP, 0.8, 0.6);
  wash(ctx, poly([[4, 48], [60, 10], [116, 48]]), "#5d6470", { alpha: 1, edge: 0.4, light: 0.25 });
  wash(ctx, poly([[44, 94], [44, 66], [60, 56], [76, 66], [76, 94]]), "#2c2622", { alpha: 1, edge: 0.3 });
  speckle(ctx, rng(9), 46, 84, 28, 10, 14, [STRAW, "#a8843f"], [0.8, 1.6], 0.9);
}, { snow: 10 });

/** A stone bench (a seat in the godswood, by the pool). */
export const STONE_BENCH: SpriteDef = spr("tb-stonebench", 90, 40, 45, 36, (ctx) => {
  const r = rng(81);
  shadow(ctx, 45, 36, 40, 5, 0.25);
  granite(ctx, r, 12, 18, 12, 18, { course: 9, long: 12 });
  granite(ctx, r, 66, 18, 12, 18, { course: 9, long: 12 });
  granite(ctx, r, 4, 8, 82, 12, { course: 12, long: 30 });
}, { perch: { edge: 16 } });

// ---------------------------------------------------------------------------
// The halls inside

/** The lord's high seat, carved with direwolves, on the dais. */
export const HIGH_SEAT: SpriteDef = spr("tb-highseat", 80, 120, 40, 112, (ctx) => {
  shadow(ctx, 40, 112, 30, 6, 0.3);
  wash(ctx, rect(10, 10, 60, 74, 6), OAK, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
  wash(ctx, rect(18, 18, 44, 60, 4), "#7c2f2f", { alpha: 1, edge: 0.4, light: 0.35 });
  // Wolf heads on the arms' ends, and on the back.
  for (const x of [8, 72]) {
    wash(ctx, rect(x - 6, 62, 12, 50, 3), OAK_DEEP, { alpha: 1, edge: 0.4, light: 0.3 });
    wash(ctx, ellipse(x, 60, 7, 6), OAK, { alpha: 1, edge: 0.45, light: 0.4 });
    for (const s of [-1, 1]) wash(ctx, poly([[x + s * 2, 56], [x + s * 4.5, 49], [x + s * 6, 57]]), OAK, { alpha: 1, edge: 0.4 });
  }
  wash(ctx, rect(14, 76, 52, 20, 3), shade(OAK, 0.05), { alpha: 1, edge: 0.45, light: 0.3 });
  wash(ctx, rect(16, 96, 48, 16, 2), OAK_DEEP, { alpha: 1, edge: 0.4 });
  wash(ctx, ellipse(40, 8, 12, 8), OAK, { alpha: 1, edge: 0.45, light: 0.4 });
  for (const s of [-1, 1]) wash(ctx, poly([[40 + s * 4, 4], [40 + s * 9, -4], [40 + s * 11, 6]]), OAK, { alpha: 1, edge: 0.4 });
});

/** The dais the high seat stands on: a step of dark boards across the end of the hall. */
export function dais(tiles: number): SpriteDef {
  const W = tiles * 44;
  return spr(`tb-dais-${tiles}`, W, 70, W / 2, 66, (ctx) => {
    const r = rng(91);
    wash(ctx, rect(0, 4, W, 56, 3), "#5a4230", { alpha: 1, edge: 0.4, light: 0.25 });
    for (let y = 10; y < 60; y += 9) line(ctx, curve(2, y, W - 2, y, 0), "#46331f", 0.9, 0.6);
    wash(ctx, rect(0, 56, W, 10, 2), "#3f2e1f", { alpha: 1, edge: 0.4 });
    void r;
  });
}

/** A long trestle table laid for a feast: trenchers, a roast, bread, cups, candles. */
export function feastTable(tiles: number, seed = 1, laid = true): SpriteDef {
  const W = tiles * 44;
  return spr(`tb-feast-${tiles}-${seed}-${laid}`, W, 64, W / 2, 56, (ctx) => {
    const r = rng(1500 + seed);
    shadow(ctx, W / 2, 58, W / 2 - 2, 7, 0.3);
    for (const x of [16, W - 16]) wash(ctx, poly([[x - 10, 58], [x, 32], [x + 10, 58]]), OAK_DEEP, { alpha: 1, edge: 0.4 });
    plank(ctx, 2, 18, W - 4, 20, OAK);
    wash(ctx, rect(2, 36, W - 4, 6, 2), OAK_DEEP, { alpha: 1, edge: 0.4 });
    if (!laid) return;
    // A runner down the middle.
    wash(ctx, rect(10, 22, W - 20, 10, 2), "#cfc4ad", { alpha: 0.9, edge: 0.3 });
    let x = 18;
    while (x < W - 18) {
      const what = r();
      if (what < 0.22) {
        // A roast on its board.
        wash(ctx, ellipse(x + 8, 24, 12, 6), "#7c5b3f", { alpha: 1, edge: 0.4 });
        wash(ctx, ellipse(x + 8, 21, 9, 5), "#a8623a", { alpha: 1, edge: 0.45, light: 0.5 });
        x += 30;
      } else if (what < 0.45) {
        // Bread.
        wash(ctx, ellipse(x + 5, 23, 7, 4.5), "#d7a960", { alpha: 1, edge: 0.45, light: 0.5 });
        x += 18;
      } else if (what < 0.7) {
        // A cup, and a jug.
        wash(ctx, rect(x, 14, 6, 9, 2), "#9a9a9e", { alpha: 1, edge: 0.4, light: 0.4 });
        wash(ctx, rect(x + 9, 10, 8, 13, 3), "#b98a5a", { alpha: 1, edge: 0.45, light: 0.4 });
        x += 22;
      } else if (what < 0.85) {
        // A candle.
        wash(ctx, rect(x + 2, 8, 4, 14, 1), "#efe6cf", { alpha: 1, edge: 0.3 });
        glow(ctx, x + 4, 6, 9, "#ffcf7a", 0.6);
        wash(ctx, ellipse(x + 4, 5.5, 1.6, 2.6), "#ffd27a", { alpha: 1, edge: 0.1, soft: 0 });
        x += 16;
      } else {
        // Apples in a bowl.
        wash(ctx, ellipse(x + 6, 24, 9, 4), "#8a6a4a", { alpha: 1, edge: 0.4 });
        for (const dx of [2, 6, 10]) wash(ctx, ellipse(x + dx, 20, 2.8, 2.6), pick(r, ["#b8342e", "#c9a23a", "#9ab04a"]), { alpha: 1, edge: 0.3 });
        x += 22;
      }
    }
  });
}

/** A bench, along a table. */
export function bench(tiles: number): SpriteDef {
  const W = tiles * 44;
  return spr(`tb-bench-${tiles}`, W, 30, W / 2, 26, (ctx) => {
    shadow(ctx, W / 2, 27, W / 2 - 4, 4, 0.25);
    for (const x of [14, W - 14]) wash(ctx, rect(x - 3, 12, 6, 14, 1), OAK_DEEP, { alpha: 1, edge: 0.4 });
    plank(ctx, 2, 6, W - 4, 9, OAK);
  });
}

/** A great banner hung on the wall (drawn against the wall's face). */
export function wallBanner(c: Colors = STARK, h = 120): SpriteDef {
  return spr(`tb-wallbanner-${c.sigil}-${c.field}-${h}`, 60, h + 16, 30, h + 12, (ctx) => {
    banner(ctx, 9, 6, 42, h, c, 0);
  });
}

/** A torch in an iron sconce on the wall (its flame drawn live). */
export const SCONCE: SpriteDef = spr("tb-sconce", 30, 50, 15, 46, (ctx) => {
  wash(ctx, rect(11, 28, 8, 18, 2), IRON, { alpha: 1, edge: 0.4, light: 0.3 });
  line(ctx, curve(15, 32, 15, 12, 0), "#6b4e36", 3, 1);
  wash(ctx, ellipse(15, 12, 4, 3), "#3a2a1e", { alpha: 1, edge: 0.3 });
});
export const SCONCE_FIRE = { dx: 0, dy: -36 };

/** A wolf pelt spread on the floor. */
export function pelt(seed = 1, col = "#9a948a"): SpriteDef {
  return spr(`tb-pelt-${seed}-${col}`, 120, 70, 60, 50, (ctx) => {
    const r = rng(1700 + seed);
    const p = new Path2D();
    p.moveTo(20, 30);
    p.quadraticCurveTo(10, 10, 30, 12);
    p.quadraticCurveTo(60, 2, 90, 12);
    p.quadraticCurveTo(112, 10, 102, 32);
    p.quadraticCurveTo(116, 52, 92, 54);
    p.quadraticCurveTo(60, 66, 28, 54);
    p.quadraticCurveTo(4, 52, 20, 30);
    wash(ctx, p, col, { alpha: 1, edge: 0.4, light: 0.35, grainAmt: 0.3 });
    ctx.save();
    ctx.clip(p);
    for (let i = 0; i < 90; i++) {
      const x = between(r, 10, 110);
      const y = between(r, 6, 62);
      line(ctx, curve(x, y, x + between(r, -3, 3), y + between(r, 2, 5), 0.5), shade(col, between(r, -0.25, 0.2)), 0.8, 0.6);
    }
    ctx.restore();
    // The head at one end.
    wash(ctx, ellipse(108, 32, 10, 8), shade(col, -0.05), { alpha: 1, edge: 0.4, light: 0.3 });
    wash(ctx, ellipse(116, 33, 5, 3.5), shade(col, -0.2), { alpha: 1, edge: 0.3 });
  });
}

/** A great stone hearth with a fire (the flames are drawn live over it). */
export function greatHearth(w = 170): SpriteDef {
  const H = 190;
  return spr(`tb-greathearth-${w}`, w, H, w / 2, H - 6, (ctx) => {
    const r = rng(1900);
    shadow(ctx, w / 2, H - 6, w / 2 - 4, 6, 0.3);
    granite(ctx, r, 6, 18, w - 12, H - 24, { course: 14, long: 22, tint: 0.02 });
    // The opening, soot-black.
    const open = new Path2D();
    open.moveTo(30, H - 8);
    open.lineTo(30, 86);
    open.quadraticCurveTo(w / 2, 64, w - 30, 86);
    open.lineTo(w - 30, H - 8);
    open.closePath();
    wash(ctx, open, "#221d1b", { alpha: 1, edge: 0.3 });
    glow(ctx, w / 2, H - 40, 54, "#ff9a40", 0.55);
    // Andirons and logs.
    for (const dx of [-26, 0, 22]) wash(ctx, rect(w / 2 + dx - 14, H - 26, 30, 9, 4), "#5e4330", { alpha: 1, edge: 0.4, light: 0.3 });
    // The mantel, with a carved wolf at its middle.
    wash(ctx, rect(0, 56, w, 16, 3), "#9d998f", { alpha: 1, edge: 0.45, light: 0.35 });
    wash(ctx, ellipse(w / 2, 52, 12, 9), "#b4b0a7", { alpha: 1, edge: 0.45, light: 0.35 });
    for (const s of [-1, 1]) wash(ctx, poly([[w / 2 + s * 3, 46], [w / 2 + s * 7, 38], [w / 2 + s * 9, 48]]), "#b4b0a7", { alpha: 1, edge: 0.4 });
  });
}
export const HEARTH_FIRE = { dx: 0, dy: -38 };

/** A wall of books and scrolls, a maester's. */
export const BOOKSHELF: SpriteDef = spr("tb-books", 100, 130, 50, 124, (ctx) => {
  const r = rng(2100);
  shadow(ctx, 50, 124, 46, 5, 0.25);
  wash(ctx, rect(4, 4, 92, 120, 3), OAK_DEEP, { alpha: 1, edge: 0.45, light: 0.25 });
  for (let row = 0; row < 4; row++) {
    const y = 10 + row * 28;
    wash(ctx, rect(8, y, 84, 24, 1), "#2e241c", { alpha: 1, edge: 0.2 });
    let x = 10;
    while (x < 88) {
      if (r() < 0.25) {
        // Scrolls, piled.
        for (let k = 0; k < 3; k++) wash(ctx, ellipse(x + 6, y + 20 - k * 5, 6, 2.4), "#e6dcc3", { alpha: 1, edge: 0.4 });
        x += 14;
      } else {
        const bw = between(r, 4, 7);
        const bh = between(r, 15, 22);
        wash(ctx, rect(x, y + 24 - bh, bw, bh, 1), pick(r, ["#7a2f2f", "#3f5a3a", "#3e4f6e", "#8a6a3a", "#5a4a6a", "#6e4a2e"]), { alpha: 1, edge: 0.4, light: 0.3 });
        x += bw + 0.8;
      }
    }
    plank(ctx, 6, y + 24, 88, 4, OAK);
  }
});

/** The ravens' cage, a raven or two in it. */
export const RAVEN_CAGE: SpriteDef = spr("tb-ravens", 60, 90, 30, 86, (ctx) => {
  shadow(ctx, 30, 86, 18, 4, 0.25);
  line(ctx, curve(30, 86, 30, 54, 0), OAK_DEEP, 3, 1);
  const cage = new Path2D();
  cage.moveTo(10, 54);
  cage.lineTo(10, 22);
  cage.quadraticCurveTo(30, 0, 50, 22);
  cage.lineTo(50, 54);
  cage.closePath();
  wash(ctx, cage, "rgba(60,60,64,0.15)", { alpha: 1, edge: 0 });
  for (const [bx, by] of [
    [24, 44],
    [37, 36],
  ] as const) {
    wash(ctx, ellipse(bx, by, 6, 4.4), "#1f1d22", { alpha: 1, edge: 0.3 });
    wash(ctx, ellipse(bx - 4.5, by - 3.6, 3, 2.8), "#1f1d22", { alpha: 1, edge: 0.3 });
    line(ctx, curve(bx - 7, by - 3.6, bx - 10, by - 2.6, 0), "#3b3a3f", 1.1, 1);
  }
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.2;
  for (let x = 12; x <= 48; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 54);
    ctx.lineTo(x, 22 - Math.sin(((x - 10) / 40) * Math.PI) * 18);
    ctx.stroke();
  }
  ctx.stroke(cage);
});

/** A writing desk, a candle, a letter half written, the seal and wax. */
export const DESK: SpriteDef = spr("tb-desk", 90, 70, 45, 64, (ctx) => {
  shadow(ctx, 45, 64, 40, 5, 0.25);
  for (const x of [10, 80]) wash(ctx, rect(x - 3, 30, 6, 34, 1), OAK_DEEP, { alpha: 1, edge: 0.4 });
  plank(ctx, 2, 24, 86, 10, OAK);
  wash(ctx, rect(24, 14, 26, 12, 1), "#efe6cf", { alpha: 1, edge: 0.4 });
  for (let y = 17; y < 24; y += 2.2) line(ctx, curve(27, y, 46, y, 0), "#6a5a4a", 0.5, 0.6);
  wash(ctx, rect(60, 6, 4, 18, 1), "#efe6cf", { alpha: 1, edge: 0.3 });
  glow(ctx, 62, 4, 10, "#ffcf7a", 0.6);
  wash(ctx, ellipse(62, 3, 1.6, 2.6), "#ffd27a", { alpha: 1, edge: 0.1, soft: 0 });
  wash(ctx, ellipse(74, 22, 3, 2), "#a3251f", { alpha: 1, edge: 0.3 });
});

/** A plain straw pallet and fur blankets: a bed in a castle chamber. */
export const CHAMBER_BED: SpriteDef = spr("tb-bed", 100, 130, 50, 124, (ctx) => {
  const r = rng(2300);
  shadow(ctx, 50, 124, 46, 6, 0.3);
  wash(ctx, rect(4, 4, 92, 40, 4), OAK_DEEP, { alpha: 1, edge: 0.45, light: 0.3 });
  for (const x of [8, 92]) wash(ctx, ellipse(x, 6, 6, 6), OAK, { alpha: 1, edge: 0.4 });
  plank(ctx, 4, 36, 92, 86, OAK);
  wash(ctx, rect(10, 40, 80, 76, 6), "#e8dfcb", { alpha: 1, edge: 0.4, light: 0.3 });
  wash(ctx, rect(18, 44, 64, 18, 8), "#f4eedd", { alpha: 1, edge: 0.4, light: 0.4 });
  const fur = blob(r, 50, 94, 46, 26, 0.08, 14);
  wash(ctx, fur, "#8f8579", { alpha: 1, edge: 0.4, light: 0.35 });
  ctx.save();
  ctx.clip(fur);
  for (let i = 0; i < 60; i++) {
    const x = between(r, 6, 96);
    const y = between(r, 68, 120);
    line(ctx, curve(x, y, x + between(r, -2, 2), y + 3, 0), "#6f665b", 0.7, 0.6);
  }
  ctx.restore();
});

/** A chest at the bed's foot. */
export const CHEST: SpriteDef = spr("tb-chest", 70, 50, 35, 46, (ctx) => {
  shadow(ctx, 35, 46, 32, 5, 0.25);
  plank(ctx, 4, 16, 62, 30, OAK);
  wash(ctx, rect(2, 10, 66, 10, 4), shade(OAK, 0.06), { alpha: 1, edge: 0.45, light: 0.3 });
  for (const x of [14, 56]) wash(ctx, rect(x - 2, 10, 4, 36, 1), IRON, { alpha: 1, edge: 0.3 });
  wash(ctx, rect(31, 22, 8, 8, 1), "#b8944a", { alpha: 1, edge: 0.4 });
});

/** An iron ring of candles hung from the rafters (its flames drawn live), seen from below. */
export const CHANDELIER: SpriteDef = spr("tb-chandelier", 110, 50, 55, 46, (ctx) => {
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(55, 30, 46, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    wash(ctx, rect(55 + Math.cos(a) * 46 - 2, 30 + Math.sin(a) * 12 - 10, 4, 10, 1), "#efe6cf", { alpha: 1, edge: 0.3 });
  }
});

/** A statue of a King of Winter on his throne, a sword across his knees (in the crypts). */
export const KING_STATUE: SpriteDef = spr("tb-king", 80, 140, 40, 132, (ctx) => {
  const r = rng(2500);
  shadow(ctx, 40, 132, 32, 6, 0.3);
  granite(ctx, r, 8, 90, 64, 42, { course: 14, long: 20, tint: -0.1 });
  wash(ctx, rect(14, 34, 52, 60, 6), "#7b7a76", { alpha: 1, edge: 0.4, light: 0.3 });
  wash(ctx, ellipse(40, 26, 12, 13), "#86857f", { alpha: 1, edge: 0.4, light: 0.35 });
  line(ctx, curve(12, 78, 68, 78, 0), "#5f5e5a", 3.4, 1);
  wash(ctx, poly([[28, 16], [32, 6], [36, 14], [40, 4], [44, 14], [48, 6], [52, 16]]), "#6f6e6a", { alpha: 1, edge: 0.4 });
});

// ---------------------------------------------------------------------------
// Along the road, and for the fallen

/** A wooden signpost at a fork in the road: two arms, one pointing on. */
export const SIGNPOST: SpriteDef = spr("tb-signpost", 90, 110, 45, 104, (ctx) => {
  shadow(ctx, 45, 104, 22, 5, 0.25);
  wash(ctx, rect(41, 20, 8, 86, 2), OAK_DEEP, { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.35 });
  const arm = (y: number, dir: 1 | -1, w: number) => {
    const p = new Path2D();
    const x0 = 45 - dir * 6;
    const x1 = 45 + dir * w;
    p.moveTo(x0, y);
    p.lineTo(x1 - dir * 8, y);
    p.lineTo(x1, y + 8);
    p.lineTo(x1 - dir * 8, y + 16);
    p.lineTo(x0, y + 16);
    p.closePath();
    wash(ctx, p, PINE, { alpha: 1, edge: 0.45, light: 0.35, grainAmt: 0.4 });
    // The carved letters, worn: just their shadows at this size.
    for (let i = 0; i < 4; i++) wash(ctx, rect(Math.min(x0, x1) + 8 + i * (w / 5), y + 6, w / 8, 3, 1), "#4a3626", { alpha: 0.5, edge: 0.3, soft: 0 });
  };
  arm(26, 1, 40);
  arm(48, -1, 36);
  wash(ctx, ellipse(45, 22, 6, 3), "#e8e2d6", { alpha: 0.6, edge: 0.3 });
}, { snow: 2.2 });

/** A cairn of grey stones under the trees, for a beast that fell. */
export const CAIRN: SpriteDef = spr("tb-cairn", 70, 60, 35, 54, (ctx) => {
  const r = rng(7700);
  shadow(ctx, 35, 54, 30, 6, 0.28);
  const stones: [number, number, number][] = [
    [20, 48, 11],
    [36, 50, 12],
    [51, 48, 10],
    [27, 38, 10],
    [44, 38, 10],
    [35, 28, 9],
    [35, 19, 6],
  ];
  for (const [x, y, s] of stones) wash(ctx, blob(r, x, y, s, s * 0.72, 0.18), pick(r, ["#8d8b86", "#9d9a93", "#7d7b77", "#a8a49b"]), { alpha: 1, edge: 0.45, light: 0.45, grainAmt: 0.35 });
  speckle(ctx, r, 10, 14, 50, 40, 22, ["#6f7a5c", "#7d8a66"], [0.5, 1.4], 0.4);
}, { snow: 3 });

/** A plain three-legged stool (to sit on by the fire). */
export const STOOL: SpriteDef = spr("tb-stool", 40, 34, 20, 30, (ctx) => {
  shadow(ctx, 20, 30, 15, 4, 0.22);
  for (const x of [9, 20, 31]) wash(ctx, rect(x - 2, 14, 4, 16, 1), OAK_DEEP, { alpha: 1, edge: 0.3 });
  wash(ctx, ellipse(20, 13, 16, 6), PINE, { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.35 });
});

/** A window in a castle wall, seen from inside: deep stone reveal, the cold white light of snow beyond. */
export function castleWindow(seed = 1): SpriteDef {
  return spr(`tb-window-${seed}`, 60, 90, 30, 86, (ctx) => {
    const r = rng(7800 + seed);
    granite(ctx, r, 2, 4, 56, 80, { course: 12, long: 16, tint: 0.04 });
    const p = new Path2D();
    p.moveTo(16, 80);
    p.lineTo(16, 30);
    p.arc(30, 30, 14, Math.PI, 0);
    p.lineTo(44, 80);
    p.closePath();
    wash(ctx, p, "#d9e3ec", { alpha: 1, edge: 0.2, light: 0.7 });
    glow(ctx, 30, 50, 26, "#eef4fb", 0.5);
    line(ctx, curve(30, 18, 30, 80, 0), IRON, 1.2, 0.8);
    line(ctx, curve(16, 50, 44, 50, 0), IRON, 1.2, 0.8);
    wash(ctx, rect(10, 78, 40, 6, 1), "#b9b4a8", { alpha: 1, edge: 0.3, light: 0.4 });
  });
}
