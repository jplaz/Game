/*
 * A building's door swinging open as she goes in (and shut again behind her as she comes out).
 * It's drawn over the building's own picture, cut from that picture, so a door that's shut is just
 * as it was painted; open, it's turned back into the room on its hinges, and the room shows beyond
 * it: dark, warm, a little light on the floor just inside. Plain fills and gradients only (no blur),
 * so it costs next to nothing on a phone.
 */
import type { Ctx } from "../engine/paint";
import type { DoorShape } from "../engine/sprites";

/** A 2D affine transform, as the canvas takes it: [a, b, c, d, e, f]. */
type Affine = readonly [number, number, number, number, number, number];

/** How far round a door goes, wide open (about 70 degrees). */
const SWING = 1.22;
/**
 * How far up the far edge of a door seems to go, for every unit it goes back into the room (the
 * view looks down on the world a little, so what's further back is a little higher up).
 */
const DEPTH = 0.42;
/** How thick a door is, seen edge-on as it turns. */
const THICK = 3;

/** First `n`, then `m`: the transform that does both. */
function mul(m: Affine, n: Affine): Affine {
  const [a, b, c, d, e, f] = m;
  const [a2, b2, c2, d2, e2, f2] = n;
  return [a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2, a * e2 + c * f2 + e, b * e2 + d * f2 + f];
}

function invert(m: Affine): Affine {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c || 1;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

function apply(m: Affine, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/**
 * From the door's own corner (its top-left, with the threshold along its foot) to the picture's
 * top-left: on a crooked house, leaning over with the wall it's in.
 */
export function doorFrame(d: DoorShape): Affine {
  const l = d.lean ?? 0;
  return [1, 0, -l, 1, d.x + l * d.h, d.y];
}

/** The doorway's shape, from the door's own corner. */
export function doorwayPath(d: DoorShape): Path2D {
  const p = new Path2D();
  const { w, h } = d;
  if (d.round) {
    const r = w / 2;
    p.moveTo(0, h);
    p.lineTo(0, r);
    p.arc(r, r, r, Math.PI, 0);
    p.lineTo(w, h);
    p.closePath();
  } else if (d.arch) {
    p.moveTo(0, h);
    p.lineTo(0, d.arch);
    p.quadraticCurveTo(w / 2, -d.arch, w, d.arch);
    p.lineTo(w, h);
    p.closePath();
  } else if (d.radius && "roundRect" in p) p.roundRect(0, 0, w, h, d.radius);
  else p.rect(0, 0, w, h);
  return p;
}

/** The door's leaves (one, or a pair meeting in the middle), each with the side it's hung on. */
export function leavesOf(d: DoorShape): { u0: number; u1: number; hinge: "left" | "right" }[] {
  if (d.pair) {
    return [
      { u0: 0, u1: d.w / 2, hinge: "left" },
      { u0: d.w / 2, u1: d.w, hinge: "right" },
    ];
  }
  return [{ u0: 0, u1: d.w, hinge: d.hinge ?? "left" }];
}

/** A leaf turned `th` back into the room on its hinges (from the door's own corner). */
export function swung(leaf: { u0: number; u1: number; hinge: "left" | "right" }, th: number): Affine {
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  if (leaf.hinge === "left") return [cos, -DEPTH * sin, 0, 1, leaf.u0 * (1 - cos), DEPTH * leaf.u0 * sin];
  return [cos, DEPTH * sin, 0, 1, leaf.u1 * (1 - cos), -DEPTH * leaf.u1 * sin];
}

/** The room beyond the doorway, seen through it: dark and warm, the light from the door on the floor just inside. */
function paintInside(ctx: Ctx, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#231914");
  g.addColorStop(0.55, "#38291f");
  g.addColorStop(1, "#4f3a2b");
  ctx.fillStyle = g;
  ctx.fillRect(-4, -h, w + 8, h * 2 + 4);
  const glow = ctx.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, Math.max(w, h) * 0.75);
  glow.addColorStop(0, "rgba(255,212,150,0.30)");
  glow.addColorStop(1, "rgba(255,212,150,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-4, -h, w + 8, h * 2 + 4);
  const floor = ctx.createLinearGradient(0, h * 0.78, 0, h);
  floor.addColorStop(0, "rgba(168,126,90,0)");
  floor.addColorStop(1, "rgba(186,142,102,0.6)");
  ctx.fillStyle = floor;
  ctx.fillRect(-4, h * 0.78, w + 8, h * 0.22 + 4);
}

/**
 * The door of a building's picture, `open` of the way open (0: shut, just as it's painted; 1:
 * wide open). `img` is the picture as it's drawn (`pw` by `ph` in world units), and (x0, y0) its
 * top-left in the world.
 */
export function drawDoorSwing(ctx: Ctx, img: HTMLCanvasElement, pw: number, ph: number, x0: number, y0: number, d: DoorShape, open: number, alpha = 1) {
  if (d.open || open <= 0.002 || !img.width || !img.height) return;
  const th = Math.min(1, open) * SWING;
  const F = doorFrame(d);
  const back = invert(F);
  const way = doorwayPath(d);
  // (Only the part of the picture the door's in is drawn again: on a picture as wide as a villa, the rest is nothing to do with it.)
  const kx = img.width / pw;
  const ky = img.height / ph;
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x0, y0);
  ctx.transform(...F);
  ctx.clip(way);
  paintInside(ctx, d.w, d.h);
  for (const leaf of leavesOf(d)) {
    const S = swung(leaf, th);
    const corners = [apply(F, leaf.u0, 0), apply(F, leaf.u1, 0), apply(F, leaf.u0, d.h), apply(F, leaf.u1, d.h)];
    const bx0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0])) - 2));
    const by0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1])) - 2));
    const bx1 = Math.min(pw, Math.ceil(Math.max(...corners.map((c) => c[0])) + 2));
    const by1 = Math.min(ph, Math.ceil(Math.max(...corners.map((c) => c[1])) + 2));
    if (bx1 <= bx0 || by1 <= by0) continue;
    ctx.save();
    ctx.transform(...S);
    ctx.clip(way);
    ctx.beginPath();
    ctx.rect(leaf.u0, -d.h, leaf.u1 - leaf.u0, d.h * 3);
    ctx.clip();
    ctx.transform(...back);
    ctx.drawImage(img, bx0 * kx, by0 * ky, (bx1 - bx0) * kx, (by1 - by0) * ky, bx0, by0, bx1 - bx0, by1 - by0);
    // (Turned away from the daylight, it's in shadow: the further round, the deeper.)
    ctx.fillStyle = `rgba(26,18,13,${(0.5 * Math.sin(th)).toFixed(3)})`;
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.restore();
    // Its edge, seen as it turns: a sliver of the door's thickness along the side that swung away.
    const free = leaf.hinge === "left" ? leaf.u1 : leaf.u0;
    const [ex, ey] = apply(S, free, 0);
    const [, eb] = apply(S, free, d.h);
    const tw = THICK * Math.sin(th);
    ctx.fillStyle = "rgba(58,40,28,0.85)";
    ctx.fillRect(leaf.hinge === "left" ? ex : ex - tw, ey, tw, eb - ey);
  }
  ctx.restore();
}

/**
 * Seen through the doorway only: for her as she goes in, once she's past the threshold (the wall
 * the door's in is in front of her then, all but the doorway). (x0, y0): the picture's top-left.
 */
export function clipToDoorway(ctx: Ctx, x0: number, y0: number, d: DoorShape) {
  const F = doorFrame(d);
  ctx.translate(x0, y0);
  ctx.transform(...F);
  ctx.clip(doorwayPath(d));
  ctx.transform(...invert(F));
  ctx.translate(-x0, -y0);
}

/** (For tests: where a point of the door, from its own corner, is on the picture, turned this far open.) */
export function doorPointAt(d: DoorShape, u: number, v: number, open: number): [number, number] {
  const leaf = leavesOf(d).find((l) => u >= l.u0 && u <= l.u1) ?? leavesOf(d)[0]!;
  return apply(mul(doorFrame(d), swung(leaf, Math.min(1, open) * SWING)), u, v);
}
