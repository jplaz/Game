/*
 * The North's animals, in Bloom's hand (its fox, grown into a wolf): direwolves and their pups,
 * grey wolves of the Wolfswood, and the little dragon and the river trout a rider might take as
 * a companion. Drawn live each frame (they move), facing right at dir 1, left at -1.
 */
import { shade } from "../../bloom/engine/core";
import { curve, ellipse, glow, line, shadow, type Ctx } from "../../bloom/engine/paint";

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

function eye(ctx: Ctx, x: number, y: number, r: number, col: string, shut = false) {
  ctx.fillStyle = col;
  ctx.beginPath();
  if (shut) ctx.ellipse(x, y, r * 1.2, r * 0.3, 0, 0, Math.PI * 2);
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (!shut) {
    ctx.fillStyle = "#1c1612";
    ctx.beginPath();
    ctx.arc(x + r * 0.15, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

export type WolfPose = "sit" | "walk" | "run" | "lunge" | "sleep" | "howl" | "hurt";
export type Coat = "grey" | "white" | "black" | "brown";

const COATS: Record<Coat, { fur: string; deep: string; pale: string; eye: string }> = {
  grey: { fur: "#8e8b86", deep: "#5f5d59", pale: "#d9d5cc", eye: "#e0b84a" },
  white: { fur: "#ecebe6", deep: "#bdbbb4", pale: "#ffffff", eye: "#c2362e" },
  black: { fur: "#3d3b3c", deep: "#262425", pale: "#6e6a66", eye: "#e8c34a" },
  brown: { fur: "#8a6f55", deep: "#5e4a38", pale: "#cdb89c", eye: "#e0b84a" },
};

/**
 * A wolf (a direwolf at size 1.5 or so, a pup at 0.8): sitting, trotting, running, lunging with
 * its jaws open, curled up asleep, howling, or flinching from a blow.
 */
export function drawWolf(ctx: Ctx, x: number, y: number, o: { pose: WolfPose; dir: number; t: number; step: number; coat?: Coat; size?: number }) {
  const c = COATS[o.coat ?? "grey"];
  const s = o.size ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.dir * s, s);
  shadow(ctx, 0, 1, o.pose === "sit" || o.pose === "howl" ? 16 : 22, 4.6, 0.3);
  if (o.pose === "sleep") {
    const b = 1 + Math.sin(o.t * 1.4) * 0.03;
    fill(ctx, ellipse(0, -8, 19 * b, 9 * b), c.fur);
    const tail = new Path2D();
    tail.moveTo(-16, -4);
    tail.quadraticCurveTo(-6, 6, 13, 1);
    line(ctx, tail, c.deep, 8, 1);
    line(ctx, tail, c.fur, 6, 1);
    fill(ctx, ellipse(12, -11, 8, 6.4), c.fur);
    for (const sx of [-1, 1]) {
      const ear = new Path2D();
      ear.moveTo(12 + sx * 2.4 - 2.6, -15);
      ear.lineTo(12 + sx * 3.6, -21);
      ear.lineTo(12 + sx * 2.4 + 2.6, -15.5);
      ear.closePath();
      fill(ctx, ear, c.deep);
    }
    line(ctx, curve(10, -11, 14, -11, 1), "#2b221d", 1, 0.9);
    ctx.restore();
    return;
  }
  if (o.pose === "sit" || o.pose === "howl") {
    const howl = o.pose === "howl";
    const tail = new Path2D();
    tail.moveTo(-8, -2);
    tail.quadraticCurveTo(-24, -2, -20 + Math.sin(o.t * 1.2) * 2, -14);
    line(ctx, tail, c.deep, 9, 1);
    line(ctx, tail, c.fur, 7, 1);
    const body = new Path2D();
    body.moveTo(-11, 0);
    body.quadraticCurveTo(-15, -20, -5, -28);
    body.lineTo(6, -28);
    body.quadraticCurveTo(14, -20, 11, 0);
    body.closePath();
    fill(ctx, body, c.fur);
    // The ruff, and the pale chest.
    fill(ctx, ellipse(1, -22, 10, 8), shade(c.fur, 0.06), 0.2);
    fill(ctx, ellipse(2, -15, 5.5, 9), c.pale, 0.15);
    for (const px of [-4, 4]) {
      line(ctx, curve(px, -10, px, -1, 0), c.fur, 3.6, 1);
      fill(ctx, ellipse(px, -0.5, 2.8, 1.8), c.deep, 0.2);
    }
    ctx.save();
    if (howl) {
      ctx.translate(2, -30);
      ctx.rotate(-0.7);
      ctx.translate(-2, 30);
    }
    fill(ctx, ellipse(2, -34, 8.6, 7.4), c.fur);
    for (const sx of [-1, 1]) {
      const ear = new Path2D();
      ear.moveTo(2 + sx * 2.5 - 2.8, -39);
      ear.lineTo(2 + sx * 6, -47);
      ear.lineTo(2 + sx * 6.6 + 1, -37);
      ear.closePath();
      fill(ctx, ear, c.deep);
    }
    // Muzzle, longer than a fox's, forward.
    const muzzle = new Path2D();
    muzzle.moveTo(6, -36);
    muzzle.quadraticCurveTo(16, -34, 17, -29);
    muzzle.quadraticCurveTo(10, -27, 5, -29);
    muzzle.closePath();
    fill(ctx, muzzle, c.pale, 0.25);
    ctx.fillStyle = "#2b221d";
    ctx.beginPath();
    ctx.arc(16.5, -31, 1.4, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, 6, -36, 1.3, c.eye, howl);
    ctx.restore();
    ctx.restore();
    return;
  }
  // On its feet: trotting, running, lunging, flinching.
  const run = o.pose === "run" || o.pose === "lunge";
  const lunge = o.pose === "lunge";
  const hurt = o.pose === "hurt";
  const ph = Math.sin(o.step * Math.PI * 2);
  const reach = run ? 5 : 3;
  const legs: [number, number][] = lunge
    ? [
        [-12, -0.7],
        [-8, -0.9],
        [9, 1],
        [13, 1],
      ]
    : [
        [-12, ph],
        [-8, -ph],
        [8, -ph],
        [12, ph],
      ];
  ctx.save();
  if (hurt) ctx.translate(-3, -1);
  if (lunge) ctx.rotate(-0.12);
  for (const [lx, p] of legs) {
    line(ctx, curve(lx, -12, lx + p * reach, -1, 0), c.fur, 3.6, 1);
    line(ctx, curve(lx + p * reach * 0.8, -4, lx + p * reach, -0.5, 0), c.deep, 3.4, 1);
  }
  const tail = new Path2D();
  tail.moveTo(-17, -16);
  tail.quadraticCurveTo(-28, -15 + Math.sin(o.t * 3) * 2 - (run ? 3 : 0), -33, run ? -12 : -6);
  line(ctx, tail, c.deep, 8.5, 1);
  line(ctx, tail, c.fur, 6.4, 1);
  const body = ellipse(0, -16, lunge ? 20 : 18, 8);
  fill(ctx, body, c.fur);
  fill(ctx, ellipse(4, -12, 9, 3.6), c.pale, 0.15);
  fill(ctx, ellipse(10, -20, 8, 7.4), shade(c.fur, 0.05), 0.2);
  // The head, the long muzzle, ears back when it runs.
  const hx = lunge ? 4 : 0;
  const head = new Path2D();
  head.moveTo(11 + hx, -27);
  head.quadraticCurveTo(19 + hx, -30, 29 + hx, -21);
  head.quadraticCurveTo(21 + hx, -16, 12 + hx, -17);
  head.closePath();
  fill(ctx, head, c.fur);
  fill(ctx, ellipse(23 + hx, -20, 5.4, 2.4), c.pale, 0.2);
  for (const ex of [13, 17]) {
    const ear = new Path2D();
    ear.moveTo(ex + hx - 2.6, -26);
    ear.lineTo(ex + hx - (run ? 4 : 0), run ? -31 : -34);
    ear.lineTo(ex + hx + 2.8, -26.5);
    ear.closePath();
    fill(ctx, ear, c.deep);
  }
  eye(ctx, 19 + hx, -24, 1.3, c.eye, hurt);
  if (lunge || hurt) {
    // Jaws open, teeth showing.
    const jaw = new Path2D();
    jaw.moveTo(17 + hx, -18);
    jaw.quadraticCurveTo(25 + hx, -13, 29 + hx, -16);
    jaw.lineTo(27 + hx, -18);
    jaw.closePath();
    fill(ctx, jaw, "#7a2a2a", 0.2);
    ctx.fillStyle = "#f4efe4";
    for (const tx of [21, 24, 27]) {
      ctx.beginPath();
      ctx.moveTo(tx + hx - 0.8, -19);
      ctx.lineTo(tx + hx, -17.2);
      ctx.lineTo(tx + hx + 0.8, -19);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#2b221d";
  ctx.beginPath();
  ctx.arc(29 + hx, -21, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** A dragon no bigger than a cat (an Emberling), hovering, its wings beating, a wisp of smoke from its nose. */
export function drawWhelp(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; breathe?: number; size?: number; col?: string }) {
  const col = o.col ?? "#3a2a30";
  const belly = "#c8643a";
  const s = o.size ?? 1;
  const hover = Math.sin(o.t * 3.2) * 2.4;
  ctx.save();
  shadow(ctx, x, y + 1, 9 * s, 2.6 * s, 0.22);
  ctx.translate(x, y - 34 * s + hover);
  ctx.scale(o.dir * s, s);
  const flap = Math.sin(o.t * 11);
  // Wings, behind and before.
  for (const [k, a] of [
    [-1, 0.75],
    [1, 1],
  ] as const) {
    const wing = new Path2D();
    const tipY = -12 - flap * 9 * k;
    wing.moveTo(-1, -3);
    wing.quadraticCurveTo(-8, tipY - 4, -15, tipY);
    wing.lineTo(-11, tipY + 6);
    wing.lineTo(-8, tipY + 4);
    wing.lineTo(-5, tipY + 8);
    wing.quadraticCurveTo(-3, -1, -1, -3);
    ctx.globalAlpha = a;
    fill(ctx, wing, k < 0 ? shade(col, -0.2) : shade(col, 0.15));
    ctx.globalAlpha = 1;
  }
  const tail = new Path2D();
  tail.moveTo(-6, 0);
  tail.quadraticCurveTo(-16, 6, -22, 1 + Math.sin(o.t * 2) * 2);
  line(ctx, tail, col, 3, 1);
  fill(ctx, ellipse(-1, 0, 8, 5), col);
  fill(ctx, ellipse(0, 2, 5, 2.4), belly, 0.15);
  const neck = new Path2D();
  neck.moveTo(4, -2);
  neck.quadraticCurveTo(8, -8, 10, -10);
  line(ctx, neck, col, 4, 1);
  fill(ctx, ellipse(12, -11, 4.6, 3.2), col);
  // Horns, and the ember of an eye.
  line(ctx, curve(10, -13, 7, -17, 0), "#d9c8a8", 1.2, 1);
  eye(ctx, 13, -12, 0.9, "#ffb43a");
  if (o.breathe && o.breathe > 0) {
    glow(ctx, 22, -10, 10 * o.breathe, "#ff8a3a", 0.6 * o.breathe);
    const fire = new Path2D();
    fire.moveTo(15, -11);
    fire.quadraticCurveTo(24, -16 * o.breathe, 32 * o.breathe + 14, -10);
    fire.quadraticCurveTo(24, -5, 15, -9.5);
    ctx.fillStyle = "rgba(255,170,70,0.9)";
    ctx.fill(fire);
  }
  ctx.restore();
}

/** A river trout (a Riverfry), leaping through a little ball of river water that goes where its rider goes. */
export function drawRiverfry(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; size?: number }) {
  const s = o.size ?? 1;
  const bob = Math.sin(o.t * 2.4) * 2;
  ctx.save();
  shadow(ctx, x, y + 1, 9 * s, 2.6 * s, 0.2);
  ctx.translate(x, y - 22 * s + bob);
  ctx.scale(o.dir * s, s);
  const orb = ellipse(0, 0, 12, 11);
  ctx.save();
  ctx.globalAlpha = 0.55;
  fill(ctx, orb, "#9fc4d2", 0.4);
  ctx.restore();
  const k = Math.sin(o.t * 4);
  const fish = new Path2D();
  fish.moveTo(-7, k);
  fish.quadraticCurveTo(0, -5, 7, 0);
  fish.quadraticCurveTo(0, 4, -7, k);
  fill(ctx, fish, "#9aa58a", 0.3);
  ctx.fillStyle = "#c97f6a";
  ctx.fillRect(-4, -0.6, 8, 1.2);
  const tail = new Path2D();
  tail.moveTo(-6, k);
  tail.lineTo(-11, -3 + k);
  tail.lineTo(-11, 3 + k);
  tail.closePath();
  fill(ctx, tail, "#8a9478", 0.2);
  eye(ctx, 4, -0.8, 0.7, "#1c1612");
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.ellipse(-4, -6, 3, 1.4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A raven, on the ground or flying over. */
export function drawRaven(ctx: Ctx, x: number, y: number, o: { dir: number; t: number; flying: boolean; hop?: number }) {
  ctx.save();
  if (!o.flying) shadow(ctx, x, y + 1, 6, 2, 0.2);
  ctx.translate(x, y - (o.hop ?? 0) * 4);
  ctx.scale(o.dir, 1);
  const black = "#1e1c21";
  if (o.flying) {
    const flap = Math.sin(o.t * 9);
    for (const k of [-1, 1]) {
      const w = new Path2D();
      w.moveTo(0, -2);
      w.quadraticCurveTo(-4, -10 * flap * k - 4, -14, -6 * flap * k - 4);
      w.quadraticCurveTo(-6, 0, 0, 0);
      fill(ctx, w, black, 0.2);
    }
  }
  fill(ctx, ellipse(0, -5, 7, 4), black, 0.2);
  fill(ctx, ellipse(6, -8, 3.4, 3), black, 0.2);
  const beak = new Path2D();
  beak.moveTo(8.5, -8.6);
  beak.lineTo(13, -7.6);
  beak.lineTo(8.6, -6.6);
  beak.closePath();
  fill(ctx, beak, "#3b3a3f", 0.2);
  line(ctx, curve(-6, -5, -11, -3, 0), black, 2.6, 1);
  if (!o.flying) for (const lx of [-1, 2]) line(ctx, curve(lx, -2, lx, 0, 0), "#3b3a3f", 0.8, 1);
  ctx.restore();
}
