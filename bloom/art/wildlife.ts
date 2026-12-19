/*
 * The estate's wild creatures, drawn live (so they breathe, blink and move): a fox, a
 * hedgehog, a red squirrel, a roe deer and her fawn, ducks and ducklings, a tawny owl,
 * doves, nine butterflies, and the little lights and wings of the air (fireflies, moths,
 * bees, dragonflies). Like everything in the garden, they are always content.
 */
import { rgba, shade } from "../engine/core";
import { curve, ellipse, glow, leaf, line, poly, shadow, type Ctx } from "../engine/paint";
import type { ButterflySpecies } from "../content/areas/types";

function fill(ctx: Ctx, p: Path2D, col: string, edge = 0.35) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.fill(p);
  if (edge > 0) {
    ctx.globalAlpha = edge;
    ctx.strokeStyle = shade(col, -0.35);
    ctx.lineWidth = 0.8;
    ctx.stroke(p);
  }
  ctx.restore();
}
const eye = (ctx: Ctx, x: number, y: number, r: number, blink: boolean, col = "#2b221d") => {
  ctx.fillStyle = col;
  ctx.beginPath();
  if (blink) ctx.ellipse(x, y, r * 1.2, r * 0.3, 0, 0, Math.PI * 2);
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (!blink && r > 0.8) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
};
const blinking = (t: number, seed = 0) => Math.sin(t * 0.6 + seed) > 0.975;

// ---------------------------------------------------------------------------
// The fox: russet, white bib and tail tip, dark socks

export type WalkerPose = "sit" | "walk" | "sleep";

export function drawFox(ctx: Ctx, x: number, y: number, o: { pose: WalkerPose; dir: number; t: number; step: number }) {
  const fur = "#d0794a";
  const deep = "#a95a35";
  const white = "#fbf3e6";
  const sock = "#4a3328";
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  shadow(ctx, 0, 1, o.pose === "walk" ? 18 : 14, 4, 0.28);
  if (o.pose === "sleep") {
    const b = 1 + Math.sin(o.t * 1.6) * 0.03;
    fill(ctx, ellipse(0, -7, 15 * b, 8 * b), fur);
    // The tail wrapped round, white tip at the nose.
    const tail = new Path2D();
    tail.moveTo(-13, -4);
    tail.quadraticCurveTo(-6, 5, 10, 1);
    ctx.save();
    ctx.lineCap = "round";
    line(ctx, tail, deep, 7, 1);
    line(ctx, tail, fur, 5, 1);
    ctx.restore();
    fill(ctx, ellipse(11, 0.5, 3.4, 2.6), white, 0.2);
    fill(ctx, ellipse(9, -10, 6.4, 5.4), fur);
    for (const s of [-1, 1]) {
      const ear = new Path2D();
      ear.moveTo(9 + s * 2 - 2.4, -13);
      ear.lineTo(9 + s * 3.4, -18);
      ear.lineTo(9 + s * 2 + 2.4, -13.5);
      ear.closePath();
      fill(ctx, ear, deep);
    }
    line(ctx, curve(7, -10, 10, -10, 1), "#3e2f27", 0.9, 0.9);
    ctx.restore();
    return;
  }
  if (o.pose === "walk") {
    const s = Math.sin(o.step * Math.PI * 2);
    for (const [lx, ph] of [
      [-9, s],
      [-5, -s],
      [6, -s],
      [10, s],
    ] as const) {
      line(ctx, curve(lx, -10, lx + ph * 3, -1, 0), fur, 3, 1);
      line(ctx, curve(lx + ph * 2.4, -4, lx + ph * 3, -0.5, 0), sock, 3, 1);
    }
    const tail = new Path2D();
    tail.moveTo(-13, -13);
    tail.quadraticCurveTo(-22, -12 + Math.sin(o.t * 3) * 2, -27, -6);
    ctx.save();
    line(ctx, tail, deep, 7.5, 1);
    line(ctx, tail, fur, 5.5, 1);
    ctx.restore();
    fill(ctx, ellipse(-27, -6, 3, 2.6), white, 0.2);
    fill(ctx, ellipse(0, -13, 14, 6.5), fur);
    fill(ctx, ellipse(4, -10, 7, 3.4), white, 0.15);
    // Head, pointed muzzle.
    const head = new Path2D();
    head.moveTo(9, -22);
    head.quadraticCurveTo(15, -24, 23, -16);
    head.quadraticCurveTo(16, -12, 10, -13);
    head.closePath();
    fill(ctx, head, fur);
    fill(ctx, ellipse(19, -15, 4.4, 2), white, 0.2);
    for (const ex of [11, 15]) {
      const ear = new Path2D();
      ear.moveTo(ex - 2.4, -21);
      ear.lineTo(ex, -28);
      ear.lineTo(ex + 2.6, -21.5);
      ear.closePath();
      fill(ctx, ear, deep);
    }
    eye(ctx, 16, -19, 1, blinking(o.t, 1));
    ctx.fillStyle = "#2b221d";
    ctx.beginPath();
    ctx.arc(23, -16, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Sitting up, tail curled round its paws.
  const tail = new Path2D();
  tail.moveTo(-6, -2);
  tail.quadraticCurveTo(-20, -2, -16 + Math.sin(o.t * 1.2) * 2, -14);
  line(ctx, tail, deep, 8, 1);
  line(ctx, tail, fur, 6, 1);
  fill(ctx, ellipse(-16 + Math.sin(o.t * 1.2) * 2, -14, 3, 2.6), white, 0.2);
  const body = new Path2D();
  body.moveTo(-9, 0);
  body.quadraticCurveTo(-12, -16, -4, -22);
  body.lineTo(5, -22);
  body.quadraticCurveTo(12, -16, 9, 0);
  body.closePath();
  fill(ctx, body, fur);
  fill(ctx, ellipse(1, -12, 4.6, 8), white, 0.15);
  for (const px of [-3.4, 3.4]) {
    line(ctx, curve(px, -8, px, -1, 0), fur, 3, 1);
    fill(ctx, ellipse(px, -0.5, 2.4, 1.6), sock, 0.2);
  }
  // Head with big ears and a pointed white muzzle.
  fill(ctx, ellipse(0, -27, 7.6, 6.4), fur);
  for (const s of [-1, 1]) {
    const ear = new Path2D();
    ear.moveTo(s * 2.5 - 2.6, -31);
    ear.lineTo(s * 6, -39);
    ear.lineTo(s * 6.6 + 1, -29);
    ear.closePath();
    fill(ctx, ear, deep);
    const inner = new Path2D();
    inner.moveTo(s * 3.4 - 1, -31.5);
    inner.lineTo(s * 5.6, -37);
    inner.lineTo(s * 5.8, -30.5);
    inner.closePath();
    fill(ctx, inner, "#3a2a22", 0);
  }
  const muzzle = new Path2D();
  muzzle.moveTo(-5, -26);
  muzzle.quadraticCurveTo(0, -18, 5, -26);
  muzzle.quadraticCurveTo(0, -24, -5, -26);
  fill(ctx, muzzle, white, 0.2);
  const blink = blinking(o.t, 1);
  eye(ctx, -3, -28, 1.1, blink);
  eye(ctx, 3, -28, 1.1, blink);
  ctx.fillStyle = "#2b221d";
  ctx.beginPath();
  ctx.ellipse(0, -21.5, 1.4, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The hedgehog: a little brown dome of prickles, a pointed nose

export function drawHedgehog(ctx: Ctx, x: number, y: number, o: { pose: WalkerPose; dir: number; t: number; step: number }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  shadow(ctx, 0, 1, 11, 3, 0.28);
  const curled = o.pose === "sleep";
  const bob = o.pose === "walk" ? Math.abs(Math.sin(o.step * Math.PI * 2)) * 1 : 0;
  ctx.translate(0, -bob);
  if (!curled) {
    // Face and feet peeping out.
    const s = Math.sin(o.step * Math.PI * 2);
    for (const [lx, ph] of [
      [-5, s],
      [4, -s],
    ] as const) line(ctx, curve(lx, -3, lx + ph * 1.6, 0, 0), "#7a5c48", 2, 1);
    const face = new Path2D();
    face.moveTo(4, -9);
    face.quadraticCurveTo(13, -8, 14, -4);
    face.quadraticCurveTo(9, -1, 3, -2);
    face.closePath();
    fill(ctx, face, "#d9bc98");
    ctx.fillStyle = "#2b221d";
    ctx.beginPath();
    ctx.arc(14, -4.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, 9.5, -6.4, 0.9, blinking(o.t, 2));
  }
  // The prickly back: layered strokes over a dome.
  const breathe = curled ? 1 + Math.sin(o.t * 1.6) * 0.04 : 1;
  fill(ctx, ellipse(curled ? 0 : -1, -6, (curled ? 9.5 : 10) * breathe, (curled ? 7.5 : 7) * breathe), "#7a5a40");
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const a = Math.PI + (i / 25) * Math.PI;
    const r0 = 4 + (i % 3);
    const sx = Math.cos(a) * r0 - (curled ? 0 : 1);
    const sy = -6 + Math.sin(a) * r0 * 0.75;
    const ex = Math.cos(a) * (r0 + 6) - (curled ? 0 : 2);
    const ey = -6 + Math.sin(a) * (r0 + 5) * 0.8;
    line(ctx, curve(sx, sy, ex, ey, 0), i % 2 ? "#4e3a2b" : "#c9ab86", 1.1, 0.9);
  }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The red squirrel: tufted ears, a great curled tail

export function drawSquirrel(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; hop: number; sitting: boolean; reach?: number }) {
  const fur = "#c2623c";
  const light = "#f2dcc2";
  // (A low, easy bound, not a spring: a little higher only for a longer one, keeping up with her.)
  const lift = Math.sin(o.hop * Math.PI) * Math.min(7, Math.max(4, 2.5 + (o.reach ?? 18) * 0.1));
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 1, 7 - lift * 0.3, 2.4, 0.26);
  ctx.translate(0, -lift);
  ctx.scale(o.dir, 1);
  // Tail: a big S-curve, swaying slowly as it sits, and streaming out a little as it bounds.
  const flick = o.sitting ? Math.sin(o.t * 1.1) * 1.1 : Math.sin(o.hop * Math.PI) * 1.6;
  const tail = new Path2D();
  tail.moveTo(-3, -3);
  tail.bezierCurveTo(-14, -4, -12, -18 + flick, -6, -20);
  line(ctx, tail, shade(fur, -0.15), 7, 1);
  line(ctx, tail, fur, 5, 1);
  if (o.sitting) {
    // (Breathing, gently, as it sits.)
    const b = 1 + Math.sin(o.t * 2.4) * 0.03;
    fill(ctx, ellipse(0, -7, 5 * b, 6.5), fur);
    fill(ctx, ellipse(1.4, -6, 2.6, 4.4), light, 0.15);
    // Paws held up, with something to nibble.
    fill(ctx, ellipse(4, -9, 1.8, 1.6), "#8a6a3e", 0.3);
    fill(ctx, ellipse(1.5, -14.5, 4, 3.6), fur);
    for (const ex of [0, 2.6]) {
      const ear = new Path2D();
      ear.moveTo(ex - 1.3, -17);
      ear.lineTo(ex - 0.2, -21.5);
      ear.lineTo(ex + 1.2, -17.4);
      ear.closePath();
      fill(ctx, ear, fur);
    }
    eye(ctx, 3, -15, 0.9, blinking(o.t, 3));
  } else {
    fill(ctx, ellipse(1, -5, 6.5, 4), fur);
    fill(ctx, ellipse(6, -8, 3.4, 3), fur);
    const ear = new Path2D();
    ear.moveTo(5, -10);
    ear.lineTo(6, -14);
    ear.lineTo(7, -10.4);
    ear.closePath();
    fill(ctx, ear, fur);
    eye(ctx, 7.4, -8.6, 0.8, false);
    line(ctx, curve(-2, -2, -2, 0, 0), fur, 2, 1);
    line(ctx, curve(4, -2, 5, 0, 0), fur, 2, 1);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The roe deer (and her spotted fawn)

export type DeerPose = "stand" | "walk" | "graze" | "rest";

export function drawDeer(ctx: Ctx, x: number, y: number, o: { pose: DeerPose; dir: number; t: number; step: number; fawn?: boolean }) {
  const k = o.fawn ? 0.66 : 1;
  const coat = o.fawn ? "#c78f5e" : "#b98256";
  const light = "#f4e6d0";
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir * k, k);
  shadow(ctx, 0, 1, 20, 4, 0.26);
  if (o.pose === "rest") {
    fill(ctx, ellipse(0, -9, 17, 8.5), coat);
    fill(ctx, ellipse(-12, -8, 4, 3.4), light, 0.15);
    // Neck up, head turned.
    line(ctx, curve(10, -12, 13, -24, 1), coat, 6, 1);
    deerHead(ctx, 14, -26, o.t, o.fawn ?? false);
    if (o.fawn) spots(ctx, 0, -11);
    ctx.restore();
    return;
  }
  const walking = o.pose === "walk";
  const s = walking ? Math.sin(o.step * Math.PI * 2) : 0;
  for (const [lx, ph] of [
    [-10, s],
    [-7, -s],
    [8, -s],
    [11, s],
  ] as const) {
    line(ctx, curve(lx, -18, lx + ph * 3, -1, 0), shade(coat, -0.1), 2.6, 1);
    line(ctx, curve(lx + ph * 2.6, -3, lx + ph * 3, 0, 0), "#3e2f27", 2.4, 1);
  }
  fill(ctx, ellipse(0, -21, 15, 7.5), coat);
  fill(ctx, ellipse(-13, -22, 4, 4.4), light, 0.15);
  fill(ctx, ellipse(2, -16.5, 9, 2.6), light, 0);
  if (o.fawn) spots(ctx, 0, -22);
  if (o.pose === "graze") {
    line(ctx, curve(11, -24, 17, -8, 2), coat, 6, 1);
    deerHead(ctx, 18, -6, o.t, o.fawn ?? false, true);
  } else {
    line(ctx, curve(11, -24, 14, -36, -1), coat, 6, 1);
    deerHead(ctx, 15, -38, o.t, o.fawn ?? false);
  }
  ctx.restore();
}

function spots(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = "rgba(255,250,236,0.85)";
  for (const [dx, dy] of [
    [-6, -3],
    [-1, -4],
    [4, -3],
    [-8, 1],
    [-3, 0],
    [2, 0],
    [7, -1],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function deerHead(ctx: Ctx, x: number, y: number, t: number, fawn: boolean, down = false) {
  const coat = fawn ? "#c78f5e" : "#b98256";
  const head = new Path2D();
  head.moveTo(x - 4, y - 3);
  head.quadraticCurveTo(x + 2, y - 6, x + (down ? 6 : 9), y + (down ? 4 : 1));
  head.quadraticCurveTo(x + 2, y + 4, x - 4, y + 2);
  head.closePath();
  fill(ctx, head, coat);
  // Big soft ears.
  for (const [ex, a] of [
    [-3, -0.7],
    [0, -0.25 + (Math.sin(t * 0.8) > 0.95 ? 0.3 : 0)],
  ] as const) {
    ctx.save();
    ctx.translate(x + ex, y - 3);
    ctx.rotate(a);
    fill(ctx, ellipse(0, -4, 2.2, 4.6), coat);
    fill(ctx, ellipse(0, -4, 1, 3.2), "#e8c9b0", 0);
    ctx.restore();
  }
  eye(ctx, x + 2, y - 1.5, 1.1, blinking(t, 4));
  ctx.fillStyle = "#2b221d";
  ctx.beginPath();
  ctx.arc(x + (down ? 6 : 9), y + (down ? 4 : 1), 1, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Ducks on the water (a mother and her ducklings)

export function drawDuck(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; young?: boolean; seed?: number; dip?: number }) {
  const k = o.young ? 0.5 : 1;
  const bob = Math.sin(o.t * 2 + (o.seed ?? 0)) * 0.8;
  const dip = o.young ? 0 : Math.max(0, Math.min(1, o.dip ?? 0));
  ctx.save();
  ctx.translate(x, y + bob);
  // Ripples around it (wider while it's dabbling).
  ctx.strokeStyle = "rgba(240,248,248,0.55)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12 * k * (1 + dip * 0.35), 3.4 * k * (1 + dip * 0.35), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.scale(o.dir * k, k);
  if (dip > 0) {
    // Dabbling: tipped up, head under the water and tail to the sky (only what's above the water shows).
    ctx.beginPath();
    ctx.rect(-40, -44, 80, 44.5);
    ctx.clip();
    ctx.translate(4 * dip, 1.5 * dip);
    ctx.rotate(dip * 1.15);
  }
  if (o.young) {
    fill(ctx, ellipse(0, -3, 7, 4.6), "#e9cf6a");
    fill(ctx, ellipse(5, -8, 4, 3.6), "#efd77c");
    ctx.fillStyle = "#e39a4a";
    ctx.beginPath();
    ctx.ellipse(9, -7.6, 2, 1, 0, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, 6, -9, 1, false);
  } else {
    // A mallard duck: speckled brown, a blue wing patch.
    fill(ctx, ellipse(0, -4, 11, 6), "#9c7552");
    const tail = new Path2D();
    tail.moveTo(-9, -6);
    tail.lineTo(-15, -9);
    tail.lineTo(-10, -2);
    tail.closePath();
    fill(ctx, tail, "#8a6648");
    fill(ctx, ellipse(-1, -5, 6, 3), "#7a5a3e", 0.2);
    fill(ctx, ellipse(-2, -4, 3, 1.3), "#4f78b0", 0);
    ctx.fillStyle = "rgba(255,240,220,0.35)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-6 + (i % 5) * 3, -6 + Math.floor(i / 5) * 3, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    line(ctx, curve(7, -6, 9, -12, 1), "#9c7552", 4.6, 1);
    fill(ctx, ellipse(10, -14, 4.2, 3.6), "#a07a56");
    const bill = new Path2D();
    bill.moveTo(13, -14.5);
    bill.quadraticCurveTo(18, -14, 17.5, -12);
    bill.quadraticCurveTo(15, -12, 13, -13);
    bill.closePath();
    fill(ctx, bill, "#e0a25a");
    eye(ctx, 11, -15, 1, blinking(o.t, o.seed ?? 5));
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The tawny owl, on its branch

export function drawOwl(ctx: Ctx, x: number, y: number, o: { t: number; look: number; ruffle: number }) {
  const feathers = "#a6774c";
  const face = "#d9b88c";
  const r = Math.sin(o.ruffle * Math.PI) * 1.5;
  ctx.save();
  ctx.translate(x, y);
  // The branch it sits on.
  line(ctx, curve(-16, 1, 16, 0, 1), "#6b4e34", 3.2, 1);
  for (const s of [-1, 1]) line(ctx, curve(s * 3, -1, s * 3.6, 1, 0), "#c99a4a", 1.4, 1);
  fill(ctx, ellipse(0, -9, 8 + r, 10 + r), feathers);
  // Speckles and a soft chest.
  fill(ctx, ellipse(0, -7, 5, 6.5), "#c49a6c", 0);
  ctx.fillStyle = "rgba(90,60,40,0.5)";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(-3 + (i % 3) * 3, -11 + Math.floor(i / 3) * 3.4, 0.7, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head (turns to look at her).
  const hx = o.look * 1.6;
  fill(ctx, ellipse(hx, -21, 8, 7), feathers);
  fill(ctx, ellipse(hx - 3.4, -21, 3.6, 3.8), face, 0);
  fill(ctx, ellipse(hx + 3.4, -21, 3.6, 3.8), face, 0);
  const blink = blinking(o.t, 6) || Math.sin(o.t * 0.23) > 0.96;
  eye(ctx, hx - 3.4, -21, 1.7, blink, "#24180f");
  eye(ctx, hx + 3.4, -21, 1.7, blink, "#24180f");
  const beak = new Path2D();
  beak.moveTo(hx - 1, -19.5);
  beak.lineTo(hx + 1, -19.5);
  beak.lineTo(hx, -17);
  beak.closePath();
  fill(ctx, beak, "#d9a35c");
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Doves (white, with a grey wash)

export function drawDove(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; hop: number; flying: boolean }) {
  const lift = o.flying ? 0 : Math.sin(o.hop * Math.PI) * 4;
  ctx.save();
  ctx.translate(x, y);
  if (!o.flying) shadow(ctx, 0, 1, 6, 1.8, 0.25);
  ctx.translate(0, -lift);
  ctx.scale(o.dir, 1);
  if (o.flying) {
    const flap = Math.sin(o.t * 20);
    for (const s of [-1, 1]) {
      const wing = new Path2D();
      wing.moveTo(0, -6);
      wing.quadraticCurveTo(-4, -6 - s * 10 * flap, -9, -5 - s * 5 * flap);
      wing.quadraticCurveTo(-4, -4, 0, -5);
      fill(ctx, wing, "#eeeae4");
    }
  } else {
    line(ctx, curve(-1, -1, -1, -3, 0), "#c98a8a", 0.9, 1);
    line(ctx, curve(1.5, -1, 1.5, -3, 0), "#c98a8a", 0.9, 1);
  }
  fill(ctx, ellipse(0, -6, 6.4, 4.4), "#f4f1ec");
  fill(ctx, ellipse(-1, -6.6, 4, 2.6), "#dcd8d2", 0);
  fill(ctx, ellipse(4, -9.6, 3, 2.7), "#f6f3ee");
  line(ctx, curve(-5.4, -7, -10, -9, 0), "#e2ded8", 2.6, 1);
  eye(ctx, 5, -10, 0.7, false);
  line(ctx, curve(6.6, -9.6, 8.2, -9.2, 0), "#d9a0a0", 1, 1);
  ctx.restore();
}

/** A herring gull, on the quay (bigger than a dove): white, a grey back, black wingtips, a yellow beak with its red spot. */
export function drawGull(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; hop: number; flying: boolean }) {
  const lift = o.flying ? 0 : Math.sin(o.hop * Math.PI) * 4;
  ctx.save();
  ctx.translate(x, y);
  if (!o.flying) shadow(ctx, 0, 1, 9, 2.4, 0.25);
  ctx.translate(0, -lift);
  ctx.scale(o.dir * 1.25, 1.25);
  if (o.flying) {
    const flap = Math.sin(o.t * 12);
    for (const s of [-1, 1]) {
      const wing = new Path2D();
      wing.moveTo(-1, -7);
      wing.quadraticCurveTo(-6, -7 - s * 12 * flap, -14, -6 - s * 7 * flap);
      wing.quadraticCurveTo(-6, -5, -1, -6);
      fill(ctx, wing, "#b9c0c6");
      fill(ctx, ellipse(-13, -6 - s * 7 * flap, 2.4, 1.4), "#33363a", 0.2);
    }
  } else {
    line(ctx, curve(-1.5, -1, -1.5, -4, 0), "#e8a08a", 1, 1);
    line(ctx, curve(1.5, -1, 1.5, -4, 0), "#e8a08a", 1, 1);
  }
  fill(ctx, ellipse(0, -7, 7.6, 4.6), "#f8f7f3");
  fill(ctx, ellipse(-2.5, -8, 6, 2.8), "#aeb6bd", 0);
  if (!o.flying) fill(ctx, ellipse(-8.2, -7.4, 3, 1.4), "#33363a", 0);
  fill(ctx, ellipse(5.2, -11.4, 3.4, 3), "#fbfaf6");
  fill(ctx, poly([[7.6, -11.8], [11.4, -11], [7.6, -10.2]]), "#f2c94c", 0);
  ctx.fillStyle = "#c9384a";
  ctx.beginPath();
  ctx.arc(10, -10.9, 0.55, 0, Math.PI * 2);
  ctx.fill();
  eye(ctx, 6, -12.2, 0.7, false);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Butterflies, each species with its own wings

export const SPECIES: Record<ButterflySpecies, { name: string; latin: string; note: string; fore: string; hind: string; mark: string; spot?: string; size: number }> = {
  white: { name: "Cabbage white", latin: "Pieris rapae", note: "Creamy wings with a dark dot or two; the first butterfly of spring in many gardens.", fore: "#f6f2e2", hind: "#f2ecd8", mark: "#4a4440", size: 1 },
  brimstone: { name: "Brimstone", latin: "Gonepteryx rhamni", note: "Leaf-shaped wings of pale sulphur yellow; it loves purple flowers.", fore: "#f1df7a", hind: "#ecd770", mark: "#d9925a", size: 1.05 },
  blue: { name: "Common blue", latin: "Polyommatus icarus", note: "Tiny and sky-blue, fond of clover and sunny grass.", fore: "#9bbbe8", hind: "#8eb0e2", mark: "#ffffff", size: 0.8 },
  peacock: { name: "Peacock", latin: "Aglais io", note: "Wine-red wings with a painted eye on each one.", fore: "#b3524a", hind: "#a2463f", mark: "#2e3a5e", spot: "#f3d16a", size: 1.1 },
  orangetip: { name: "Orange-tip", latin: "Anthocharis cardamines", note: "White wings dipped in orange at the tips; a spring visitor.", fore: "#f8f4ea", hind: "#e8edd6", mark: "#f0974a", size: 0.95 },
  painted: { name: "Painted lady", latin: "Vanessa cardui", note: "Peach and charcoal, a great traveler of summer.", fore: "#eda574", hind: "#e49a6a", mark: "#3a2f2a", spot: "#ffffff", size: 1.05 },
  copper: { name: "Small copper", latin: "Lycaena phlaeas", note: "Bright as a new penny, quick and bold.", fore: "#e58c45", hind: "#9a6a4a", mark: "#3a2a22", size: 0.8 },
  swallowtail: { name: "Swallowtail", latin: "Papilio machaon", note: "Lemon and black, with little tails on its hind wings. A rare sight.", fore: "#f3df8c", hind: "#efd77e", mark: "#33302a", spot: "#7fa6d8", size: 1.25 },
  moon: { name: "Moon moth", latin: "Actias luna (in spirit)", note: "Pale green and silver, only ever seen by moonlight.", fore: "#cfe7c6", hind: "#bfe0b8", mark: "#e9d79a", size: 1.2 },
  monarch: { name: "Monarch", latin: "Danaus plexippus", note: "Glowing orange wings with black veins and white-dotted edges. Monarchs come to milkweed to lay their eggs; the caterpillars eat nothing else.", fore: "#e8892c", hind: "#ec9236", mark: "#2a211c", spot: "#f6f1e4", size: 1.2 },
};

export function drawButterflySpecies(ctx: Ctx, x: number, y: number, o: { t: number; species: ButterflySpecies; dir: number; resting: boolean }) {
  const sp = SPECIES[o.species];
  const flap = o.resting ? 0.45 + Math.sin(o.t * 2) * 0.1 : Math.abs(Math.sin(o.t * 16));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir * sp.size, sp.size);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s * (0.25 + flap * 0.75), 1);
    // Fore wing and hind wing.
    const fore = o.species === "brimstone" ? leafWing() : ellipse(3.6, -2.6, 3.8, 3);
    fill(ctx, fore, sp.fore, 0.4);
    if (o.species === "swallowtail") {
      fill(ctx, ellipse(2.8, 1.6, 2.6, 2.4), sp.hind, 0.4);
      line(ctx, curve(3.6, 3.4, 4.6, 6.4, 0), sp.mark, 0.9, 0.9);
    } else fill(ctx, ellipse(2.8, 1.4, 2.6, 2.2), sp.hind, 0.4);
    // Markings.
    ctx.fillStyle = sp.mark;
    if (o.species === "orangetip") {
      ctx.beginPath();
      ctx.ellipse(5.6, -3.6, 1.8, 1.6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.species === "peacock") {
      ctx.beginPath();
      ctx.arc(4.6, -3.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sp.spot!;
      ctx.beginPath();
      ctx.arc(4.6, -3.2, 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.species === "painted" || o.species === "swallowtail") {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(5, -3.4, 1.6, 1, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sp.spot!;
      ctx.beginPath();
      ctx.arc(6.2, -4.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (o.species === "monarch") {
      // Black veins and borders, with little white dots along the edges.
      ctx.strokeStyle = sp.mark;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.ellipse(3.6, -2.6, 3.8, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(2.8, 1.4, 2.6, 2.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(0.4, -1.8);
      ctx.lineTo(6.6, -4.4);
      ctx.moveTo(0.4, -1.2);
      ctx.lineTo(5.6, -0.8);
      ctx.moveTo(0.4, 0.6);
      ctx.lineTo(4.4, 2.8);
      ctx.stroke();
      ctx.fillStyle = sp.spot!;
      for (const [sx, sy] of [[7, -3.4], [6.4, -1.2], [5.6, -5], [4.8, 3.1]] as const) {
        ctx.beginPath();
        ctx.arc(sx, sy, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.species === "moon") {
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(3.4, -2.4, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(4.2, -3, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  line(ctx, curve(0, -3.5, 0, 3, 0), "#5a4a40", 1.1, 1);
  line(ctx, curve(0, -3.5, 1.5, -6.5, 0.5), "#5a4a40", 0.5, 0.9);
  line(ctx, curve(0, -3.5, -1.5, -6.5, -0.5), "#5a4a40", 0.5, 0.9);
  ctx.restore();
}

function leafWing(): Path2D {
  const p = new Path2D();
  p.moveTo(0, -1);
  p.quadraticCurveTo(2, -7, 8, -5);
  p.quadraticCurveTo(6, -1, 0.5, 0);
  p.closePath();
  return p;
}

// ---------------------------------------------------------------------------
// Little lights and wings

/** A firefly: a soft glowing point that pulses slowly (never flashes). */
export function drawFirefly(ctx: Ctx, x: number, y: number, glow: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
  g.addColorStop(0, `rgba(250,246,170,${0.75 * glow})`);
  g.addColorStop(0.4, `rgba(226,236,140,${0.3 * glow})`);
  g.addColorStop(1, "rgba(226,236,140,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 9, y - 9, 18, 18);
  ctx.fillStyle = `rgba(255,255,220,${0.6 + 0.4 * glow})`;
  ctx.beginPath();
  ctx.arc(x, y, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMoth(ctx: Ctx, x: number, y: number, t: number, seed: number) {
  const flap = Math.abs(Math.sin(t * 18 + seed));
  ctx.save();
  ctx.translate(x, y);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s * (0.3 + flap * 0.7), 1);
    fill(ctx, ellipse(2.8, -1, 3, 2.2), "#ece6d6", 0.3);
    ctx.restore();
  }
  ctx.restore();
}

export function drawBee(ctx: Ctx, x: number, y: number, t: number, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  const flap = Math.sin(t * 40 + seed);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.ellipse(-0.5, -2.6 - flap * 0.5, 1.6, 2.4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(1.2, -2.6 + flap * 0.5, 1.6, 2.4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  fill(ctx, ellipse(0, 0, 2.6, 1.9), "#e7b84a", 0.3);
  ctx.fillStyle = "#3a2c20";
  ctx.fillRect(-0.9, -1.8, 0.9, 3.6);
  ctx.fillRect(0.9, -1.6, 0.8, 3.2);
  ctx.restore();
}

export function drawDragonfly(ctx: Ctx, x: number, y: number, t: number, dir: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const flap = Math.sin(t * 30);
  ctx.fillStyle = "rgba(220,236,244,0.55)";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-1, s * (2.6 + flap * 0.6), 5, 1.2, s * 0.25, 0, Math.PI * 2);
    ctx.ellipse(2, s * (2.2 - flap * 0.6), 4.4, 1.1, -s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  line(ctx, curve(-8, 0, 4, 0, 0), "#3f8a96", 1.6, 1);
  fill(ctx, ellipse(4.6, 0, 1.6, 1.4), "#3f8a96", 0);
  ctx.restore();
}

/**
 * A monarch caterpillar: banded white, black and yellow, with a pair of soft black filaments
 * at each end. `inch` (0 to 1) humps its back as it inches along a leaf.
 */
export function drawCaterpillar(ctx: Ctx, x: number, y: number, o: { t: number; dir: number; inch: number }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  const n = 9;
  const at = (u: number): [number, number] => [-6 + u * 12, -Math.sin(u * Math.PI) * 2.4 * o.inch];
  const bands = ["#f4f0e2", "#26211d", "#f0c63a", "#26211d"];
  for (let i = 0; i < n; i++) {
    const [sx, sy] = at(i / (n - 1));
    ctx.fillStyle = bands[i % bands.length]!;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 1.15, 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The head, and the filaments (they wave a little).
  const [hx, hy] = at(1);
  ctx.fillStyle = "#26211d";
  ctx.beginPath();
  ctx.ellipse(hx + 0.8, hy + 0.1, 1.3, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const wave = Math.sin(o.t * 3) * 0.6;
  ctx.strokeStyle = "#26211d";
  ctx.lineWidth = 0.5;
  ctx.lineCap = "round";
  const [tx, ty] = at(0);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx, hy - 1);
    ctx.quadraticCurveTo(hx + 1.5, hy - 3, hx + 2.6 + wave, hy - 3.6 + s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx + 0.5, ty - 1);
    ctx.quadraticCurveTo(tx - 1, ty - 2.4, tx - 2 - wave, ty - 3 + s * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A monarch chrysalis hanging from (x, y): a jade-green lantern with a crown of gold dots.
 * When `ripe` the case turns clear and the folded orange wings show through.
 */
export function drawChrysalis(ctx: Ctx, x: number, y: number, o: { t: number; ripe: boolean }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(o.t * 1.1) * 0.05);
  ctx.strokeStyle = "#26211d";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 1.6);
  ctx.stroke();
  const body = new Path2D();
  body.moveTo(0, 1.4);
  body.bezierCurveTo(3.6, 1.8, 3.8, 8.6, 0, 10.4);
  body.bezierCurveTo(-3.8, 8.6, -3.6, 1.8, 0, 1.4);
  ctx.fillStyle = o.ripe ? "#3b2d25" : "#7ccf98";
  ctx.fill(body);
  if (o.ripe) {
    ctx.fillStyle = "#e8892c";
    ctx.beginPath();
    ctx.ellipse(-1, 5.6, 1.3, 2.6, 0.25, 0, Math.PI * 2);
    ctx.ellipse(1.2, 6, 1.1, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(-1.1, 4.6, 0.8, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#e2b84a";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-2.2 + i * 1.1, 4 - Math.sin((i / 4) * Math.PI) * 0.5, 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [dx, dy] of [[-1.5, 7.6], [1.4, 7.8], [0, 9.2]] as const) {
    ctx.beginPath();
    ctx.arc(dx, dy, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Visitors: a badger at dusk, a pheasant in the long grass, a grey heron by the water, a swan

/** The badger: grey, low and broad, with its striped black-and-white face. */
export function drawBadger(ctx: Ctx, x: number, y: number, o: { pose: WalkerPose; dir: number; t: number; step: number }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  shadow(ctx, 0, 1, 17, 4, 0.3);
  const s = Math.sin(o.step * Math.PI * 2);
  const curled = o.pose === "sleep";
  if (!curled) for (const [lx, ph] of [[-10, s], [-4, -s], [6, s], [11, -s]] as const) line(ctx, curve(lx, -5, lx + ph * 2, 0, 0), "#2f2b28", 3, 1);
  const breathe = curled ? 1 + Math.sin(o.t * 1.4) * 0.03 : 1;
  fill(ctx, ellipse(curled ? 0 : -1, -9, 17 * breathe, curled ? 9 : 8), "#8d8a84");
  fill(ctx, ellipse(-3, -12, 12, 4), "#a7a39b", 0);
  if (!curled) {
    // The head: white with two black stripes, a pale snout.
    const head = new Path2D();
    head.moveTo(11, -15);
    head.quadraticCurveTo(22, -14, 25, -7);
    head.quadraticCurveTo(18, -3, 10, -6);
    head.closePath();
    fill(ctx, head, "#f1eee8");
    for (const dy of [-2.2, 2.2]) line(ctx, curve(12, -10.5 + dy, 23, -8 + dy * 0.4, 0), "#2b2725", 2.2, 1);
    ctx.fillStyle = "#2b2725";
    ctx.beginPath();
    ctx.arc(25, -7, 1.3, 0, Math.PI * 2);
    ctx.fill();
    fill(ctx, ellipse(13, -15, 2, 1.6), "#2b2725", 0);
  } else {
    // Curled up: just the striped face tucked in.
    fill(ctx, ellipse(12, -6, 5, 3.4), "#f1eee8");
    line(ctx, curve(9, -6.5, 15, -5.5, 0), "#2b2725", 1.6, 1);
  }
  ctx.restore();
}

/** The cock pheasant: copper body, a green head, a red face, a long barred tail. */
export function drawPheasant(ctx: Ctx, x: number, y: number, o: { pose: WalkerPose; dir: number; t: number; step: number }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  shadow(ctx, 0, 1, 12, 3, 0.26);
  const s = Math.sin(o.step * Math.PI * 2);
  const peck = o.pose === "sit" ? Math.max(0, Math.sin(o.t * 1.3)) * 3 : 0;
  for (const [lx, ph] of [[-2, s], [3, -s]] as const) line(ctx, curve(lx, -7, lx + ph * 2, 0, 0), "#9a7a52", 1.4, 1);
  // The long tail.
  const tail = new Path2D();
  tail.moveTo(-6, -12);
  tail.lineTo(-30, -20);
  tail.lineTo(-29, -17);
  tail.lineTo(-6, -8);
  tail.closePath();
  fill(ctx, tail, "#b98a52");
  for (let i = 0; i < 5; i++) line(ctx, curve(-10 - i * 4, -13 - i * 1.4, -10 - i * 4, -9.5 - i * 1.6, 0), "#5a3e26", 0.8, 0.8);
  fill(ctx, ellipse(0, -11, 9, 6), "#b5622e");
  ctx.fillStyle = "rgba(60,30,15,0.5)";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(-5 + (i % 4) * 3.4, -13 + Math.floor(i / 4) * 3.4, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Neck and head (down to peck now and then).
  ctx.translate(0, peck);
  line(ctx, curve(6, -14, 8, -20, 1), "#2f5a48", 4, 1);
  line(ctx, curve(6, -14.5, 7, -15, 0), "#f2efe6", 3.6, 1);
  fill(ctx, ellipse(9, -22, 3.8, 3.2), "#2e5a4c");
  fill(ctx, ellipse(10.5, -22, 1.8, 2.2), "#c8382e", 0);
  ctx.fillStyle = "#d9c48a";
  ctx.beginPath();
  ctx.moveTo(12.4, -22.5);
  ctx.lineTo(15, -21.6);
  ctx.lineTo(12.4, -20.8);
  ctx.fill();
  eye(ctx, 10.4, -22.6, 0.8, blinking(o.t, 3));
  ctx.restore();
}

/** The grey heron: tall and patient on long legs, neck folded, a dagger of a bill. */
export function drawHeron(ctx: Ctx, x: number, y: number, o: { pose: WalkerPose; dir: number; t: number; step: number }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir, 1);
  shadow(ctx, 0, 1, 10, 3, 0.24);
  const s = Math.sin(o.step * Math.PI * 2);
  const walking = o.pose === "walk";
  // Long thin legs.
  for (const [lx, ph] of [[-2, walking ? s : 0], [3, walking ? -s : 0]] as const) line(ctx, curve(lx, -26, lx + ph * 4, 0, 0), "#b9a27a", 1.5, 1);
  // Body, grey with a dark shoulder.
  const body = new Path2D();
  body.moveTo(-12, -30);
  body.quadraticCurveTo(-4, -44, 8, -40);
  body.quadraticCurveTo(10, -30, 2, -25);
  body.quadraticCurveTo(-8, -24, -12, -30);
  body.closePath();
  fill(ctx, body, "#a9adb0");
  fill(ctx, ellipse(-2, -36, 6, 3), "#6f7378", 0);
  // The neck: folded down when it's resting, stretched up when it's watching.
  const up = o.pose === "sit" ? 0.5 + Math.sin(o.t * 0.4) * 0.5 : o.pose === "sleep" ? 0 : 0.6;
  const nx = 10;
  const ny = -40 - up * 12;
  line(ctx, curve(6, -38, nx, ny, -3), "#d9dcdc", 3.6, 1);
  fill(ctx, ellipse(nx + 1, ny - 1, 3.6, 2.8), "#eef0ee");
  line(ctx, curve(nx - 2, ny - 2, nx - 8, ny + 1, 0), "#2b2725", 1, 0.9);
  ctx.fillStyle = "#d9a64a";
  ctx.beginPath();
  ctx.moveTo(nx + 3.4, ny - 1.6);
  ctx.lineTo(nx + 14, ny - 0.4);
  ctx.lineTo(nx + 3.4, ny + 0.6);
  ctx.fill();
  eye(ctx, nx + 1.8, ny - 1.4, 0.8, blinking(o.t, 8), "#d9a64a");
  ctx.restore();
}

/** A mute swan gliding: white, a long curved neck, an orange bill. */
export function drawSwan(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; seed?: number }) {
  const bob = Math.sin(o.t * 1.4 + (o.seed ?? 0)) * 0.7;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = "rgba(240,248,248,0.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.scale(o.dir, 1);
  const body = new Path2D();
  body.moveTo(-18, -6);
  body.quadraticCurveTo(-16, -16, -4, -14);
  body.quadraticCurveTo(12, -14, 14, -6);
  body.quadraticCurveTo(0, 0, -18, -6);
  body.closePath();
  fill(ctx, body, "#f7f6f2", 0.25);
  fill(ctx, ellipse(-6, -11, 9, 3.6), "#eceae4", 0);
  // The neck in its S-curve, and the head.
  line(ctx, curve(9, -10, 12, -30, 6), "#f7f6f2", 4.2, 1);
  fill(ctx, ellipse(13.5, -31, 3.6, 2.8), "#f7f6f2", 0.2);
  ctx.fillStyle = "#e58a3a";
  ctx.beginPath();
  ctx.moveTo(16, -32);
  ctx.lineTo(22, -30.5);
  ctx.lineTo(16, -29.4);
  ctx.fill();
  ctx.fillStyle = "#2b2725";
  ctx.beginPath();
  ctx.arc(16.4, -30.8, 1.1, 0, Math.PI * 2);
  ctx.fill();
  eye(ctx, 14.2, -31.8, 0.7, blinking(o.t, o.seed ?? 4));
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Koi, seen from above through the water: each with its own colours

export type KoiLook = { body: string; patches: readonly string[]; net?: string; fin: string; shine?: boolean };
export const KOI_LOOKS: readonly KoiLook[] = [
  // Kohaku: snow white with red.
  { body: "#f6f2ea", patches: ["#e0502e", "#d8442a"], fin: "#f2ece2" },
  // Showa: black, with red and white.
  { body: "#2e2a2a", patches: ["#e0502e", "#f4efe6"], fin: "#3a3434" },
  // Ogon: metallic gold.
  { body: "#e8b43c", patches: [], fin: "#f0c860", shine: true },
  // Chagoi: bronze, with a net of scales.
  { body: "#a8784a", patches: [], net: "#7a5434", fin: "#b88a5a" },
  // Yamabuki: butter yellow.
  { body: "#f2d468", patches: [], fin: "#f6e08a", shine: true },
  // Asagi: blue-grey with orange sides.
  { body: "#8a9aa8", patches: ["#e0803a"], net: "#5f6f7e", fin: "#e8a060" },
  // Tancho: white, with one red spot on the head.
  { body: "#f6f2ea", patches: [], fin: "#f2ece2" },
];

/** A koi heading at angle `a` (radians), about `len` long, under the surface. */
export function drawKoi(ctx: Ctx, x: number, y: number, o: { a: number; t: number; len: number; look: number; seed: number }) {
  const k = KOI_LOOKS[o.look % KOI_LOOKS.length]!;
  const L = o.len;
  const W = L * 0.22;
  const wig = Math.sin(o.t * 5 + o.seed) * L * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.a);
  // Its shadow on the bed of the pond.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#1f3a40";
  ctx.beginPath();
  ctx.ellipse(-2, 5, L * 0.5, W * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.88;
  // Fins: two at the front, a fan of tail that swishes.
  ctx.fillStyle = k.fin;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(L * 0.18, s * W * 0.7);
    ctx.rotate(s * (0.9 + Math.sin(o.t * 3 + o.seed) * 0.25));
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(-L * 0.08, 0, L * 0.12, W * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tail = new Path2D();
  const tx = -L * 0.46;
  tail.moveTo(tx, wig);
  tail.quadraticCurveTo(tx - L * 0.16, wig - W * 1.1 + wig, tx - L * 0.26, wig - W * 0.9 + wig * 1.6);
  tail.quadraticCurveTo(tx - L * 0.18, wig + wig * 1.4, tx - L * 0.26, wig + W * 0.9 + wig * 1.6);
  tail.quadraticCurveTo(tx - L * 0.16, wig + W * 1.1 + wig, tx, wig);
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = k.fin;
  ctx.fill(tail);
  // The body: a rounded head, widest just behind it, tapering to the tail.
  const body = new Path2D();
  body.moveTo(L * 0.5, 0);
  body.bezierCurveTo(L * 0.48, -W * 0.9, L * 0.2, -W * 1.05, 0, -W);
  body.bezierCurveTo(-L * 0.22, -W * 0.9 + wig * 0.4, -L * 0.4, -W * 0.35 + wig, tx, wig);
  body.bezierCurveTo(-L * 0.4, W * 0.35 + wig, -L * 0.22, W * 0.9 + wig * 0.4, 0, W);
  body.bezierCurveTo(L * 0.2, W * 1.05, L * 0.48, W * 0.9, L * 0.5, 0);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = k.body;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  const pr = (n: number) => ((Math.sin(o.seed * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  k.patches.forEach((col, i) => {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(L * (0.3 - (i + j * 0.9) * 0.24 - pr(i * 3 + j) * 0.12), (pr(i * 5 + j + 1) - 0.5) * W * 1.2, L * (0.1 + pr(j + i) * 0.08), W * (0.55 + pr(i + j * 2) * 0.4), pr(j * 7) - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  if (o.look % KOI_LOOKS.length === 6) {
    ctx.fillStyle = "#e0442a";
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, W * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  if (k.net) {
    ctx.strokeStyle = k.net;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.6;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, -W);
      ctx.lineTo(i * 4 + W * 1.4, W);
      ctx.moveTo(i * 4, W);
      ctx.lineTo(i * 4 + W * 1.4, -W);
      ctx.stroke();
    }
  }
  if (k.shine) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.ellipse(L * 0.05, -W * 0.2, L * 0.3, W * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The water over it, a little green and blue.
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#3f7a80";
  ctx.fillRect(-L, -W * 2, L * 2, W * 4);
  ctx.restore();
  // Eyes, just showing.
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = "#2a2a28";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(L * 0.4, s * W * 0.55, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The otter: sleek and brown, swimming with its head up and a V of ripples behind it

export function drawOtter(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; roll: number }) {
  const coat = "#6a4a34";
  ctx.save();
  ctx.translate(x, y);
  // Its wake.
  ctx.strokeStyle = "rgba(240,248,248,0.55)";
  ctx.lineWidth = 0.9;
  for (let i = 1; i <= 3; i++) {
    const back = -o.dir * (8 + i * 9);
    const spread = 3 + i * 3.2;
    ctx.globalAlpha = 0.6 - i * 0.15;
    ctx.beginPath();
    ctx.moveTo(-o.dir * 6, -spread * 0.4);
    ctx.quadraticCurveTo(back * 0.7, -spread, back, -spread * 1.2);
    ctx.moveTo(-o.dir * 6, spread * 0.4);
    ctx.quadraticCurveTo(back * 0.7, spread, back, spread * 1.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.scale(o.dir, 1);
  const bob = Math.sin(o.t * 2.6) * 0.8;
  if (o.roll > 0) {
    // On its back, paws together, turning over in the water for the joy of it.
    fill(ctx, ellipse(-2, -2 + bob, 15, 4.6), "#c9a888");
    fill(ctx, ellipse(-4, -3.4 + bob, 10, 2.4), "#e2ccb0", 0);
    fill(ctx, ellipse(12, -3 + bob, 5, 4.2), coat);
    for (const px of [3, 6]) fill(ctx, ellipse(px, -6 + bob, 1.8, 1.6), "#4a3426", 0);
    line(ctx, curve(-16, -1 + bob, -26, -2 + Math.sin(o.t * 4) * 2, 1), coat, 3, 1);
    ctx.restore();
    return;
  }
  // Back and tail just breaking the surface, head up.
  fill(ctx, ellipse(-8, -1.5 + bob, 9, 2.6), coat);
  line(ctx, curve(-16, -0.5 + bob, -25, 0.5 + Math.sin(o.t * 3) * 1.2, 1), coat, 2.4, 1);
  fill(ctx, ellipse(5, -4 + bob, 5.6, 4.6), coat);
  fill(ctx, ellipse(8.5, -2.6 + bob, 3, 2.2), "#9a7a5e", 0);
  fill(ctx, ellipse(2.5, -7.6 + bob, 1.4, 1.2), "#4a3426", 0);
  eye(ctx, 7, -5.2 + bob, 0.9, blinking(o.t, 3));
  ctx.fillStyle = "#2a1f18";
  ctx.beginPath();
  ctx.arc(10.6, -3.4 + bob, 0.9, 0, Math.PI * 2);
  ctx.fill();
  // Whiskers.
  ctx.strokeStyle = "rgba(240,230,210,0.7)";
  ctx.lineWidth = 0.5;
  for (const dy of [-1, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(9.5, -2.6 + bob);
    ctx.lineTo(14, -2.6 + bob + dy * 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// A skylark, high up: a speck of a bird hanging on blurred wings, its tail spread

export function drawLark(ctx: Ctx, x: number, y: number, t: number, up: number) {
  const flap = Math.sin(t * 30);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= 0.45 + up * 0.5;
  ctx.fillStyle = "rgba(120,96,70,0.7)";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 5, -1 - flap * 1.6, 5.4, 1.6 + Math.abs(flap) * 1.3, s * (0.25 + flap * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  fill(ctx, ellipse(0, 0, 2, 3.8), "#8a6a4a", 0);
  fill(ctx, poly([[-2.6, 3], [0, 7], [2.6, 3]]), "#7a5c40", 0);
  fill(ctx, ellipse(0, -3.4, 1.6, 1.6), "#9a7a56", 0);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Wild moorland ponies: small and sturdy, deep through the chest, with thick manes and tails
// for the weather, pale "mealy" muzzles, and here and there a white star, a blaze or a sock.

export type PonyCoat = {
  coat: string;
  mane: string;
  legs: string;
  muzzle: string;
  /** A white marking on the face. */
  face?: "star" | "blaze" | "snip";
  /** White socks, by leg: 0 near fore, 1 near hind, 2 far fore, 3 far hind. */
  socks?: readonly number[];
  /** Dappled all over (a gray). */
  dapple?: boolean;
  /** Dark tips to the ears (a bay's black points). */
  earTips?: boolean;
};
export const PONY_COATS: readonly PonyCoat[] = [
  // A bay: red-brown, with a black mane, tail and legs, and a little star.
  { coat: "#7d4b2c", mane: "#261b15", legs: "#2b2019", muzzle: "#c29b72", face: "star", earTips: true },
  // A dark brown, nearly black, with a mealy muzzle and one white sock behind.
  { coat: "#4b3427", mane: "#1d1511", legs: "#231914", muzzle: "#98785c", face: "snip", socks: [3] },
  // A chestnut with a flaxen mane and tail, a blaze, and two white socks behind.
  { coat: "#9c5a30", mane: "#e6cf98", legs: "#8e512c", muzzle: "#cba27a", face: "blaze", socks: [1, 3] },
  // A dappled gray, darker on the legs.
  { coat: "#b9b3a9", mane: "#857f77", legs: "#6c665f", muzzle: "#8f8880", dapple: true },
];

/** Every shade a coat needs, worked out once (not every frame). */
type PonyInk = { coat: string; hi: string; lo: string; deep: string; far: string; mane: string; maneHi: string; maneLo: string; plaitHi: string; legs: string; legsFar: string; muzzle: string; spot: string; light: string; light0: string; dark: string; dark0: string; muz: string; muz0: string };
const PONY_INKS: readonly PonyInk[] = PONY_COATS.map((c) => {
  const hi = shade(c.coat, 0.2);
  const lo = shade(c.coat, -0.22);
  return {
    coat: c.coat,
    hi,
    lo,
    deep: shade(c.coat, -0.45),
    far: shade(c.coat, -0.2),
    mane: c.mane,
    maneHi: shade(c.mane, 0.14),
    maneLo: shade(c.mane, -0.2),
    plaitHi: shade(c.mane, 0.38),
    legs: c.legs,
    legsFar: shade(c.legs, -0.22),
    muzzle: c.muzzle,
    spot: shade(c.coat, 0.3),
    light: rgba(hi, 0.7),
    light0: rgba(hi, 0),
    dark: rgba(lo, 0.75),
    dark0: rgba(lo, 0),
    muz: rgba(c.muzzle, 0.95),
    muz0: rgba(c.muzzle, 0),
  };
});
/** What she's done with a pony's mane and tail (from her save; content/ponies.ts): braids, a ribbon, a flower. */
export type PonyDress = {
  /** The mane in a row of little knots along the crest, in one braid running along it, or in a row of plaits. */
  mane?: "knots" | "running" | "plaits";
  /** The top of the tail plaited. */
  tail?: boolean;
  /** A ribbon (its color) tied into the braids, and into the forelock when the mane is loose. */
  ribbon?: string;
  /** A flower tucked in behind the ears: its petals' color and its middle's (or a sprig of little bells). */
  flower?: { petal: string; eye: string; sprig?: boolean };
};
/** A ribbon's shades, worked out once for each color. */
type RibbonInk = { fill: string; dark: string; hi: string };
const RIBBON_INKS = new Map<string, RibbonInk>();
function ribbonInk(c: string): RibbonInk {
  let r = RIBBON_INKS.get(c);
  if (!r) {
    r = { fill: c, dark: shade(c, -0.32), hi: shade(c, 0.28) };
    RIBBON_INKS.set(c, r);
  }
  return r;
}

const SOCK = "#f5f0e4";
const HOOF = "#3d342c";
const PALE_HOOF = "#c8b28a";
const LEATHER = "#6b4027";
const STRAP = "#4a2d1c";
const CLOTH = "#8e3e4a";
const PIPING = "#efe2c6";
const STEEL = "#cfc9bd";

/** Where she sits when she's riding: her place in the saddle, from the ground under the pony (facing right; mirror dx facing left). */
export function ponySaddle(foal = false): { dx: number; dy: number } {
  return foal ? { dx: 0.3, dy: -22.4 } : { dx: 0.6, dy: -28.2 };
}

type PonyPose = "graze" | "walk" | "stand" | "rest";

export function drawPony(ctx: Ctx, x: number, y: number, o: { pose: PonyPose; dir: number; t: number; step: number; look: number; foal?: boolean; tack?: boolean; dress?: PonyDress; drowsy?: boolean }) {
  const n = PONY_COATS.length;
  const i = ((Math.floor(o.look) % n) + n) % n;
  const foal = o.foal === true;
  const k = foal ? 0.68 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir * k, k);
  const fig: PonyFig = { coat: PONY_COATS[i]!, ink: PONY_INKS[i]!, t: o.t, seed: i * 1.7 + (foal ? 0.9 : 0), foal, tack: o.tack === true && !foal, dress: o.dress ?? null, drowsy: o.drowsy === true };
  if (o.pose === "rest") ponyLying(ctx, fig);
  else ponyUp(ctx, fig, o.pose, o.step);
  ctx.restore();
}

type PonyFig = { coat: PonyCoat; ink: PonyInk; t: number; seed: number; foal: boolean; tack: boolean; dress: PonyDress | null; drowsy: boolean };

/** A point on the head (so far along it from the poll, and so far down towards the jaw), on the pony. */
function onHead(px: number, py: number, th: number, hk: number, hx: number, hy: number): [number, number] {
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [px + (hx * c - hy * s) * hk, py + (hx * s + hy * c) * hk];
}

/** A limb tapering from w0 wide at (x0, y0) to w1 at (x1, y1), rounded at both ends. */
function taper(p: Path2D, x0: number, y0: number, w0: number, x1: number, y1: number, w1: number) {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const nx = Math.cos(a);
  const ny = Math.sin(a);
  p.moveTo(x0 + nx * w0 * 0.5, y0 + ny * w0 * 0.5);
  p.lineTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  p.arc(x1, y1, w1 * 0.5, a, a + Math.PI, true);
  p.lineTo(x0 - nx * w0 * 0.5, y0 - ny * w0 * 0.5);
  p.arc(x0, y0, w0 * 0.5, a + Math.PI, a, true);
  p.closePath();
}

/** Standing, walking or grazing. */
function ponyUp(ctx: Ctx, f: PonyFig, pose: "graze" | "walk" | "stand", step: number) {
  const { coat, t, seed, foal } = f;
  const walking = pose === "walk";
  const grazing = pose === "graze";
  // A foal: longer in the leg, shorter in the body, and a bigger head.
  const rise = foal ? 4.5 : 0;
  const sx = foal ? 0.86 : 1;
  const hk = foal ? 1.14 : 1;
  const cyc = step * Math.PI * 2;
  const lift = rise + (walking ? Math.abs(Math.sin(cyc * 2)) * 0.6 : 0);
  shadow(ctx, 0, 0.5, foal ? 23 : 28, 5.5, 0.26);

  // Legs, the far pair first (a shade darker, and a touch higher, being further off). A walk is
  // four-beat: near hind, near fore, far hind, far fore, each foot down for most of its stride.
  const A = 5.2;
  const gait = (u: number): [number, number, number, number] => {
    const w = u - Math.floor(u);
    const ST = 0.62;
    if (w < ST) return [A * (1 - (2 * w) / ST), 0, 0, 0];
    const v = (w - ST) / (1 - ST);
    const s = Math.sin(v * Math.PI);
    return [-A + 2 * A * v * v * (3 - 2 * v), s * 3.4, s, 0];
  };
  // (Standing about, now and then she rests a hind foot on its toe.)
  const resting = pose === "stand" && Math.sin(t * 0.11 + seed * 2) > 0.35;
  const LEGS = [
    { x: 10.4, fore: true, far: true, n: 2, ph: 0.75, at: grazing ? -1.8 : -0.9 },
    { x: -14.4, fore: false, far: true, n: 3, ph: 0.5, at: 1 },
    { x: 13.6, fore: true, far: false, n: 0, ph: 0.25, at: grazing ? 3.6 : 0.6 },
    { x: -16.6, fore: false, far: false, n: 1, ph: 0, at: -0.3 },
  ] as const;
  for (const l of LEGS) {
    let [dx, up, bend, tilt] = walking ? gait(step + l.ph) : [l.at, 0, 0, 0];
    if (resting && l.n === 1) [dx, up, bend, tilt] = [2.2, 1.3, 0.2, 0.55];
    ponyLeg(ctx, f, l.x * sx, (l.fore ? -20 : -23) - lift, l.fore, l.far, coat.socks?.includes(l.n) === true, dx, up, bend, tilt, l.far ? -1.7 : 0);
  }

  // Where the head is: up and alert, nodding as she walks, or down in the grass.
  const nod = walking ? Math.sin(cyc * 2 + 0.7) * 1.1 : 0;
  const munch = grazing && Math.sin(t * 0.7 + seed) > -0.2 ? Math.sin(t * 7) : 0;
  const pollB: [number, number] = grazing ? [27.4, -21.4 + munch * 0.35] : [walking ? 26 : 25.4, -50.6 + nod];
  const th = grazing ? 1.62 : 0.98 + nod * 0.025;
  const px = pollB[0] * sx;
  const py = pollB[1] - lift;
  const [tx, ty] = onHead(px, py, th, hk, 3.6, 7.6);
  const throatB: [number, number] = [tx / sx, ty + lift];

  ctx.save();
  ctx.translate(0, -lift);
  ctx.scale(sx, 1);
  const body = ponyShape(pollB, throatB, grazing, Math.sin(t * 1.5 + seed) * 0.5, 0);
  ponyCoat(ctx, f, body, pollB, grazing, 0);
  if (f.tack) ponySaddleOn(ctx, 0);
  ponyTail(ctx, f, Math.sin(t * 1.3 + seed) * (walking ? 0.6 : 1), 0);
  ponyMane(ctx, f, pollB, grazing, 0);
  ctx.restore();
  ponyHead(ctx, f, px, py, th, hk, munch, f.drowsy);
  if (f.tack) {
    const [bx, by] = onHead(px, py, th, hk, 15.2, 5);
    line(ctx, curve(bx, by, 3 * sx, -36.6 - lift, grazing ? 4 : -2.5), STRAP, 1.2, 1);
  }
}

/** Lying down, legs folded under, head up and dozy. */
function ponyLying(ctx: Ctx, f: PonyFig) {
  const { ink, t, seed, foal, coat } = f;
  const sx = foal ? 0.86 : 1;
  const hk = foal ? 1.14 : 1;
  const D = 15.5;
  shadow(ctx, -1, 0.5, foal ? 25 : 30, 6, 0.3);
  const pollB: [number, number] = [24, -35.6 + Math.sin(t * 0.5 + seed) * 0.6];
  const th = 1.04;
  const [tx, ty] = onHead(pollB[0] * sx, pollB[1], th, hk, 3.6, 7.6);
  ctx.save();
  ctx.scale(sx, 1);
  // The tail, laid out on the grass behind.
  ponyTail(ctx, f, Math.sin(t * 0.6 + seed) * 0.4, D);
  const body = ponyShape(pollB, [tx / sx, ty], false, Math.sin(t * 1.1 + seed) * 0.5, D);
  ponyCoat(ctx, f, body, pollB, false, D);
  // The near hind folded alongside: down to the hock on the grass, and the foot forward.
  const thigh = new Path2D();
  taper(thigh, -13.4, -8.6, 7.4, -20.6, -2.8, 4.4);
  fill(ctx, thigh, ink.coat, 0.25);
  const shin = new Path2D();
  taper(shin, -20.6, -2.8, 3.6, -12.4, -2.2, 2.8);
  fill(ctx, shin, coat.socks?.includes(1) ? SOCK : ink.legs, 0.25);
  ponyHoof(ctx, -10.4, -2.3, -1.5, coat.socks?.includes(1) ? PALE_HOOF : HOOF);
  // The near fore folded under the chest: the forearm out along the grass, the knee in front.
  const arm = new Path2D();
  taper(arm, 14.6, -9.6, 6.4, 21.2, -3.6, 4.4);
  fill(ctx, arm, ink.coat, 0.25);
  fill(ctx, ellipse(21, -3.8, 2.3, 2.1), ink.coat, 0.3);
  if (f.tack) ponySaddleOn(ctx, D);
  ponyMane(ctx, f, pollB, false, D);
  ctx.restore();
  ponyHead(ctx, f, pollB[0] * sx, pollB[1], th, hk, 0, true);
}

/** The outline of the body and neck together (the head goes on over the top of the neck). */
function ponyShape(poll: readonly [number, number], throat: readonly [number, number], grazing: boolean, br: number, d: number): Path2D {
  const p = new Path2D();
  const [px, py] = poll;
  const [tx, ty] = throat;
  p.moveTo(19.8, -24.2 + d);
  p.bezierCurveTo(18.9, -20.4 + d, 15.6, -18.2 + d, 11, -17.9 + d);
  p.bezierCurveTo(4, -17.1 + br + d, -5, -17.3 + br + d, -11, -18.9 + d);
  p.bezierCurveTo(-13.8, -19.6 + d, -16.6, -21 + d, -19.4, -23 + d);
  p.bezierCurveTo(-22.2, -25 + d, -24.4, -28.4 + d, -23.9, -31.8 + d);
  p.bezierCurveTo(-23.5, -34.8 + d, -21.8, -36.9 + d, -19.4, -37.8 + d);
  p.bezierCurveTo(-16.8, -39.2 + d, -13, -39.3 + d, -10, -38.4 + d);
  p.bezierCurveTo(-5, -37.1 + d, 1, -36.5 + d, 5, -37.1 + d);
  p.bezierCurveTo(7.8, -37.6 + d, 9.3, -38.8 + d, 11, -39 + d);
  const [c1, c2, e] = crest(poll, grazing, d);
  p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], e[0], e[1]);
  p.lineTo(px + 0.6, py + 0.4);
  p.lineTo(tx, ty);
  if (grazing) p.bezierCurveTo(tx - 3, ty - 3.2, 18.8, -23 + d, 19.6, -26.6 + d);
  else p.bezierCurveTo(tx + 1.6, ty + 5.2, 23.4, -33.8 + d, 21.4, -29.2 + d);
  p.bezierCurveTo(20.9, -27.4 + d, 20.5, -25.8 + d, 19.8, -24.2 + d);
  p.closePath();
  return p;
}

/** The crest of the neck, from the withers to the poll: its two control points and its end. */
function crest(poll: readonly [number, number], grazing: boolean, d: number): [[number, number], [number, number], [number, number]] {
  const [px, py] = poll;
  if (grazing) return [[18.4, -40.6 + d], [px + 0.6, py - 10], [px - 0.4, py - 0.8]];
  return [[15, -41.4 + d], [px - 5.6, py + 3.4], [px - 0.8, py + 0.5]];
}
const bez = (a: number, b: number, c: number, e: number, u: number) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * e;

/** Her coat: the colour, light along her back and over her quarters, shadow underneath, dapples on a gray. */
function ponyCoat(ctx: Ctx, f: PonyFig, body: Path2D, poll: readonly [number, number], grazing: boolean, d: number) {
  const { ink, coat } = f;
  fill(ctx, body, ink.coat, 0.3);
  ctx.save();
  ctx.clip(body);
  const g = ctx.createLinearGradient(0, -39.5 + d, 0, -16.5 + d);
  g.addColorStop(0, ink.light);
  g.addColorStop(0.32, ink.light0);
  g.addColorStop(0.62, ink.dark0);
  g.addColorStop(1, ink.dark);
  ctx.fillStyle = g;
  ctx.fillRect(-26, -40 + d, 50, 25);
  glow(ctx, -15.8, -31.5 + d, 8.5, ink.hi, 0.5);
  glow(ctx, 13.4, -30.5 + d, 6.5, ink.hi, 0.32);
  // (Along the crest of the neck, catching the light; shade under the throat.)
  const [px, py] = poll;
  if (!grazing) {
    glow(ctx, (px + 15) / 2, (py - 41 + d) / 2 + 2, 6.5, ink.hi, 0.35);
    line(ctx, curve(px - 3, py + 9, 22.2, -31 + d, -1.2), ink.lo, 3.2, 0.4);
  }
  if (coat.dapple) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = ink.spot;
    for (const [sx, sy, r] of DAPPLES) {
      ctx.beginPath();
      ctx.arc(sx, sy + d, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // (Just a hint of the stifle, where the hind leg meets the belly.)
  line(ctx, curve(-12, -19.6 + d, -14.8, -25.4 + d, -1.2), ink.deep, 0.9, 0.18);
}
const DAPPLES: readonly (readonly [number, number, number])[] = [
  [-17, -31, 2.2], [-12.5, -33.5, 1.9], [-14, -27, 1.8], [-8, -30, 2.1], [-3, -33, 1.7], [-5, -26, 1.9], [1, -29, 2], [5.5, -32.5, 1.6], [4, -24.5, 1.7], [9, -27.5, 1.5], [-10, -24, 1.6], [-19.5, -27, 1.4],
];

/** One leg: the forearm or gaskin, the knee (in front) or hock (behind), the cannon, fetlock and hoof. */
function ponyLeg(ctx: Ctx, f: PonyFig, x: number, top: number, fore: boolean, far: boolean, sock: boolean, dx: number, up: number, bend: number, tilt: number, ground: number) {
  const { ink, foal } = f;
  const hoofY = ground - up;
  // (In the swing, a fore foot flicks back under the knee, and a hind one comes through.)
  const hx = x + dx + (fore ? -2.6 : 1.4) * bend;
  const fx = hx + (fore ? 0.3 : -0.3) + (fore ? 1.3 : -0.6) * bend;
  const fy = hoofY - 3.7 + bend * 0.4;
  const tx = x + (fore ? -0.5 : -0.6) + dx * 0.15;
  const len = ground - top;
  const kx = (tx + fx) / 2 + (fore ? 0.6 + bend * 2.8 : -2.4 - bend * 1.2);
  const ky = top + len * (fore ? 0.55 : 0.58) - bend * 1.6;
  const thin = foal ? 0.82 : 1;
  const upper = new Path2D();
  taper(upper, tx, top, (fore ? 6.6 : 8.2) * thin, kx, ky, (fore ? 3.9 : 4.3) * thin);
  fill(ctx, upper, far ? ink.far : ink.coat, 0.25);
  const lower = new Path2D();
  taper(lower, kx, ky, (fore ? 3.6 : 4) * thin, fx, fy, 3 * thin);
  taper(lower, fx, fy, 3.4 * thin, hx + 0.5, hoofY - 2.3, 2.7 * thin);
  fill(ctx, lower, far ? ink.legsFar : ink.legs, 0.25);
  if (sock) {
    const w = new Path2D();
    taper(w, fx + (kx - fx) * 0.42, fy + (ky - fy) * 0.42, 3.1 * thin, fx, fy, 3.2 * thin);
    taper(w, fx, fy, 3.4 * thin, hx + 0.5, hoofY - 2.3, 2.7 * thin);
    fill(ctx, w, far ? shade(SOCK, -0.12) : SOCK, 0.2);
  }
  // A little feathering at the back of the fetlock.
  const fc = sock ? shade(SOCK, -0.1) : far ? ink.legsFar : shade(ink.legs, 0.12);
  for (let j = 0; j < 3; j++) line(ctx, curve(fx - 0.6, fy - 0.4 + j * 0.5, fx - 2.3 - j * 0.3, fy + 2.3 + j * 0.3, 0.5), fc, 0.85, 0.7);
  ponyHoof(ctx, hx + 0.5, hoofY, bend * (fore ? 0.9 : -0.5) + tilt, sock ? PALE_HOOF : far ? shade(HOOF, -0.15) : HOOF);
}

function ponyHoof(ctx: Ctx, x: number, y: number, tilt: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  fill(ctx, poly([[-2.4, 0], [2.9, 0], [1.9, -2.8], [-1.8, -2.8]]), col, 0.3);
  ctx.restore();
}

/** The tail: a thick fall of hair from the top of the quarters, fuller towards the end, swishing now and then. */
function ponyTail(ctx: Ctx, f: PonyFig, swish: number, d: number) {
  const { ink, foal } = f;
  const lying = d > 0;
  const x0 = -20.6;
  const y0 = -37 + d;
  const len = foal ? 13 : lying ? 21 : 28;
  const sw = swish * 3;
  // The tail's line, from the dock down (or, lying, out along the grass).
  const P = lying
    ? [[x0 + 0.6, y0], [x0 - 5.6, y0 + 1.4], [x0 - 9, y0 + len * 0.6], [x0 - 12.6 + sw * 0.5, y0 + len]]
    : [[x0 + 0.6, y0], [x0 - 4.8, y0 + 1.2], [x0 - 6.6 + sw * 0.3, y0 + len * 0.5], [x0 - 5.2 + sw, y0 + len]];
  const W = foal ? [2.4, 3.4, 4, 4, 3.4, 2.2] : [3.4, 5, 6.6, 7.6, 7.4, 5.2];
  const at = (u: number): [number, number] => [bez(P[0]![0]!, P[1]![0]!, P[2]![0]!, P[3]![0]!, u), bez(P[0]![1]!, P[1]![1]!, P[2]![1]!, P[3]![1]!, u)];
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  W.forEach((w, j) => {
    const u = j / (W.length - 1);
    const [cx, cy] = at(u);
    const [ax, ay] = at(Math.max(0, u - 0.04));
    const [bx, by] = at(Math.min(1, u + 0.04));
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / l;
    const ny = (bx - ax) / l;
    left.push([cx + nx * w * 0.5, cy + ny * w * 0.5]);
    right.push([cx - nx * w * 0.5, cy - ny * w * 0.5]);
  });
  const p = new Path2D();
  p.moveTo(left[0]![0], left[0]![1]);
  for (let j = 1; j < left.length; j++) {
    const [ax, ay] = left[j - 1]!;
    const [bx, by] = left[j]!;
    p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  // The end of the tail, in a few locks.
  const [ex, ey] = at(1);
  const [lx, ly] = left[left.length - 1]!;
  const [rx, ry] = right[right.length - 1]!;
  p.lineTo(lx, ly);
  p.lineTo(lx + (ex - lx) * 0.4, ly + (ey - ly) * 0.4 + (lying ? -1.4 : 2.2));
  p.lineTo((lx + ex) / 2 + (lying ? -1 : 0.4), (ly + ey) / 2 + (lying ? 0.4 : 0.6));
  p.lineTo(ex + (lying ? -1.6 : 0), ey + (lying ? 0 : 2.6));
  p.lineTo((rx + ex) / 2, (ry + ey) / 2 + (lying ? 0.6 : 0.4));
  p.lineTo(rx + (ex - rx) * 0.3, ry + (ey - ry) * 0.3 + (lying ? 1 : 1.8));
  p.lineTo(rx, ry);
  for (let j = right.length - 2; j >= 0; j--) {
    const [ax, ay] = right[j + 1]!;
    const [bx, by] = right[j]!;
    p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  p.lineTo(right[0]![0], right[0]![1]);
  p.closePath();
  fill(ctx, p, ink.mane, 0.3);
  // Strands of hair along it.
  ctx.save();
  ctx.clip(p);
  for (const [o, col, w] of [[-0.3, ink.maneHi, 1.1], [0.05, ink.maneLo, 1.2], [0.3, ink.maneHi, 0.9]] as const) {
    const s = new Path2D();
    for (let j = 0; j <= 8; j++) {
      const u = j / 8;
      const [cx, cy] = at(u);
      const wj = (W[Math.min(W.length - 1, Math.round(u * (W.length - 1)))] ?? 4) * o;
      if (j === 0) s.moveTo(cx + wj, cy);
      else s.lineTo(cx + wj, cy);
    }
    line(ctx, s, col, w, 0.6);
  }
  ctx.restore();
  if (f.dress?.tail) {
    // The top of the tail plaited, from the dock down, and tied off (the rest hangs loose below).
    const pts: [number, number][] = [];
    for (let u = 0.03; u <= 0.56; u += 0.053) pts.push(at(u));
    plaitAlong(ctx, pts, foal ? 2.3 : 3.5, ink, f.dress.ribbon ? ribbonInk(f.dress.ribbon) : null);
    const [kx, ky] = at(0.585);
    if (f.dress.ribbon) bow(ctx, kx, ky, foal ? 1.3 : 1.75, ribbonInk(f.dress.ribbon));
    else fill(ctx, ellipse(kx, ky, foal ? 1.2 : 1.8, foal ? 0.8 : 1.1), ink.maneLo, 0);
  }
}

/** A plait along a line of points: overlapping lobes leaning one way then the other, as three strands do, with a ribbon (if there is one) woven through. */
function plaitAlong(ctx: Ctx, pts: readonly (readonly [number, number])[], w: number, ink: PonyInk, ribbon: RibbonInk | null) {
  const step = w * 0.6;
  let d = 0;
  let k = 0;
  ctx.save();
  ctx.lineWidth = 0.45;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-6) continue;
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    const a = Math.atan2(uy, ux);
    for (; d < len; d += step) {
      const side = k % 2 ? 1 : -1;
      const lobe = new Path2D();
      lobe.ellipse(ax + ux * d - uy * side * w * 0.15, ay + uy * d + ux * side * w * 0.15, w * 0.5, w * 0.29, a + side * 0.62, 0, Math.PI * 2);
      const woven = ribbon !== null && k % 3 === 1;
      ctx.fillStyle = woven ? ribbon.fill : k % 2 ? ink.mane : ink.maneHi;
      ctx.fill(lobe);
      ctx.strokeStyle = woven ? ribbon.dark : ink.maneLo;
      ctx.stroke(lobe);
      // The light catching each twist (so a plait shows, even in a black mane).
      const sheen = new Path2D();
      sheen.ellipse(ax + ux * d - uy * side * w * 0.15 + uy * w * 0.08, ay + uy * d + ux * side * w * 0.15 - ux * w * 0.08, w * 0.27, w * 0.1, a + side * 0.62, 0, Math.PI * 2);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = woven ? ribbon.hi : ink.plaitHi;
      ctx.fill(sheen);
      ctx.globalAlpha = 1;
      k++;
    }
    d -= len;
  }
  ctx.restore();
}

/** A little bow: two loops and two tails, tied in the middle. */
function bow(ctx: Ctx, x: number, y: number, s: number, r: RibbonInk) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = r.fill;
  ctx.lineWidth = s * 0.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - s * 0.6, y + s * 1.45);
  ctx.moveTo(x, y);
  ctx.lineTo(x + s * 0.55, y + s * 1.55);
  ctx.stroke();
  ctx.lineWidth = 0.4;
  for (const side of [-1, 1]) {
    const loop = new Path2D();
    loop.ellipse(x + side * s * 0.72, y - s * 0.12, s * 0.78, s * 0.46, -side * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = r.fill;
    ctx.fill(loop);
    ctx.strokeStyle = r.dark;
    ctx.stroke(loop);
  }
  ctx.fillStyle = r.hi;
  ctx.fill(ellipse(x - s * 0.95, y - s * 0.3, s * 0.28, s * 0.16));
  ctx.fillStyle = r.dark;
  ctx.fill(ellipse(x, y, s * 0.3, s * 0.3));
  ctx.restore();
}

/** A ribbon tied round the end of a plait, its two ends hanging. */
function tie(ctx: Ctx, x: number, y: number, s: number, r: RibbonInk) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = r.fill;
  ctx.lineWidth = s * 0.5;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.15, y);
  ctx.lineTo(x - s * 0.55, y + s * 1.5);
  ctx.moveTo(x + s * 0.15, y);
  ctx.lineTo(x + s * 0.5, y + s * 1.6);
  ctx.stroke();
  ctx.lineWidth = s * 0.85;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.95, y - s * 0.1);
  ctx.lineTo(x + s * 0.95, y + s * 0.15);
  ctx.stroke();
  ctx.restore();
}

/** A flower tucked in behind the ears (or a sprig of heather's little bells). */
function maneFlower(ctx: Ctx, x: number, y: number, s: number, fl: NonNullable<PonyDress["flower"]>) {
  ctx.save();
  if (fl.sprig) {
    line(ctx, curve(x - s * 1.6, y + s * 1.4, x + s * 1.2, y - s * 1.6, s * 0.4), "#6d7a4c", s * 0.45, 1);
    ctx.fillStyle = fl.petal;
    for (let j = 0; j < 6; j++) {
      const u = j / 5;
      ctx.fill(ellipse(x - s * 1.4 + u * s * 2.5 + (j % 2 ? s * 0.45 : -s * 0.35), y + s * 1.2 - u * s * 2.7, s * 0.42, s * 0.36));
    }
    ctx.fillStyle = fl.eye;
    ctx.fill(ellipse(x + s * 1.1, y - s * 1.5, s * 0.3, s * 0.3));
  } else {
    ctx.fillStyle = fl.petal;
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2 - 0.3;
      ctx.fill(ellipse(x + Math.cos(a) * s * 0.95, y + Math.sin(a) * s * 0.95, s * 0.72, s * 0.72));
    }
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = ribbonInk(fl.petal).dark;
    ctx.lineWidth = 0.35;
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2 - 0.3;
      ctx.stroke(ellipse(x + Math.cos(a) * s * 0.95, y + Math.sin(a) * s * 0.95, s * 0.72, s * 0.72));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = fl.eye;
    ctx.fill(ellipse(x, y, s * 0.5, s * 0.5));
  }
  ctx.restore();
}

/** The mane, falling over the near side of the neck in thick locks (a foal's is a short brush). */
function ponyMane(ctx: Ctx, f: PonyFig, poll: readonly [number, number], grazing: boolean, d: number) {
  const { ink, t, seed, foal } = f;
  const [c1, c2, e] = crest(poll, grazing, d);
  const w0: [number, number] = [11, -39 + d];
  const at = (u: number): [number, number] => [bez(w0[0], c1[0], c2[0], e[0], u), bez(w0[1], c1[1], c2[1], e[1], u)];
  // Along the crest itself.
  const band = new Path2D();
  const [ax, ay] = at(0.06);
  band.moveTo(ax, ay + 0.8);
  for (let u = 0.15; u <= 1.001; u += 0.1) {
    const [bx, by] = at(u);
    band.lineTo(bx, by + 0.9);
  }
  line(ctx, band, ink.maneLo, foal ? 2.4 : 3.8, 1);
  const style = f.dress?.mane;
  if (style) braidedMane(ctx, f, at, grazing, style);
  const N = style ? 0 : foal ? 9 : 8;
  for (let j = 0; j < N; j++) {
    const u = 0.1 + (j / (N - 1)) * 0.84;
    const [bx, by] = at(u);
    const [qx, qy] = at(Math.min(1, u + 0.02));
    const tl = Math.hypot(qx - bx, qy - by) || 1;
    const tx = (qx - bx) / tl;
    const ty = (qy - by) / tl;
    const wave = Math.sin(t * 1.1 + j * 0.9 + seed) * 0.6;
    if (foal) {
      // A foal's mane stands up in a soft brush.
      line(ctx, curve(bx, by + 0.6, bx - 0.6 + wave * 0.3, by - 2.4, 0.4), j % 2 ? ink.mane : ink.maneHi, 1.6, 1);
      continue;
    }
    // Each lock falls down (and back, on a raised neck), longest midway along.
    const len = 6.4 + Math.sin((j / (N - 1)) * Math.PI) * 3 + (j % 2) * 0.8;
    const ddx = grazing ? 0.18 : -0.42;
    const ddl = Math.hypot(ddx, 1);
    const ex = bx + (ddx / ddl) * len + wave;
    const ey = by + (1 / ddl) * len;
    const lock = new Path2D();
    lock.moveTo(bx - tx * 2, by - ty * 2 + 0.6);
    lock.quadraticCurveTo(bx + (ex - bx) * 0.55 - tx * 1.2 - 0.6, by + (ey - by) * 0.55, ex, ey);
    lock.quadraticCurveTo(bx + (ex - bx) * 0.45 + tx * 1.7, by + (ey - by) * 0.45, bx + tx * 2, by + ty * 2 + 0.6);
    lock.closePath();
    fill(ctx, lock, j % 2 ? ink.maneLo : ink.mane, 0);
    line(ctx, curve(bx + tx * 0.4, by + 1.2, bx + (ex - bx) * 0.8, by + (ey - by) * 0.8, 0.6), ink.maneHi, 0.8, 0.5);
  }
  if (f.dress?.flower) {
    const [fx, fy] = at(0.86);
    maneFlower(ctx, fx - 0.4, fy - 0.5, foal ? 0.85 : 1.1, f.dress.flower);
  }
}

/** The mane done up: little knots along the crest, one braid running down it, or a row of plaits (each tied off with the ribbon, if there is one). */
function braidedMane(ctx: Ctx, f: PonyFig, at: (u: number) => [number, number], grazing: boolean, style: NonNullable<PonyDress["mane"]>) {
  const { ink, foal } = f;
  const ribbon = f.dress?.ribbon ? ribbonInk(f.dress.ribbon) : null;
  if (style === "knots") {
    // Little round knots all along the crest, as for a show.
    const N = foal ? 5 : 6;
    const r = foal ? 1.25 : 1.75;
    ctx.save();
    ctx.lineWidth = 0.45;
    for (let j = 0; j < N; j++) {
      const [bx, by] = at(0.12 + (j / (N - 1)) * 0.76);
      const ky = by + r * 0.9;
      const knot = ellipse(bx, ky, r, r * 0.9);
      ctx.fillStyle = ink.mane;
      ctx.fill(knot);
      ctx.strokeStyle = ink.maneLo;
      ctx.stroke(knot);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = ink.plaitHi;
      ctx.fill(ellipse(bx - r * 0.3, ky - r * 0.35, r * 0.42, r * 0.26));
      ctx.globalAlpha = 1;
      if (ribbon) line(ctx, curve(bx - r * 0.85, ky + r * 0.05, bx + r * 0.85, ky + r * 0.3, r * 0.3), ribbon.fill, foal ? 0.6 : 0.8, 1);
    }
    ctx.restore();
    return;
  }
  if (style === "running") {
    // One braid running along the crest, from behind the ears to the withers, tied off and left to hang.
    const off = foal ? 1.3 : 2.1;
    const pts: [number, number][] = [];
    for (let j = 0; j <= 13; j++) {
      const [bx, by] = at(0.96 - j * 0.07);
      pts.push([bx, by + off]);
    }
    plaitAlong(ctx, pts, foal ? 2.2 : 3.1, ink, ribbon);
    const [ex, ey] = pts[pts.length - 1]!;
    line(ctx, curve(ex, ey, ex - 0.8, ey + (foal ? 2.4 : 3.6), 0.4), ink.mane, foal ? 1.2 : 1.7, 1);
    if (ribbon) bow(ctx, ex, ey + 0.4, foal ? 1.2 : 1.6, ribbon);
    else fill(ctx, ellipse(ex, ey + 0.5, foal ? 1 : 1.4, foal ? 0.7 : 0.9), ink.maneLo, 0);
    return;
  }
  // A row of plaits hanging down the neck, each tied off at the end.
  const N = foal ? 5 : 7;
  for (let j = 0; j < N; j++) {
    const [bx, by] = at(0.12 + (j / (N - 1)) * 0.78);
    const len = foal ? 3.6 : 6 + Math.sin((j / (N - 1)) * Math.PI) * 1.6;
    const ddx = grazing ? 0.18 : -0.32;
    const dl = Math.hypot(ddx, 1);
    const ex = bx + (ddx / dl) * len;
    const ey = by + 0.6 + len / dl;
    plaitAlong(ctx, [[bx, by + 0.6], [ex, ey]], foal ? 1.5 : 1.9, ink, null);
    if (ribbon) tie(ctx, ex, ey, foal ? 0.6 : 0.75, ribbon);
    else fill(ctx, ellipse(ex, ey + 0.3, foal ? 0.6 : 0.8, foal ? 0.5 : 0.65), ink.maneLo, 0);
  }
}

/** The head: ears, a forelock, a soft eye, a mealy muzzle, and (when she's being ridden) a bridle. */
function ponyHead(ctx: Ctx, f: PonyFig, px: number, py: number, th: number, hk: number, munch: number, drowsy: boolean) {
  const { ink, coat, t, seed, foal } = f;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(th);
  ctx.scale(hk, hk);
  // (Ears point up, whichever way the head is held; now and then one flicks back.)
  const up = -th;
  const flick = Math.sin(t * 0.9 + seed) > 0.93 ? -0.55 : 0;
  const earLen = foal ? 5.6 : 6.2;
  const ear = (x: number, y: number, a: number, col: string, inner: string) => {
    fill(ctx, leaf(x, y, earLen, 2.4, a, 0.05), col, 0.3);
    fill(ctx, leaf(x + Math.sin(a) * 0.8, y - Math.cos(a) * 0.8, earLen * 0.62, 1.1, a, 0.05), inner, 0);
    if (coat.earTips) fill(ctx, leaf(x + Math.sin(a) * earLen * 0.55, y - Math.cos(a) * earLen * 0.55, earLen * 0.45, 1.6, a, 0.05), ink.mane, 0);
  };
  ear(3.4, -1.6, up + 0.12, ink.far, ink.deep);
  const head = new Path2D();
  head.moveTo(0.4, -1.2);
  head.bezierCurveTo(2.4, -2.4, 4.4, -2.3, 6, -2);
  head.bezierCurveTo(9.5, -1.5, 12.8, -1.4, 15.4, -0.9);
  head.bezierCurveTo(17.2, -0.5, 18.6, 0.7, 18.5, 2.4);
  head.bezierCurveTo(18.4, 3.6, 17.8, 4.4, 17.1, 4.7);
  head.bezierCurveTo(17.6, 5.4, 17.2, 6.6 + munch * 0.5, 15.8, 6.9 + munch * 0.6);
  head.bezierCurveTo(13, 7.4, 10, 8.4, 8.2, 9.6);
  head.bezierCurveTo(6.4, 10.8, 3.6, 10.6, 2.8, 8.4);
  head.bezierCurveTo(2.2, 6.8, 1, 4, 0, 2.4);
  head.bezierCurveTo(-0.8, 1.2, -0.6, -0.4, 0.4, -1.2);
  head.closePath();
  ctx.fillStyle = ink.coat;
  ctx.fill(head);
  ctx.save();
  ctx.clip(head);
  // Light down the face, a round shadowed cheek, the pale muzzle, and any white.
  line(ctx, curve(4.4, -1.1, 15.2, 0, 0.4), ink.hi, 2.2, 0.5);
  glow(ctx, 5.4, 8.4, 5.2, ink.lo, 0.6);
  glow(ctx, 4.8, 5, 3.4, ink.hi, 0.45);
  const m = ctx.createRadialGradient(16.6, 3.6, 0.5, 16.6, 3.6, 6);
  m.addColorStop(0, ink.muz);
  m.addColorStop(0.55, ink.muz);
  m.addColorStop(1, ink.muz0);
  ctx.fillStyle = m;
  ctx.fillRect(10, -2, 10, 10);
  ctx.fillStyle = SOCK;
  if (coat.face === "star") ctx.fill(poly([[4.6, -1.9], [6.3, -2.9], [7.9, -1.7], [6.3, -0.4]]));
  else if (coat.face === "blaze") {
    const b = new Path2D();
    b.moveTo(4.2, -2.4);
    b.bezierCurveTo(8, -2.4, 12, -1.6, 16.4, -0.8);
    b.bezierCurveTo(17.8, 0, 17.6, 1.8, 16.8, 2.2);
    b.bezierCurveTo(13, 0.6, 8.5, 0.2, 5, -0.1);
    b.closePath();
    ctx.fill(b);
  } else if (coat.face === "snip") ctx.fill(ellipse(17.3, 1.4, 1.5, 1.2));
  if (coat.dapple) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = ink.spot;
    ctx.fill(ellipse(4.6, 1.6, 2.2, 1.6));
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = ink.deep;
  ctx.lineWidth = 0.8;
  ctx.stroke(head);
  ctx.restore();
  line(ctx, curve(3.6, 8.9, 9.8, 8.5, -1.2), ink.deep, 0.7, 0.3);
  // Nostril and mouth.
  line(ctx, curve(15.8, 0.5, 16.9, 2.1, -0.9), ink.deep, 0.95, 0.75);
  line(ctx, curve(17.2, 4.8, 15.2, 5.2 + munch * 0.3, 0.3), ink.deep, 0.7, 0.5);
  // The eye: soft and dark, with lashes.
  const shut = blinking(t, seed + 2) ? 1 : drowsy ? 0.6 : 0;
  ctx.save();
  ctx.translate(7, 1.8);
  ctx.rotate(-0.22);
  if (!coat.dapple) glow(ctx, 0, 0, 3, ink.muzzle, 0.35);
  if (shut > 0.95) line(ctx, curve(-1.9, 0.2, 1.9, 0.2, 0.7), "#1e1612", 0.9, 1);
  else {
    ctx.fillStyle = "#1e1612";
    ctx.fill(ellipse(0, 0.3 * shut, 1.9, 1.4 * (1 - shut) + 0.3));
    if (shut < 0.3) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(0.6, -0.45, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (shut > 0) line(ctx, curve(-2, -1 + shut * 1.2, 2, -1 + shut * 1.2, -0.4), ink.deep, 0.8, 0.9);
  }
  for (const lx of [-0.4, 0.6, 1.5]) line(ctx, curve(lx, -1.2 + shut * 1.2, lx + 0.5, -2.1 + shut * 1.2, 0), "#1e1612", 0.45, 0.8);
  ctx.restore();
  ear(1.6, -1, up - 0.16 + flick, ink.coat, ink.lo);
  // The forelock, falling forwards between the ears.
  if (foal) line(ctx, curve(0.6, -1.4, 3.4, -1.4, -1), ink.mane, 1.8, 1);
  else {
    line(ctx, curve(0.8, -1.9, 4.8, -1, 0.9), ink.mane, 2.2, 1);
    line(ctx, curve(1.4, -2.2, 5.6, -1.7, 0.6), ink.maneHi, 1.1, 0.8);
    line(ctx, curve(0.4, -1.1, 3.6, 0, 0.6), ink.maneLo, 1.3, 1);
  }
  if (f.dress?.ribbon && !f.dress.mane) bow(ctx, foal ? 2 : 2.9, foal ? -1.9 : -2.3, foal ? 0.95 : 1.15, ribbonInk(f.dress.ribbon));
  if (f.tack) {
    // A bridle: headpiece and cheekpiece, browband, noseband, throatlatch, and the bit.
    line(ctx, curve(2.6, -1.8, 14.6, 4.6, 1.2), STRAP, 1.15, 1);
    line(ctx, curve(2.6, -2, 4.6, -2.4, 0), STRAP, 1.3, 1);
    line(ctx, curve(12.1, -1.4, 12.9, 7.8, -0.7), STRAP, 1.3, 1);
    line(ctx, curve(2.4, -1.4, 2.6, 7.8, -1.8), STRAP, 1, 1);
    ctx.strokeStyle = STEEL;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(15.2, 5, 1.1, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A saddle on a berry-red saddle cloth, with its girth and a stirrup. */
function ponySaddleOn(ctx: Ctx, d: number) {
  const cloth = new Path2D();
  cloth.moveTo(-8.6, -37.3 + d);
  cloth.bezierCurveTo(-3, -36.4 + d, 3.5, -36.3 + d, 8.8, -38 + d);
  cloth.bezierCurveTo(9.8, -34 + d, 9.9, -30.4 + d, 9.4, -27.8 + d);
  cloth.bezierCurveTo(3, -26.6 + d, -3, -26.6 + d, -8.2, -27.8 + d);
  cloth.bezierCurveTo(-9, -31 + d, -9, -34.4 + d, -8.6, -37.3 + d);
  cloth.closePath();
  fill(ctx, cloth, CLOTH, 0.35);
  ctx.save();
  ctx.clip(cloth);
  line(ctx, curve(-8.4, -28.8 + d, 9.6, -28.8 + d, -1.2), PIPING, 1.1, 0.9);
  ctx.restore();
  // The girth, under her belly.
  line(ctx, curve(3.6, -29 + d, 5, -17.8 + d, -0.6), STRAP, 2.2, 1);
  const seat = new Path2D();
  seat.moveTo(-6.4, -40.4 + d);
  seat.bezierCurveTo(-4.8, -37.2 + d, 2.4, -37 + d, 6.6, -39.6 + d);
  seat.bezierCurveTo(7.6, -37.4 + d, 7.4, -35 + d, 6.4, -33.4 + d);
  seat.lineTo(6.2, -28.6 + d);
  seat.bezierCurveTo(3, -28 + d, -0.6, -28 + d, -2.2, -28.8 + d);
  seat.lineTo(-3.4, -35.2 + d);
  seat.bezierCurveTo(-5.4, -36.2 + d, -6.6, -38.2 + d, -6.4, -40.4 + d);
  seat.closePath();
  fill(ctx, seat, LEATHER, 0.4);
  line(ctx, curve(-5.4, -38.6 + d, 5.6, -38.4 + d, 1.4), shade(LEATHER, 0.25), 1.1, 0.7);
  line(ctx, curve(-2.6, -33.8 + d, 6, -33.6 + d, 0.6), STRAP, 0.8, 0.6);
  // The stirrup, hanging from its leather (just where her foot goes).
  line(ctx, curve(3.6, -33.4 + d, 4, -31.4 + d, 0), STRAP, 1, 1);
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1.8, -28.8 + d);
  ctx.lineTo(2.6, -31.2 + d);
  ctx.lineTo(5.4, -31.2 + d);
  ctx.lineTo(6.2, -28.8 + d);
  ctx.closePath();
  ctx.stroke();
}
