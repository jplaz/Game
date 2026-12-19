/*
 * Furniture for the houses she visits, made to order so no two houses share the same things: a
 * camel-back sofa or a chesterfield, a wing chair or a cane one, a brass bed under a patchwork
 * quilt or a painted one under stripes, a scrubbed farmhouse table or a little round one in a
 * cloth, ladder-back chairs or Windsors, a dresser of plates or of jugs, wardrobes, a range, a
 * stone sink, a bath with feet, lamps (lit or not), windows that look out on each house's own
 * view (the garden, the sea, the snow, the lake, the woods), and a front door to match.
 *
 * Everything is drawn front on, standing on its tiles like the rest of the furniture; things
 * that turn (a chair, an armchair) can face either way.
 */
import { between, hash, pick, rng, shade } from "../engine/core";
import { curve, ellipse, glow, leaf, line, poly, rect, shadow, speckle, wash, type Ctx } from "../engine/paint";
import { seatedOn, type Rest, type SpriteDef } from "../engine/sprites";
import { doorway, type Outside } from "./doorway";

const s = (key: string, w: number, h: number, ax: number, ay: number, draw: (ctx: Ctx) => void, rest?: Rest): SpriteDef => ({ key, w, h, ax, ay, draw, ...(rest ? { rest } : {}) });
/** The way she faces, sitting in a seat that faces this way (out into the room, to one side, or away). */
const facingOf = (f: Facing | "back" | undefined): 0 | 1 | 2 | 3 => (f === "back" ? 1 : f === "left" ? 2 : f === "right" ? 3 : 0);
const seedOf = (key: string) => [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export type Pattern = "plain" | "floral" | "check" | "stripe" | "dots" | "tartan";
export type Fabric = { col: string; pattern?: Pattern; ink?: string };
export type Facing = "front" | "left" | "right";

function woodish(ctx: Ctx, p: Path2D, col: string, box: [number, number, number, number]) {
  wash(ctx, p, col, { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3, soft: 0.3, box });
}

/** A fabric over a shape: its colour, and its pattern on top (clipped to the shape). */
function upholster(ctx: Ctx, p: Path2D, f: Fabric, box: [number, number, number, number], tone = 0) {
  const col = shade(f.col, tone);
  wash(ctx, p, col, { alpha: 1, edge: 0.45, light: 0.4, soft: 0.4, box });
  const ink = f.ink ?? shade(f.col, f.pattern === "tartan" ? -0.3 : 0.35);
  if (!f.pattern || f.pattern === "plain") return;
  ctx.save();
  ctx.clip(p);
  const [bx, by, bw, bh] = box;
  ctx.fillStyle = ink;
  switch (f.pattern) {
    case "floral": {
      const r = rng(seedOf(f.col + f.pattern));
      for (let i = 0; i < Math.ceil((bw * bh) / 90); i++) {
        const x = bx + r() * bw;
        const y = by + r() * bh;
        ctx.globalAlpha = 0.7;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(x + Math.cos(k * 1.57) * 1.6, y + Math.sin(k * 1.57) * 1.6, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "check":
      ctx.globalAlpha = 0.28;
      for (let x = bx; x < bx + bw; x += 8) ctx.fillRect(x, by, 4, bh);
      for (let y = by; y < by + bh; y += 8) ctx.fillRect(bx, y, bw, 4);
      break;
    case "tartan":
      ctx.globalAlpha = 0.35;
      for (let x = bx; x < bx + bw; x += 12) ctx.fillRect(x, by, 3, bh);
      for (let y = by; y < by + bh; y += 12) ctx.fillRect(bx, y, bw, 3);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = "#f3e9c8";
      for (let x = bx + 6; x < bx + bw; x += 12) ctx.fillRect(x, by, 1, bh);
      for (let y = by + 6; y < by + bh; y += 12) ctx.fillRect(bx, y, bw, 1);
      break;
    case "stripe":
      ctx.globalAlpha = 0.4;
      for (let x = bx; x < bx + bw; x += 7) ctx.fillRect(x, by, 3, bh);
      break;
    case "dots":
      ctx.globalAlpha = 0.6;
      for (let y = by + 3; y < by + bh; y += 6) for (let x = bx + ((y / 6) % 2 ? 3 : 0); x < bx + bw; x += 6) ctx.fillRect(x, y, 1.6, 1.6);
      break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Seats

export type SofaStyle = "camel" | "chesterfield" | "slipcover" | "settle";

/** A sofa against a wall, `w` tiles wide (2 or 3): its cushions, and perhaps a throw over the arm. */
export function sofa(key: string, o: { w?: 2 | 3; fabric: Fabric; style: SofaStyle; cushions?: readonly string[]; wood?: string; throw?: string }): SpriteDef {
  const W = (o.w ?? 2) * 44 + 12;
  const H = 80;
  return s(`sofa-${key}`, W, H, W / 2, H - 8, (ctx) => {
    const f = o.fabric;
    const wd = o.wood ?? "#6a4c36";
    shadow(ctx, W / 2, H - 8, W / 2 - 4, 8, 0.3);
    for (const x of [10, W - 10]) woodish(ctx, rect(x - 3, H - 22, 6, 13, 2), wd, [x - 3, H - 22, 6, 13]);
    if (o.style === "settle") {
      // A high-backed wooden settle, cushions along the seat.
      woodish(ctx, rect(4, 6, W - 8, 46, 4), wd, [4, 6, W - 8, 46]);
      for (let i = 0; i < Math.floor((W - 16) / 14); i++) line(ctx, curve(12 + i * 14, 10, 12 + i * 14, 48, 0), shade(wd, -0.25), 1, 0.6);
      woodish(ctx, rect(2, 4, W - 4, 6, 2), shade(wd, 0.1), [2, 4, W - 4, 6]);
      upholster(ctx, rect(6, 44, W - 12, 16, 5), f, [6, 44, W - 12, 16]);
      for (const x of [0, W - 10]) woodish(ctx, rect(x, 30, 10, 36, 3), shade(wd, 0.05), [x, 30, 10, 36]);
    } else {
      const back = o.style === "camel" ? poly([[8, 30], [W * 0.3, 14], [W / 2, 10], [W * 0.7, 14], [W - 8, 30], [W - 8, 46], [8, 46]]) : rect(8, o.style === "chesterfield" ? 20 : 16, W - 16, 32, o.style === "slipcover" ? 12 : 8);
      upholster(ctx, back, f, [6, 8, W - 12, 42], -0.1);
      if (o.style === "chesterfield") {
        // Buttons in the deep-buttoned back.
        ctx.fillStyle = shade(f.col, -0.35);
        for (let k = 0; k < 2; k++) for (let x = 18 + (k % 2) * 8; x < W - 16; x += 16) {
          ctx.beginPath();
          ctx.arc(x, 28 + k * 9, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      upholster(ctx, rect(6, 40, W - 12, 24, 7), f, [6, 40, W - 12, 24]);
      // The seat cushions, two or three.
      const n = (o.w ?? 2) === 3 ? 3 : 2;
      const cw = (W - 28) / n;
      for (let i = 0; i < n; i++) upholster(ctx, rect(14 + i * cw, 40, cw - 2, 11, 4), f, [14 + i * cw, 40, cw - 2, 11], 0.08);
      const arm = o.style === "chesterfield" ? 30 : 32;
      for (const x of [2, W - 16]) upholster(ctx, rect(x, arm, 14, 34, o.style === "slipcover" ? 7 : 5), f, [x, arm, 14, 34], 0.05);
      if (o.style === "slipcover") for (let x = 6; x < W - 6; x += 5) line(ctx, curve(x, 62, x + 2, 66, 0), shade(f.col, -0.15), 0.8, 0.6);
    }
    // Scatter cushions.
    (o.cushions ?? []).forEach((c, i, all) => {
      const span = W - 40;
      const x = 18 + (all.length === 1 ? span / 2 - 9 : (i * span) / Math.max(1, all.length - 1)) - (all.length === 1 ? 0 : 6);
      wash(ctx, rect(x, 28, 18, 15, 5), c, { alpha: 1, edge: 0.45, light: 0.45 });
    });
    if (o.throw) {
      wash(ctx, poly([[W - 26, 26], [W - 4, 30], [W - 6, 58], [W - 22, 56]]), o.throw, { alpha: 1, edge: 0.4, light: 0.3 });
      for (let i = 0; i < 5; i++) line(ctx, curve(W - 24, 32 + i * 5, W - 8, 34 + i * 5, 0), shade(o.throw, -0.2), 0.8, 0.6);
    }
  }, { kind: "seat", dx: 0, dy: -4, facing: 0, noun: o.style === "settle" ? "settle" : "sofa", edge: 12 });
}

export type ChairStyle = "wing" | "club" | "slipper" | "cane" | "windsor-arm";

/** An armchair: wing, club, slipper, cane, or a Windsor with arms; facing out into the room, or to one side. */
export function armchair(key: string, o: { fabric: Fabric; style: ChairStyle; facing?: Facing; wood?: string; throw?: string }): SpriteDef {
  const W = 60;
  const H = 80;
  return s(`armchair-${key}-${o.facing ?? "front"}`, W, H, W / 2, H - 8, (ctx) => {
    shadow(ctx, W / 2, H - 8, 24, 6, 0.3);
    ctx.save();
    if (o.facing === "left") {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    const f = o.fabric;
    const wd = o.wood ?? "#6a4c36";
    const side = o.facing === "left" || o.facing === "right";
    if (o.style === "cane" || o.style === "windsor-arm") {
      const cane = o.style === "cane";
      const frame = cane ? "#c9a46a" : wd;
      for (const x of [12, W - 12]) woodish(ctx, rect(x - 2.5, 40, 5, 30, 2), frame, [x - 2.5, 40, 5, 30]);
      if (side) {
        woodish(ctx, rect(10, 10, 6, 52, 2), frame, [10, 10, 6, 52]);
        woodish(ctx, rect(10, 44, 38, 8, 3), frame, [10, 44, 38, 8]);
        upholster(ctx, rect(16, 36, 32, 10, 4), f, [16, 36, 32, 10]);
      } else {
        if (cane) {
          wash(ctx, ellipse(W / 2, 30, 22, 24), "#d8b67a", { alpha: 1, edge: 0.5, light: 0.3 });
          ctx.strokeStyle = "rgba(120,90,40,0.35)";
          ctx.lineWidth = 0.8;
          for (let k = -3; k <= 3; k++) {
            ctx.beginPath();
            ctx.ellipse(W / 2, 30, Math.abs(k) * 6 + 2, 22, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          line(ctx, curve(10, 46, W - 10, 46, -38), frame, 4, 1);
          for (let i = 0; i < 6; i++) line(ctx, curve(16 + i * 6, 46, 16 + i * 6 + (i - 2.5) * 0.8, 16 + Math.abs(i - 2.5) * 2, 0), shade(frame, 0.08), 2, 1);
        }
        woodish(ctx, rect(6, 44, W - 12, 8, 3), frame, [6, 44, W - 12, 8]);
        upholster(ctx, rect(12, 36, W - 24, 11, 4), f, [12, 36, W - 24, 11]);
        for (const x of [3, W - 9]) woodish(ctx, rect(x, 34, 6, 14, 2), frame, [x, 34, 6, 14]);
      }
    } else {
      for (const x of [12, W - 12]) woodish(ctx, rect(x - 2.5, 62, 5, 9, 1.5), wd, [x - 2.5, 62, 5, 9]);
      if (side) {
        upholster(ctx, rect(8, o.style === "wing" ? 6 : 16, 16, o.style === "wing" ? 56 : 46, 8), f, [8, 6, 16, 56], -0.12);
        upholster(ctx, rect(8, 40, 42, 24, 6), f, [8, 40, 42, 24]);
        upholster(ctx, rect(14, 32, 34, 10, 5), f, [14, 32, 34, 10], 0.06);
      } else {
        const top = o.style === "wing" ? 6 : o.style === "slipper" ? 10 : 16;
        upholster(ctx, rect(10, top, W - 20, 50 - top, o.style === "slipper" ? 14 : 10), f, [8, top, W - 16, 50 - top], -0.12);
        if (o.style === "wing") for (const x of [6, W - 16]) upholster(ctx, poly([[x, 12], [x + 10, 8], [x + 10, 40], [x, 42]]), f, [x, 8, 10, 34], -0.05);
        upholster(ctx, rect(8, 40, W - 16, 24, 6), f, [8, 40, W - 16, 24]);
        upholster(ctx, rect(14, 38, W - 28, 11, 4), f, [14, 38, W - 28, 11], 0.08);
        if (o.style !== "slipper") for (const x of [4, W - 16]) upholster(ctx, rect(x, o.style === "club" ? 30 : 34, 12, 32, 6), f, [x, 30, 12, 32], 0.05);
        if (o.style === "slipper") for (let x = 10; x < W - 10; x += 5) line(ctx, curve(x, 62, x + 2, 66, 0), shade(f.col, -0.15), 0.8, 0.6);
      }
    }
    if (o.throw && !side) {
      wash(ctx, poly([[W - 18, 22], [W - 2, 26], [W - 4, 54], [W - 16, 52]]), o.throw, { alpha: 1, edge: 0.4, light: 0.3 });
      for (let i = 0; i < 5; i++) line(ctx, curve(W - 16, 28 + i * 5, W - 6, 30 + i * 5, 0), shade(o.throw, -0.2), 0.8, 0.6);
    }
    ctx.restore();
  }, { kind: "seat", dx: o.facing === "right" ? 2 : o.facing === "left" ? -2 : 0, dy: -4, facing: facingOf(o.facing), noun: o.style === "cane" ? "cane chair" : o.style === "windsor-arm" ? "chair" : "armchair", inside: true, edge: 12, ...(o.facing === "left" || o.facing === "right" ? { side: 32 } : {}) });
}

export type SeatStyle = "ladder" | "windsor" | "spindle" | "painted" | "stool" | "bistro";

/** A dining or kitchen chair (or a stool), facing out, to one side, or with its back to her. */
export function chair(key: string, o: { style: SeatStyle; col: string; facing?: Facing | "back"; cushion?: string }): SpriteDef {
  const W = 40;
  const H = 70;
  return s(`chair-${key}-${o.facing ?? "front"}`, W, H, W / 2, H - 6, (ctx) => {
    shadow(ctx, W / 2, H - 6, 15, 4, 0.26);
    ctx.save();
    if (o.facing === "left") {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    const c = o.col;
    const side = o.facing === "left" || o.facing === "right";
    if (o.style === "stool") {
      for (const x of [10, 30]) woodish(ctx, rect(x - 2, 34, 4, 30, 1.5), c, [x - 2, 34, 4, 30]);
      woodish(ctx, rect(8, 46, 24, 3, 1), shade(c, -0.1), [8, 46, 24, 3]);
      wash(ctx, ellipse(W / 2, 34, 15, 6), shade(c, 0.1), { alpha: 1, edge: 0.45, light: 0.4 });
      if (o.cushion) wash(ctx, ellipse(W / 2, 32, 12, 4.5), o.cushion, { alpha: 1, edge: 0.4, light: 0.4 });
      ctx.restore();
      return;
    }
    const back = o.facing === "back";
    // Back legs and the back itself.
    if (side) {
      woodish(ctx, rect(10, 6, 4, 58, 1.5), c, [10, 6, 4, 58]);
      woodish(ctx, rect(28, 38, 4, 26, 1.5), c, [28, 38, 4, 26]);
      for (let i = 0; i < 3; i++) woodish(ctx, rect(10, 12 + i * 8, 5, 3, 1), shade(c, 0.05), [10, 12 + i * 8, 5, 3]);
      woodish(ctx, rect(10, 36, 24, 6, 2), shade(c, 0.1), [10, 36, 24, 6]);
      if (o.cushion) wash(ctx, rect(14, 32, 20, 5, 2), o.cushion, { alpha: 1, edge: 0.4, light: 0.4 });
      ctx.restore();
      return;
    }
    for (const x of [9, 31]) woodish(ctx, rect(x - 2, back ? 8 : 6, 4, back ? 56 : 30, 1.5), c, [x - 2, 6, 4, 56]);
    if (o.style === "ladder") for (let i = 0; i < 4; i++) woodish(ctx, rect(9, 9 + i * 7, 22, 3.4, 1.5), shade(c, 0.06), [9, 9 + i * 7, 22, 3.4]);
    if (o.style === "windsor") {
      line(ctx, curve(8, 34, 32, 34, -30), c, 3.4, 1);
      for (let i = 0; i < 5; i++) line(ctx, curve(12 + i * 4, 34, 12 + i * 4, 14 + Math.abs(i - 2) * 1.5, 0), shade(c, 0.08), 1.6, 1);
    }
    if (o.style === "spindle" || o.style === "bistro") {
      woodish(ctx, rect(8, 8, 24, 5, 2), shade(c, 0.06), [8, 8, 24, 5]);
      for (let i = 0; i < 4; i++) line(ctx, curve(13 + i * 4.6, 13, 13 + i * 4.6, 32, 0), shade(c, 0.08), 1.4, 1);
      if (o.style === "bistro") line(ctx, curve(9, 8, 31, 8, -8), c, 2.4, 1);
    }
    if (o.style === "painted") {
      woodish(ctx, rect(9, 8, 22, 22, 4), c, [9, 8, 22, 22]);
      wash(ctx, ellipse(20, 19, 6, 6), shade(c, 0.35), { alpha: 0.9, edge: 0.2 });
      for (let k = 0; k < 5; k++) wash(ctx, ellipse(20 + Math.cos(k * 1.26) * 3, 19 + Math.sin(k * 1.26) * 3, 1.6, 1.6), "#e8b4b0", { alpha: 0.9, edge: 0.2 });
    }
    // The seat, and the front legs.
    if (!back) {
      woodish(ctx, rect(5, 34, 30, 8, 3), shade(c, 0.12), [5, 34, 30, 8]);
      if (o.cushion) wash(ctx, rect(8, 31, 24, 6, 3), o.cushion, { alpha: 1, edge: 0.4, light: 0.4 });
      for (const x of [8, 32]) woodish(ctx, rect(x - 2, 40, 4, 24, 1.5), c, [x - 2, 40, 4, 24]);
    } else {
      woodish(ctx, rect(5, 36, 30, 5, 2), shade(c, 0.05), [5, 36, 30, 5]);
    }
    ctx.restore();
  }, o.style === "stool" ? { kind: "seat", dx: 0, dy: -4, facing: facingOf(o.facing), noun: "stool", backless: true, edge: 14, side: 30 } : { kind: "seat", dx: 0, dy: -4, facing: facingOf(o.facing), noun: "chair", edge: 14, ...(o.facing === "left" || o.facing === "right" ? { side: 28 } : {}) });
}

// ---------------------------------------------------------------------------
// Beds

export type QuiltKind = "patch" | "stripe" | "plain" | "star" | "rings" | "candlewick";

/** A bed against the wall, its head at the back: brass, iron, wood or painted; a quilt over it; one or two pillows. */
export function bed(key: string, o: { width: 1 | 2; frame: "brass" | "iron" | "wood" | "painted"; frameCol?: string; quilt: { kind: QuiltKind; cols: readonly string[] }; pillow?: string; bolster?: string }): SpriteDef {
  const W = o.width === 2 ? 96 : 58;
  const H = 126;
  return seatedOn(s(`bed-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const r = rng(seedOf(key));
    shadow(ctx, W / 2, H - 8, W / 2 - 2, 8, 0.28);
    const fc = o.frameCol ?? (o.frame === "brass" ? "#c9a24a" : o.frame === "iron" ? "#3e3e40" : o.frame === "painted" ? "#9db5c9" : "#8a6446");
    // The headboard.
    if (o.frame === "brass" || o.frame === "iron") {
      for (const x of [5, W - 5]) {
        line(ctx, curve(x, 64, x, 8, 0), fc, 4, 1);
        wash(ctx, ellipse(x, 7, 4, 4), shade(fc, 0.15), { alpha: 1, edge: 0.4, light: 0.6 });
      }
      line(ctx, curve(5, 12, W - 5, 12, -6), fc, 3, 1);
      for (let i = 1; i < (o.width === 2 ? 8 : 5); i++) {
        const x = 5 + (i * (W - 10)) / (o.width === 2 ? 8 : 5);
        line(ctx, curve(x, 14, x, 40, 0), fc, 1.6, 0.95);
      }
      line(ctx, curve(5, 40, W - 5, 40, 0), fc, 2.4, 1);
    } else {
      const p = o.frame === "painted" ? poly([[4, 40], [4, 18], [W / 2, 6], [W - 4, 18], [W - 4, 40]]) : rect(4, 10, W - 8, 32, 5);
      woodish(ctx, p, fc, [4, 6, W - 8, 36]);
      if (o.frame === "painted") {
        wash(ctx, ellipse(W / 2, 24, 8, 6), "#f4ecdb", { alpha: 0.9, edge: 0.3 });
        for (let k = 0; k < 6; k++) wash(ctx, ellipse(W / 2 + Math.cos(k) * 5, 24 + Math.sin(k) * 4, 1.8, 1.8), pick(r, ["#e8b4b0", "#c8a8ec", "#f3df9a"]), { alpha: 0.95, edge: 0.2 });
      }
    }
    // Pillows, then the quilt over the mattress, turned down at the top.
    const pillow = o.pillow ?? "#f6f1e6";
    if (o.width === 2) for (const x of [10, W / 2 + 2]) wash(ctx, rect(x, 34, W / 2 - 12, 16, 6), pillow, { alpha: 1, edge: 0.4, light: 0.5 });
    else wash(ctx, rect(10, 34, W - 20, 16, 6), pillow, { alpha: 1, edge: 0.4, light: 0.5 });
    if (o.bolster) wash(ctx, rect(8, 46, W - 16, 8, 4), o.bolster, { alpha: 1, edge: 0.4, light: 0.4 });
    const q = rect(3, 52, W - 6, H - 66, 6);
    const cols = o.quilt.cols;
    wash(ctx, q, cols[0]!, { alpha: 1, edge: 0.45, light: 0.35, box: [3, 52, W - 6, H - 66] });
    ctx.save();
    ctx.clip(q);
    if (o.quilt.kind === "patch") {
      const n = o.width === 2 ? 6 : 4;
      const cw = (W - 6) / n;
      for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) {
        ctx.fillStyle = pick(r, cols);
        ctx.fillRect(3 + i * cw + 0.6, 52 + j * cw + 0.6, cw - 1.2, cw - 1.2);
      }
    } else if (o.quilt.kind === "stripe") {
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = cols[i % cols.length]!;
        ctx.fillRect(3, 52 + i * 6, W - 6, 6);
      }
    } else if (o.quilt.kind === "star") {
      const cx = W / 2;
      const cy = 52 + (H - 66) / 2;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        wash(ctx, poly([[cx, cy], [cx + Math.cos(a - 0.2) * 26, cy + Math.sin(a - 0.2) * 20], [cx + Math.cos(a) * 34, cy + Math.sin(a) * 26], [cx + Math.cos(a + 0.2) * 26, cy + Math.sin(a + 0.2) * 20]]), cols[(k % (cols.length - 1)) + 1] ?? cols[0]!, { alpha: 1, edge: 0.3 });
      }
    } else if (o.quilt.kind === "rings") {
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = cols[(k % (cols.length - 1)) + 1] ?? cols[0]!;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(12 + (k % 3) * ((W - 24) / 2), 64 + Math.floor(k / 3) * 26, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (o.quilt.kind === "candlewick") {
      ctx.fillStyle = shade(cols[0]!, -0.12);
      for (let y = 56; y < H - 14; y += 6) for (let x = 8 + ((y / 6) % 2) * 3; x < W - 6; x += 6) ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.restore();
    // The turned-down sheet, and the quilt hanging over the foot.
    wash(ctx, rect(3, 50, W - 6, 6, 3), "#f6f1e6", { alpha: 1, edge: 0.35, light: 0.4 });
    wash(ctx, rect(3, H - 18, W - 6, 8, 3), shade(cols[0]!, -0.12), { alpha: 1, edge: 0.4 });
    if (o.frame === "brass" || o.frame === "iron") for (const x of [5, W - 5]) line(ctx, curve(x, H - 30, x, H - 6, 0), fc, 3, 1);
    else for (const x of [6, W - 6]) woodish(ctx, rect(x - 3, H - 22, 6, 16, 2), fc, [x - 3, H - 22, 6, 16]);
  }, {
    // Her head on the pillow (the left one, in a double bed), and the quilt up to her chin, from the turned-down sheet to the foot.
    kind: "bed",
    head: [o.width === 2 ? -20 : 0, -79],
    top: "up",
    covers: [[3 - W / 2, -69, W - 6, 63]],
    noun: "bed",
  }), 10);
}

// ---------------------------------------------------------------------------
// Tables

export type TableShape = "round" | "long" | "square" | "dropleaf" | "bistro" | "desk";

/** A table: its shape, wood, perhaps a cloth, and whatever's on it (drawn by `top`, with the table top's middle and height). */
export function table(key: string, o: { shape: TableShape; wood: string; w?: number; cloth?: { col: string; kind: "plain" | "check" | "lace" | "runner" }; top?: (ctx: Ctx, cx: number, y: number, w: number) => void }): SpriteDef {
  const W = o.w ?? (o.shape === "long" ? 132 : o.shape === "bistro" ? 56 : o.shape === "desk" ? 96 : 100);
  const H = o.shape === "desk" ? 96 : 92;
  return s(`table-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const wd = o.wood;
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.24);
    const legs = o.shape === "round" || o.shape === "bistro" ? [W / 2] : [10, W - 10];
    if (o.shape === "round" || o.shape === "bistro") {
      woodish(ctx, rect(W / 2 - 4, 50, 8, H - 58, 2), wd, [W / 2 - 4, 50, 8, H - 58]);
      woodish(ctx, ellipse(W / 2, H - 8, W * 0.22, 4), shade(wd, -0.1), [0, H - 14, W, 10]);
    } else for (const x of legs) woodish(ctx, rect(x - 3, 50, 6, H - 56, 2), wd, [x - 3, 50, 6, H - 56]);
    if (o.shape === "desk") {
      woodish(ctx, rect(W - 40, 50, 32, H - 58, 3), shade(wd, 0.05), [W - 40, 50, 32, H - 58]);
      for (let i = 0; i < 3; i++) {
        line(ctx, curve(W - 38, 60 + i * 9, W - 10, 60 + i * 9, 0), shade(wd, -0.25), 1, 0.8);
        wash(ctx, ellipse(W - 24, 56 + i * 9, 2, 1.5), "#c9a24a", { alpha: 1, edge: 0.3 });
      }
    }
    const top = o.shape === "round" || o.shape === "bistro" ? ellipse(W / 2, 46, W / 2 - 3, 13) : rect(2, 38, W - 4, 16, 4);
    woodish(ctx, top, wd, [0, 32, W, 22]);
    if (o.shape === "dropleaf") for (const x of [4, W - 22]) woodish(ctx, rect(x, 52, 18, 8, 2), shade(wd, -0.1), [x, 52, 18, 8]);
    if (o.cloth) {
      const c = o.cloth;
      const cp = o.shape === "round" || o.shape === "bistro" ? ellipse(W / 2, 46, W / 2 - 2, 13) : c.kind === "runner" ? rect(W / 2 - 14, 37, 28, 22, 2) : rect(1, 37, W - 2, 18, 4);
      wash(ctx, cp, c.col, { alpha: 1, edge: 0.4, light: 0.4, box: [0, 30, W, 30] });
      ctx.save();
      ctx.clip(cp);
      if (c.kind === "check") {
        ctx.fillStyle = shade(c.col, -0.3);
        ctx.globalAlpha = 0.35;
        for (let x = 0; x < W; x += 8) ctx.fillRect(x, 30, 4, 40);
        for (let y = 32; y < 62; y += 8) ctx.fillRect(0, y, W, 4);
      }
      ctx.restore();
      if (c.kind !== "runner") {
        // The cloth's edge hanging down, scalloped for lace.
        const y0 = o.shape === "round" || o.shape === "bistro" ? 54 : 53;
        if (c.kind === "lace") for (let x = 6; x < W - 4; x += 6) wash(ctx, ellipse(x, y0 + 2, 3, 2.2), c.col, { alpha: 1, edge: 0.3 });
        else wash(ctx, rect(o.shape === "round" ? 8 : 1, y0 - 2, o.shape === "round" ? W - 16 : W - 2, 6, 2), shade(c.col, -0.08), { alpha: 1, edge: 0.3 });
      }
    }
    o.top?.(ctx, W / 2, 42, W);
  });
}

// ---------------------------------------------------------------------------
// Against the walls

/** A dresser: plates, jugs, jars or books on its rack, cupboards below; painted or plain wood. */
export function dresser(key: string, o: { col: string; rack: "plates" | "jugs" | "jars" | "books" | "tins"; ink?: string; w?: number }): SpriteDef {
  const W = o.w ?? 100;
  const H = 172;
  return s(`dresser-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const r = rng(seedOf(key));
    const c = o.col;
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.26);
    woodish(ctx, rect(6, 8, W - 12, 92, 3), shade(c, -0.08), [6, 8, W - 12, 92]);
    woodish(ctx, rect(2, 4, W - 4, 8, 2), c, [2, 4, W - 4, 8]);
    for (const y of [40, 72]) woodish(ctx, rect(8, y, W - 16, 5, 1), shade(c, 0.05), [8, y, W - 16, 5]);
    const ink = o.ink ?? "#5f7fa6";
    for (const [y0, y1] of [[14, 40], [46, 72], [78, 98]] as const) {
      const h = y1 - y0;
      if (o.rack === "plates") {
        for (let x = 18; x < W - 14; x += 16) {
          wash(ctx, ellipse(x, y0 + h / 2 + 1, 7, h / 2 - 2), "#f6f1e6", { alpha: 1, edge: 0.4, light: 0.4 });
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(x, y0 + h / 2 + 1, 5, h / 2 - 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (o.rack === "jugs") {
        for (let x = 16; x < W - 14; x += 15) {
          const col = pick(r, [ink, "#f4ecdb", "#e3c98a", "#c97f86", "#9db592"]);
          const jh = between(r, h * 0.55, h * 0.85);
          wash(ctx, poly([[x - 5, y1], [x + 5, y1], [x + 6, y1 - jh * 0.6], [x + 3, y1 - jh], [x - 4, y1 - jh], [x - 6, y1 - jh * 0.6]]), col, { alpha: 1, edge: 0.4, light: 0.5 });
          line(ctx, curve(x + 5, y1 - jh * 0.8, x + 9, y1 - jh * 0.4, -3), shade(col, -0.2), 1.6, 1);
        }
      } else if (o.rack === "jars") {
        for (let x = 14; x < W - 12; x += 12) {
          const col = pick(r, ["#c94a4a", "#e8a33a", "#7a3f5a", "#6f9a54", "#d9733a"]);
          wash(ctx, rect(x - 4, y1 - h * 0.7, 9, h * 0.7, 2), col, { alpha: 0.95, edge: 0.4, light: 0.5 });
          wash(ctx, rect(x - 5, y1 - h * 0.78, 11, 4, 1), "#f4ecdb", { alpha: 1, edge: 0.3 });
        }
      } else if (o.rack === "tins") {
        for (let x = 16; x < W - 14; x += 16) {
          const col = pick(r, ["#b5302f", "#2f6b45", "#c9a24a", "#3f5a8a", "#f4ecdb"]);
          wash(ctx, rect(x - 6, y1 - h * 0.75, 13, h * 0.75, 2), col, { alpha: 1, edge: 0.4, light: 0.5 });
          wash(ctx, rect(x - 4, y1 - h * 0.5, 9, 5, 1), "#f4ecdb", { alpha: 0.85, edge: 0.2 });
        }
      } else {
        let x = 10;
        while (x < W - 14) {
          const bw = between(r, 5, 8);
          const bh = between(r, h * 0.6, h * 0.95);
          wash(ctx, rect(x, y1 - bh, bw, bh, 1), pick(r, ["#5f7f5a", "#8a6a4a", "#a8655a", "#3f5a6a", "#c9a46a", "#6a5a8a"]), { alpha: 1, edge: 0.4, light: 0.4 });
          x += bw + 0.6;
        }
      }
    }
    // The cupboard below, two doors and two drawers.
    woodish(ctx, rect(2, 98, W - 4, 10, 2), shade(c, 0.1), [2, 98, W - 4, 10]);
    woodish(ctx, rect(6, 108, W - 12, H - 116, 3), c, [6, 108, W - 12, H - 116]);
    for (const x of [8, W / 2 + 1]) {
      wash(ctx, rect(x + 2, 112, W / 2 - 13, 12, 2), shade(c, 0.06), { alpha: 1, edge: 0.4 });
      wash(ctx, rect(x + 2, 128, W / 2 - 13, H - 140, 2), shade(c, 0.04), { alpha: 1, edge: 0.4 });
      wash(ctx, ellipse(x + W / 4 - 4, 118, 2.2, 1.8), "#c9a24a", { alpha: 1, edge: 0.3 });
    }
  });
}

/** A wardrobe: oak with a carved top, painted with a posy, or with a long mirror. */
export function wardrobe(key: string, o: { col: string; kind: "oak" | "painted" | "mirror" }): SpriteDef {
  const W = 88;
  const H = 176;
  return s(`wardrobe-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const c = o.col;
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.28);
    woodish(ctx, rect(6, 14, W - 12, H - 24, 3), c, [6, 14, W - 12, H - 24]);
    woodish(ctx, o.kind === "oak" ? poly([[2, 16], [2, 8], [W / 2, 0], [W - 2, 8], [W - 2, 16]]) : rect(2, 8, W - 4, 10, 2), shade(c, 0.08), [2, 0, W - 4, 18]);
    for (const x of [10, W / 2 + 2]) wash(ctx, rect(x, 22, W / 2 - 12, H - 52, 3), shade(c, 0.05), { alpha: 1, edge: 0.45, light: 0.3 });
    if (o.kind === "mirror") {
      const g = ctx.createLinearGradient(W / 2 + 6, 28, W - 10, H - 40);
      g.addColorStop(0, "#e6eef0");
      g.addColorStop(0.5, "#b9c9cf");
      g.addColorStop(1, "#d6e2e4");
      ctx.fillStyle = g;
      ctx.fillRect(W / 2 + 6, 28, W / 2 - 20, H - 68);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(W / 2 + 10, 32, 4, H - 76);
    }
    if (o.kind === "painted") {
      for (const x of [W / 4 + 2, (3 * W) / 4 - 2]) {
        wash(ctx, ellipse(x, 60, 9, 9), shade(c, 0.3), { alpha: 0.9, edge: 0.2 });
        for (let k = 0; k < 5; k++) wash(ctx, ellipse(x + Math.cos(k * 1.26) * 5, 60 + Math.sin(k * 1.26) * 5, 2.6, 2.6), k % 2 ? "#e8b4b0" : "#f3df9a", { alpha: 0.95, edge: 0.2 });
        for (const a of [-2.4, -0.7]) wash(ctx, leaf(x, 70, 8, 2.6, a), "#6f9a54", { alpha: 0.9, edge: 0.2 });
      }
    }
    for (const x of [W / 2 - 5, W / 2 + 5]) wash(ctx, ellipse(x, H / 2, 1.8, 3), "#c9a24a", { alpha: 1, edge: 0.3 });
    woodish(ctx, rect(8, H - 28, W - 16, 14, 2), shade(c, -0.05), [8, H - 28, W - 16, 14]);
    wash(ctx, ellipse(W / 2, H - 21, 2.2, 1.8), "#c9a24a", { alpha: 1, edge: 0.3 });
  });
}

/** A chest of drawers (or a washstand with its jug and bowl, or a bedside table with a lamp and a book). */
export function chest(key: string, o: { col: string; kind: "drawers" | "washstand" | "bedside"; w?: number; top?: (ctx: Ctx, cx: number, y: number) => void }): SpriteDef {
  const W = o.w ?? (o.kind === "bedside" ? 40 : 76);
  const H = o.kind === "bedside" ? 84 : 100;
  return s(`chest-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const c = o.col;
    shadow(ctx, W / 2, H - 6, W / 2 - 2, 5, 0.25);
    const y0 = H - (o.kind === "bedside" ? 46 : 58);
    woodish(ctx, rect(3, y0, W - 6, H - 8 - y0, 3), c, [3, y0, W - 6, H - 8 - y0]);
    woodish(ctx, rect(1, y0 - 4, W - 2, 6, 2), shade(c, 0.1), [1, y0 - 4, W - 2, 6]);
    const n = o.kind === "washstand" ? 1 : o.kind === "bedside" ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const dy = y0 + 4 + (i * (H - 16 - y0)) / n;
      wash(ctx, rect(6, dy, W - 12, (H - 18 - y0) / n - 2, 2), shade(c, 0.05), { alpha: 1, edge: 0.4 });
      for (const x of n === 1 || W < 50 ? [W / 2] : [W / 3, (2 * W) / 3]) wash(ctx, ellipse(x, dy + (H - 18 - y0) / n / 2, 2, 1.6), "#c9a24a", { alpha: 1, edge: 0.3 });
    }
    if (o.kind === "washstand") {
      // A marble top, the bowl and the jug.
      wash(ctx, rect(0, y0 - 6, W, 6, 2), "#ece8e0", { alpha: 1, edge: 0.4, light: 0.5 });
      wash(ctx, ellipse(W / 2, y0 - 8, 20, 6), "#f6f1e6", { alpha: 1, edge: 0.4, light: 0.5 });
      ctx.strokeStyle = "#5f7fa6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(W / 2, y0 - 8, 16, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      wash(ctx, poly([[W / 2 - 7, y0 - 8], [W / 2 + 7, y0 - 8], [W / 2 + 8, y0 - 22], [W / 2 + 4, y0 - 32], [W / 2 - 5, y0 - 32], [W / 2 - 8, y0 - 22]]), "#f6f1e6", { alpha: 1, edge: 0.4, light: 0.5 });
      line(ctx, curve(W / 2 + 7, y0 - 28, W / 2 + 12, y0 - 18, -3), "#d8d0c0", 2, 1);
    }
    o.top?.(ctx, W / 2, y0 - 4);
  });
}

// ---------------------------------------------------------------------------
// The kitchen

/** A kitchen range against the wall: a cream range, a black-leaded one, or a stove set in tiles. Its hob, a kettle or a pan, and a rail of tea towels. */
export function range(key: string, o: { style: "cream" | "black" | "tiled"; col?: string; towel?: string; pan?: "kettle" | "pan" | "both" }): SpriteDef {
  const W = 100;
  const H = 150;
  return s(`range-${key}`, W, H, W / 2, H - 6, (ctx) => {
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.3);
    const body = o.style === "cream" ? (o.col ?? "#efe4c8") : o.style === "black" ? "#2e2d2f" : (o.col ?? "#e7ece6");
    if (o.style === "tiled") {
      // An alcove of tiles with the stove in it, and a mantel shelf over.
      wash(ctx, rect(4, 8, W - 8, H - 16, 3), shade(body, -0.05), { alpha: 1, edge: 0.4 });
      ctx.fillStyle = "rgba(90,90,90,0.25)";
      for (let y = 10; y < H - 10; y += 10) ctx.fillRect(6, y, W - 12, 0.8);
      for (let x = 10; x < W - 6; x += 10) ctx.fillRect(x, 10, 0.8, H - 20);
      woodish(ctx, rect(0, 4, W, 8, 2), "#8a6446", [0, 4, W, 8]);
      wash(ctx, rect(18, 62, W - 36, H - 72, 4), "#2e2d2f", { alpha: 1, edge: 0.4, light: 0.3 });
      glow(ctx, W / 2, 100, 26, "#ffb35a", 0.5);
      wash(ctx, rect(30, 86, W - 60, 26, 3), "#1e1b1b", { alpha: 1, edge: 0.3 });
      wash(ctx, ellipse(W / 2, 104, 12, 5), "#f08a3a", { alpha: 0.95, edge: 0.3, light: 0.6 });
    } else {
      wash(ctx, rect(4, 56, W - 8, H - 64, 5), body, { alpha: 1, edge: 0.45, light: 0.4 });
      wash(ctx, rect(2, 50, W - 4, 10, 3), o.style === "cream" ? "#cfcac0" : "#454446", { alpha: 1, edge: 0.4, light: 0.5 });
      // Hotplate lids, two ovens and a rail.
      for (const x of [26, 74]) wash(ctx, ellipse(x, 52, 14, 4), o.style === "cream" ? "#d8d4cc" : "#5a5a5c", { alpha: 1, edge: 0.4, light: 0.6 });
      for (const [x, y, w, h] of [[10, 70, 38, 30], [52, 70, 38, 30], [10, 104, 38, 30], [52, 104, 38, 30]] as const) {
        wash(ctx, rect(x, y, w, h, 3), shade(body, -0.06), { alpha: 1, edge: 0.45, light: 0.3 });
        line(ctx, curve(x + 6, y + 6, x + w - 6, y + 6, 0), o.style === "cream" ? "#b9b4aa" : "#6a6a6c", 2, 1);
      }
      line(ctx, curve(6, 64, W - 6, 64, 0), "#c9c4ba", 2.4, 1);
      if (o.towel) for (const x of [24, 62]) {
        wash(ctx, rect(x, 62, 16, 22, 2), o.towel, { alpha: 1, edge: 0.4, light: 0.3 });
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(x, 68, 16, 2);
        ctx.fillRect(x, 74, 16, 2);
      }
      if (o.style === "black") glow(ctx, W / 2, 88, 22, "#ffb35a", 0.25);
    }
    // On top: a kettle, a pan.
    const pan = o.pan ?? "kettle";
    if (pan === "kettle" || pan === "both") {
      const kx = pan === "both" ? 28 : W / 2;
      wash(ctx, ellipse(kx, 40, 14, 10), o.style === "black" ? "#b07a4a" : "#c94a4a", { alpha: 1, edge: 0.45, light: 0.6 });
      line(ctx, curve(kx + 12, 38, kx + 22, 30, -2), shade(o.style === "black" ? "#b07a4a" : "#c94a4a", -0.15), 3, 1);
      line(ctx, curve(kx - 8, 32, kx + 8, 32, -10), "#5a4a3a", 2, 1);
    }
    if (pan === "pan" || pan === "both") {
      const px = pan === "both" ? 72 : W / 2;
      wash(ctx, rect(px - 14, 34, 28, 14, 3), "#9aa0a6", { alpha: 1, edge: 0.45, light: 0.5 });
      line(ctx, curve(px + 14, 38, px + 30, 36, 0), "#5a5a5c", 3, 1);
    }
  });
}

/** A sink: a deep white one on brick piers with a curtain under it, or a shallow stone one; a window's worth of sill things above isn't part of it. */
export function sink(key: string, o: { style: "belfast" | "stone"; curtain?: string; things?: boolean }): SpriteDef {
  const W = 96;
  const H = 96;
  return s(`sink-${key}`, W, H, W / 2, H - 6, (ctx) => {
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 5, 0.25);
    if (o.curtain) {
      wash(ctx, rect(6, 46, W - 12, H - 54, 2), o.curtain, { alpha: 1, edge: 0.4, light: 0.3 });
      for (let x = 10; x < W - 8; x += 7) line(ctx, curve(x, 48, x + 1, H - 10, 0), shade(o.curtain, -0.15), 0.8, 0.7);
    } else for (const x of [10, W - 22]) wash(ctx, rect(x, 46, 12, H - 54, 2), "#b5654a", { alpha: 1, edge: 0.4, light: 0.3, grainAmt: 0.3 });
    woodish(ctx, rect(0, 34, W, 10, 2), "#b5916b", [0, 34, W, 10]);
    if (o.style === "belfast") {
      wash(ctx, rect(18, 28, 60, 22, 3), "#f6f4ee", { alpha: 1, edge: 0.45, light: 0.5 });
      wash(ctx, rect(22, 30, 52, 8, 2), "#d8dcda", { alpha: 1, edge: 0.3 });
    } else wash(ctx, rect(14, 30, 68, 14, 3), "#a8a49a", { alpha: 1, edge: 0.45, light: 0.4, grainAmt: 0.3 });
    // Brass taps.
    for (const x of [40, 56]) {
      line(ctx, curve(x, 28, x, 14, 0), "#c9a24a", 2.4, 1);
      line(ctx, curve(x, 14, x + 6, 16, -2), "#c9a24a", 2.4, 1);
      wash(ctx, ellipse(x, 12, 3, 2), "#d8b45a", { alpha: 1, edge: 0.3 });
    }
    if (o.things !== false) {
      // A scrubbing brush, a jar of wooden spoons, a cake of soap.
      wash(ctx, rect(4, 18, 12, 16, 2), "#e8e0cf", { alpha: 0.95, edge: 0.4, light: 0.5 });
      for (const dx of [-3, 0, 3]) line(ctx, curve(10 + dx, 18, 10 + dx * 1.6, 4, 0), "#b5916b", 1.6, 1);
      wash(ctx, rect(W - 20, 26, 14, 7, 2), "#f2e8b4", { alpha: 1, edge: 0.4 });
    }
  });
}

// ---------------------------------------------------------------------------
// Fireplaces

/**
 * A fireplace against the wall: a stone inglenook, brick, Victorian tiles, or a painted mantel, with
 * what's on the mantelpiece. It's lit, unless `grate` draws what stands in the empty grate instead
 * (flowers, in summer).
 */
export function hearth(key: string, o: { style: "inglenook" | "brick" | "tiled" | "painted"; col?: string; ink?: string; mantel?: (ctx: Ctx, w: number, y: number) => void; w?: number; grate?: (ctx: Ctx, cx: number, y: number) => void }): SpriteDef {
  const W = o.w ?? (o.style === "inglenook" ? 150 : 124);
  const H = 176;
  return s(`hearth-${key}`, W, H, W / 2, H - 6, (ctx) => {
    const r = rng(seedOf(key));
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.3);
    const c = o.col ?? (o.style === "brick" ? "#b5654a" : o.style === "tiled" ? "#3e3a36" : o.style === "painted" ? "#f2efe6" : "#b8ac98");
    if (o.style === "inglenook") {
      // A wide stone hearth under a great oak beam.
      wash(ctx, rect(4, 30, W - 8, H - 38, 4), "#8a8070", { alpha: 1, edge: 0.4 });
      for (let i = 0; i < 26; i++) {
        const x = 6 + r() * (W - 22);
        const y = 34 + r() * (H - 60);
        if (x > 30 && x < W - 40 && y > 80) continue;
        wash(ctx, rect(x, y, between(r, 12, 20), between(r, 9, 13), 4), pick(r, [c, shade(c, 0.08), shade(c, -0.08), "#c9bfa9"]), { alpha: 1, edge: 0.45, light: 0.3, grainAmt: 0.3 });
      }
      woodish(ctx, rect(0, 62, W, 16, 3), "#5e4330", [0, 62, W, 16]);
      wash(ctx, rect(28, 78, W - 56, H - 86, 6), "#2a2423", { alpha: 1, edge: 0.3 });
    } else if (o.style === "brick") {
      wash(ctx, rect(10, 40, W - 20, H - 48, 3), "#d9c3a8", { alpha: 1, edge: 0.3 });
      for (let y = 42; y < H - 10; y += 8) for (let x = 12 + ((y / 8) % 2) * 8; x < W - 14; x += 16) wash(ctx, rect(x, y, 14.5, 6.5, 1), pick(r, [c, shade(c, 0.06), shade(c, -0.08)]), { alpha: 1, edge: 0.3, soft: 0, grainAmt: 0.3 });
      wash(ctx, poly([[34, H - 8], [34, 92], [W / 2, 80], [W - 34, 92], [W - 34, H - 8]]), "#2a2423", { alpha: 1, edge: 0.3 });
    } else {
      // A painted or tiled surround, the grate in the middle.
      wash(ctx, rect(10, 44, W - 20, H - 52, 3), c, { alpha: 1, edge: 0.45, light: 0.35 });
      if (o.style === "tiled") {
        for (let y = 56; y < H - 12; y += 11) for (const x of [18, W - 30]) {
          wash(ctx, rect(x, y, 12, 10, 1), o.ink ?? "#2f6b5a", { alpha: 1, edge: 0.3, light: 0.4 });
          wash(ctx, ellipse(x + 6, y + 5, 2.4, 2.4), "#e8c86a", { alpha: 0.8, edge: 0.2 });
        }
      }
      wash(ctx, rect(36, 74, W - 72, H - 82, 4), "#2a2423", { alpha: 1, edge: 0.3 });
      wash(ctx, rect(40, 116, W - 80, 10, 2), "#3e3a36", { alpha: 1, edge: 0.3 });
    }
    if (o.grate) o.grate(ctx, W / 2, H - 12);
    else {
      // The fire.
      glow(ctx, W / 2, H - 34, 40, "#ffb35a", 0.55);
      wash(ctx, poly([[W / 2 - 16, H - 18], [W / 2 - 8, H - 40], [W / 2 - 2, H - 30], [W / 2 + 4, H - 48], [W / 2 + 10, H - 30], [W / 2 + 16, H - 18]]), "#f08a3a", { alpha: 0.95, edge: 0.3, light: 0.6 });
      wash(ctx, poly([[W / 2 - 8, H - 18], [W / 2 - 2, H - 32], [W / 2 + 4, H - 24], [W / 2 + 9, H - 18]]), "#ffd27a", { alpha: 0.95, edge: 0.2 });
      for (const dx of [-14, 0, 12]) wash(ctx, rect(W / 2 + dx - 8, H - 18, 18, 6, 3), "#5e4330", { alpha: 1, edge: 0.4 });
    }
    // The mantelpiece, and whatever's on it.
    const my = o.style === "inglenook" ? 62 : 40;
    if (o.style !== "inglenook") woodish(ctx, rect(0, my - 6, W, 10, 2), o.style === "painted" ? shade(c, -0.05) : "#7a5a40", [0, my - 6, W, 10]);
    o.mantel?.(ctx, W, my - 6);
  });
}

// ---------------------------------------------------------------------------
// The bathroom

/** A bath on claw feet, with a brass tap, a towel over its side and a duck. */
export function bath(key: string, o: { col: string; towel?: string }): SpriteDef {
  const W = 110;
  const H = 76;
  return s(`bath-${key}`, W, H, W / 2, H - 6, (ctx) => {
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.26);
    for (const x of [16, W - 16]) wash(ctx, ellipse(x, H - 12, 5, 5), "#c9a24a", { alpha: 1, edge: 0.4, light: 0.6 });
    wash(ctx, poly([[4, 22], [W - 4, 22], [W - 10, H - 14], [10, H - 14]]), o.col, { alpha: 1, edge: 0.45, light: 0.45 });
    wash(ctx, ellipse(W / 2, 22, W / 2 - 4, 10), "#f6f4ee", { alpha: 1, edge: 0.45, light: 0.5 });
    wash(ctx, ellipse(W / 2, 23, W / 2 - 10, 7), "#cfe3e6", { alpha: 0.9, edge: 0.3, light: 0.4 });
    line(ctx, curve(W - 16, 20, W - 16, 6, 0), "#c9a24a", 3, 1);
    line(ctx, curve(W - 16, 6, W - 24, 10, -2), "#c9a24a", 3, 1);
    if (o.towel) wash(ctx, poly([[20, 16], [40, 16], [42, 44], [18, 42]]), o.towel, { alpha: 1, edge: 0.4, light: 0.3 });
    // The duck.
    wash(ctx, ellipse(W / 2 + 8, 22, 6, 4), "#f3d33a", { alpha: 1, edge: 0.4, light: 0.6 });
    wash(ctx, ellipse(W / 2 + 12, 17, 3.4, 3.2), "#f3d33a", { alpha: 1, edge: 0.4, light: 0.6 });
    wash(ctx, poly([[W / 2 + 15, 17], [W / 2 + 19, 18], [W / 2 + 15, 19]]), "#e89a3a", { alpha: 1, edge: 0.3 });
  });
}

/** A folding screen (for the corner with the bath, or the washstand). */
export function screen(key: string, o: { col: string; ink?: string; panels?: number }): SpriteDef {
  const n = o.panels ?? 3;
  const W = n * 26 + 8;
  const H = 120;
  return s(`screen-${key}`, W, H, W / 2, H - 6, (ctx) => {
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 5, 0.22);
    for (let i = 0; i < n; i++) {
      const x = 4 + i * 26;
      const p = poly([[x, i % 2 ? 12 : 8], [x + 26, i % 2 ? 8 : 12], [x + 26, H - 10], [x, H - 10]]);
      wash(ctx, p, i % 2 ? shade(o.col, -0.06) : o.col, { alpha: 1, edge: 0.45, light: 0.35 });
      if (o.ink) for (let k = 0; k < 3; k++) wash(ctx, leaf(x + 13, 40 + k * 22, 9, 3, -1.2 - k * 0.3), o.ink, { alpha: 0.7, edge: 0.2 });
    }
    for (let i = 0; i <= n; i++) line(ctx, curve(4 + i * 26, 8, 4 + i * 26, H - 8, 0), "#6a4c36", 2.4, 1);
  });
}

// ---------------------------------------------------------------------------
// Light

/** A lamp: a standard lamp with a fringed shade, a little table lamp, an oil lamp or a candlestick; lit (for a toggle) or not. */
export function lamp(key: string, o: { style: "standard" | "table" | "oil" | "candle"; shade?: string; lit: boolean }): SpriteDef {
  const tall = o.style === "standard";
  const W = tall ? 44 : 36;
  const H = tall ? 132 : 60;
  return s(`lamp-${key}-${o.lit ? "on" : "off"}`, W, H, W / 2, H - 4, (ctx) => {
    const sh = o.shade ?? "#f3dfa8";
    shadow(ctx, W / 2, H - 4, tall ? 14 : 10, 4, 0.24);
    if (tall) {
      line(ctx, curve(W / 2, H - 6, W / 2, 36, 0), "#6a4c36", 3, 1);
      wash(ctx, ellipse(W / 2, H - 6, 12, 3.4), "#6a4c36", { alpha: 1, edge: 0.4 });
      if (o.lit) glow(ctx, W / 2, 26, 34, "#ffe2a0", 0.55);
      wash(ctx, poly([[W / 2 - 10, 10], [W / 2 + 10, 10], [W / 2 + 19, 38], [W / 2 - 19, 38]]), o.lit ? shade(sh, 0.12) : sh, { alpha: 1, edge: 0.4, light: 0.5 });
      // Lit, the bulb shows as a warm rim under the shade.
      if (o.lit) wash(ctx, ellipse(W / 2, 38, 17, 2.6), "#fff0c0", { alpha: 0.9, edge: 0.3 });
      for (let x = W / 2 - 18; x <= W / 2 + 18; x += 3) line(ctx, curve(x, 38, x, 43, 0), shade(sh, -0.2), 0.9, 0.9);
      return;
    }
    if (o.style === "table") {
      wash(ctx, ellipse(W / 2, H - 14, 9, 10), "#9db5c9", { alpha: 1, edge: 0.4, light: 0.6 });
      wash(ctx, rect(W / 2 - 9, H - 8, 18, 4, 1), "#6a4c36", { alpha: 1, edge: 0.4 });
      if (o.lit) glow(ctx, W / 2, 18, 26, "#ffe2a0", 0.55);
      wash(ctx, poly([[W / 2 - 8, 6], [W / 2 + 8, 6], [W / 2 + 14, 28], [W / 2 - 14, 28]]), o.lit ? shade(sh, 0.12) : sh, { alpha: 1, edge: 0.4, light: 0.5 });
      if (o.lit) wash(ctx, ellipse(W / 2, 28, 12, 2.2), "#fff0c0", { alpha: 0.9, edge: 0.3 });
      return;
    }
    if (o.style === "oil") {
      wash(ctx, ellipse(W / 2, H - 14, 10, 9), "#c9a24a", { alpha: 1, edge: 0.4, light: 0.6 });
      wash(ctx, rect(W / 2 - 6, H - 8, 12, 4, 1), "#a8823a", { alpha: 1, edge: 0.4 });
      if (o.lit) {
        glow(ctx, W / 2, 26, 26, "#ffd88a", 0.6);
        wash(ctx, ellipse(W / 2, 28, 2.4, 6), "#ffb84a", { alpha: 1, edge: 0.2 });
      }
      wash(ctx, poly([[W / 2 - 6, 40], [W / 2 + 6, 40], [W / 2 + 4, 12], [W / 2 - 4, 12]]), o.lit ? "rgba(255,222,150,0.78)" : "rgba(235,245,245,0.6)", { alpha: 1, edge: 0.4, light: 0.6 });
      if (o.lit) {
        // The flame through the glass, bright at its heart, so a lit lamp reads at a glance.
        wash(ctx, ellipse(W / 2, 27, 3.4, 8), "#ffa83a", { alpha: 0.95, edge: 0.2 });
        wash(ctx, ellipse(W / 2, 29, 1.8, 4.2), "#fff4d0", { alpha: 1, edge: 0.1 });
        glow(ctx, W / 2, 27, 22, "#ffe2a0", 0.45);
      }
      return;
    }
    wash(ctx, ellipse(W / 2, H - 6, 10, 3), "#c9a24a", { alpha: 1, edge: 0.4, light: 0.5 });
    line(ctx, curve(W / 2, H - 6, W / 2, H - 20, 0), "#c9a24a", 3, 1);
    wash(ctx, rect(W / 2 - 3, 20, 6, H - 40, 1), "#f4efe2", { alpha: 1, edge: 0.3, light: 0.5 });
    if (o.lit) {
      glow(ctx, W / 2, 14, 20, "#ffd88a", 0.6);
      wash(ctx, ellipse(W / 2, 15, 1.8, 4), "#ffb84a", { alpha: 1, edge: 0.2 });
    }
  });
}

/** Sunlight falling in through a window onto the floor: a soft slanting patch, lying flat. */
export function sunbeam(key: string, w: number, len: number): SpriteDef {
  const W = w + len * 0.6 + 8;
  const H = len;
  return s(`sunbeam-${key}`, W, H, 4, 0, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(255,240,196,0.32)");
    g.addColorStop(1, "rgba(255,240,196,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(4 + w, 0);
    ctx.lineTo(4 + w + len * 0.6, H);
    ctx.lineTo(4 + len * 0.6, H);
    ctx.closePath();
    ctx.fill();
    // The glazing bars' shadows across it.
    ctx.strokeStyle = "rgba(160,120,70,0.07)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4 + w / 2, 0);
    ctx.lineTo(4 + w / 2 + len * 0.6, H);
    ctx.stroke();
  });
}

// ---------------------------------------------------------------------------
// Windows and doors

export type View = "garden" | "sea" | "snow" | "lake" | "woods" | "dunes" | "fields" | "pond" | "hills";
export type WindowStyle = "casement" | "sash" | "arched" | "porthole" | "leaded" | "round";

/** What's out of a window: each house's own view. */
function paintView(ctx: Ctx, x: number, y: number, w: number, h: number, view: View, seed: number) {
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  const sky = view === "snow" || view === "pond" ? ["#dfe8f0", "#eef2f5"] : view === "sea" || view === "dunes" ? ["#bcd9ea", "#e4f0f4"] : view === "hills" ? ["#bcd8ea", "#f3e4bc"] : ["#cfe3e6", "#e8f0e6"];
  g.addColorStop(0, sky[0]!);
  g.addColorStop(1, sky[1]!);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const ground = y + h * 0.62;
  if (view === "sea") {
    ctx.fillStyle = "#6f9fc0";
    ctx.fillRect(x, y + h * 0.5, w, h * 0.5);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + r() * w, y + h * (0.56 + r() * 0.35), between(r, 4, 9), 1);
    if (r() < 0.7) wash(ctx, poly([[x + w * 0.62, y + h * 0.48], [x + w * 0.7, y + h * 0.2], [x + w * 0.7, y + h * 0.48]]), "#f6f1e6", { alpha: 1, edge: 0.3 });
    return;
  }
  if (view === "lake") {
    for (let i = 0; i < 3; i++) wash(ctx, ellipse(x + r() * w, y + h * 0.42, between(r, 10, 18), 7), pick(r, ["#7fa36a", "#6f9a5e"]), { alpha: 0.9, edge: 0, soft: 2 });
    ctx.fillStyle = "#8fb6cf";
    ctx.fillRect(x, y + h * 0.5, w, h * 0.5);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let i = 0; i < 3; i++) ctx.fillRect(x + r() * w, y + h * (0.6 + r() * 0.3), between(r, 5, 10), 1);
    return;
  }
  if (view === "snow") {
    ctx.fillStyle = "#f6f8fa";
    ctx.fillRect(x, ground, w, y + h - ground);
    for (let i = 0; i < 3; i++) {
      const tx = x + r() * w;
      wash(ctx, poly([[tx - 7, ground + 2], [tx, ground - 18], [tx + 7, ground + 2]]), "#5f7f6a", { alpha: 0.9, edge: 0.2 });
      wash(ctx, poly([[tx - 5, ground - 6], [tx, ground - 18], [tx + 5, ground - 6]]), "#f6f8fa", { alpha: 0.85, edge: 0 });
    }
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 10; i++) ctx.fillRect(x + r() * w, y + r() * h * 0.6, 1.4, 1.4);
    return;
  }
  if (view === "pond") {
    // A pond frozen over: the far bank under snow, the ice with two skaters going round, and a
    // willow, bare, leaning out over it from this side.
    const bank = y + h * 0.46;
    ctx.fillStyle = "#f6f8fa";
    ctx.fillRect(x, bank, w, y + h - bank);
    for (let i = 0; i < 3; i++) {
      const tx = x + w * (0.48 + i * 0.19) + between(r, -3, 3);
      wash(ctx, poly([[tx - 5, bank + 2], [tx, bank - 13], [tx + 5, bank + 2]]), "#5f7f6a", { alpha: 0.9, edge: 0.2 });
    }
    wash(ctx, ellipse(x + w * 0.58, y + h * 0.72, w * 0.5, h * 0.16), "#c4d6e2", { alpha: 1, edge: 0.25, soft: 1 });
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(x + w * between(r, 0.38, 0.8), y + h * between(r, 0.67, 0.79), between(r, 6, 11), between(r, 1.4, 2.6), 0, between(r, 0, 2), between(r, 3.6, 6));
      ctx.stroke();
    }
    for (const [sx, col] of [[0.55, "#c4403a"], [0.74, "#3e5a8a"]] as const) {
      const px = x + w * sx;
      const py = y + h * 0.71;
      wash(ctx, rect(px - 1.3, py - 6, 2.6, 6, 1), "#3e3a36", { alpha: 1, edge: 0.1 });
      wash(ctx, rect(px - 1.8, py - 5.2, 3.6, 1.4, 0.5), col, { alpha: 1, edge: 0 });
      wash(ctx, ellipse(px, py - 7.6, 1.3, 1.3), "#e8c8a8", { alpha: 1, edge: 0.1 });
    }
    const wx = x + w * 0.15;
    line(ctx, curve(wx - 3, y + h, wx + 5, y + h * 0.26, 3), "#6a5440", 3, 1);
    ctx.strokeStyle = "#8a6a4a";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 10; i++) {
      const bx = wx + 4 + between(r, -6, 10);
      const by = y + h * between(r, 0.2, 0.34);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + between(r, 4, 9), by - 4, bx + between(r, 6, 14), by + between(r, 12, 22));
      ctx.stroke();
    }
    return;
  }
  if (view === "hills") {
    // Hills in the afternoon sun, one behind another: a farmhouse far off, cypresses, and the
    // rows of a vineyard running down the near slope.
    const far = y + h * 0.5;
    wash(ctx, poly([[x, far + 3], [x + w * 0.28, far - 7], [x + w * 0.62, far + 1], [x + w, far - 9], [x + w, y + h], [x, y + h]]), "#b8c08e", { alpha: 1, edge: 0, soft: 0 });
    const hx = x + w * between(r, 0.45, 0.62);
    wash(ctx, rect(hx, far - 7, 7, 5, 0.5), "#ecd3a8", { alpha: 1, edge: 0, soft: 0 });
    wash(ctx, poly([[hx - 1, far - 7], [hx + 3.5, far - 10], [hx + 8, far - 7]]), "#b8643f", { alpha: 1, edge: 0, soft: 0 });
    wash(ctx, poly([[x, far + 13], [x + w * 0.42, far + 5], [x + w, far + 14], [x + w, y + h], [x, y + h]]), "#cdb56c", { alpha: 1, edge: 0, soft: 0 });
    for (let i = 0; i < 5; i++) line(ctx, curve(x + 2, far + 17 + i * 4.4, x + w - 2, far + 15 + i * 4.8, 1.5), "#8a8f4a", 1.2, 0.65);
    for (const cx of [0.16, 0.23, 0.8]) {
      const tx = x + w * cx + between(r, -2, 2);
      const th = between(r, 9, 14);
      wash(ctx, ellipse(tx, far + 2 - th, 2.4, th), "#3f5a3a", { alpha: 1, edge: 0.2, soft: 0 });
    }
    return;
  }
  if (view === "dunes") {
    wash(ctx, poly([[x, ground], [x + w * 0.4, ground - 8], [x + w, ground - 2], [x + w, y + h], [x, y + h]]), "#e6d2a4", { alpha: 1, edge: 0, soft: 0 });
    for (let i = 0; i < 6; i++) line(ctx, curve(x + r() * w, ground - 4, x + r() * w, ground - 16, 2), "#8fa86a", 1, 0.9);
    return;
  }
  // Green outside: the garden, the woods, the fields.
  const greens = view === "woods" ? ["#5f7f4a", "#6f8f5a", "#4f6f42"] : view === "fields" ? ["#a7bd7c", "#b9c98a", "#c9c27a"] : ["#7fa36a", "#9fbf84", "#8fb27a"];
  ctx.fillStyle = greens[1]!;
  ctx.fillRect(x, ground, w, y + h - ground);
  for (let i = 0; i < (view === "woods" ? 7 : 4); i++) wash(ctx, ellipse(x + r() * w, ground - between(r, 0, view === "woods" ? 14 : 4), between(r, 7, 14), between(r, 6, view === "woods" ? 16 : 8)), pick(r, greens), { alpha: 0.9, edge: 0, soft: 2 });
  if (view === "garden") for (let i = 0; i < 5; i++) wash(ctx, ellipse(x + r() * w, ground + between(r, 2, h * 0.3), 1.8, 1.8), pick(r, ["#e8b4b0", "#f3df9a", "#c8a8ec"]), { alpha: 0.95, edge: 0.2 });
}

/** A window in the back wall: its style, curtains (and their pattern) or none, what's out of it, and anything on its sill. */
export function houseWindow(key: string, o: { w: number; style: WindowStyle; view: View; curtains?: Fabric | null; frame?: string; sill?: (ctx: Ctx, x0: number, y: number, w: number) => void; drawn?: boolean }): SpriteDef {
  const w = o.w;
  const W = w + 26;
  const H = 100;
  return s(`window-${key}${o.drawn ? "-drawn" : ""}`, W, H, W / 2, 94, (ctx) => {
    const x0 = 13;
    const frame = o.frame ?? "#f4efe4";
    const top = 14;
    const h = 56;
    const round = o.style === "porthole" || o.style === "round";
    const arched = o.style === "arched";
    const shape = new Path2D();
    if (round) shape.ellipse(x0 + w / 2, top + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (arched) {
      shape.moveTo(x0, top + h);
      shape.lineTo(x0, top + w / 2);
      shape.arc(x0 + w / 2, top + w / 2, w / 2, Math.PI, 0);
      shape.lineTo(x0 + w, top + h);
      shape.closePath();
    } else shape.rect(x0, top, w, h);
    // The reveal, then the view.
    wash(ctx, rect(x0 - 5, top - 4, w + 10, h + 8, round ? (w + 10) / 2 : arched ? 18 : 3), "#e2d3b4", { alpha: 1, edge: 0.4, light: 0.3 });
    ctx.save();
    ctx.clip(shape);
    paintView(ctx, x0, top, w, h, o.view, seedOf(key));
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x0 + 5, top + 2, 5, h - 4);
    ctx.restore();
    ctx.strokeStyle = o.style === "porthole" ? "#c9a24a" : frame;
    ctx.lineWidth = o.style === "porthole" ? 5 : 3;
    ctx.stroke(shape);
    ctx.save();
    ctx.clip(shape);
    ctx.strokeStyle = frame;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (o.style === "leaded") {
      ctx.strokeStyle = "#5a5a5c";
      ctx.lineWidth = 0.9;
      for (let k = -6; k < 8; k++) {
        ctx.moveTo(x0 + k * 9, top);
        ctx.lineTo(x0 + k * 9 + h, top + h);
        ctx.moveTo(x0 + k * 9 + h, top);
        ctx.lineTo(x0 + k * 9, top + h);
      }
    } else if (o.style === "sash") {
      ctx.moveTo(x0, top + h / 2);
      ctx.lineTo(x0 + w, top + h / 2);
      for (const u of [1 / 3, 2 / 3]) {
        ctx.moveTo(x0 + w * u, top);
        ctx.lineTo(x0 + w * u, top + h);
      }
    } else if (o.style === "porthole") {
      // (Just the brass ring.)
    } else {
      ctx.moveTo(x0 + w / 2, top);
      ctx.lineTo(x0 + w / 2, top + h);
      ctx.moveTo(x0, top + h * 0.45);
      ctx.lineTo(x0 + w, top + h * 0.45);
    }
    ctx.stroke();
    ctx.restore();
    if (o.style === "porthole") for (let k = 0; k < 8; k++) wash(ctx, ellipse(x0 + w / 2 + Math.cos((k * Math.PI) / 4) * (w / 2 + 2), top + h / 2 + Math.sin((k * Math.PI) / 4) * (h / 2 + 2), 1.6, 1.6), "#a8823a", { alpha: 1, edge: 0.2 });
    // Curtains, tied back (or none); or drawn across, the daylight glowing through at the edges.
    if (o.curtains && o.drawn) {
      const f = o.curtains;
      wash(ctx, rect(x0 - 10, top - 8, w + 20, 5, 2), "#8a6446", { alpha: 1, edge: 0.4 });
      for (const side of [0, 1]) {
        const cx = side ? x0 + w * 0.75 + 4 : x0 + w * 0.25 - 4;
        const p = rect(cx - w / 4 - 9, top - 6, w / 2 + 10, h + 4, 3);
        upholster(ctx, p, f, [cx - w / 4 - 10, top - 8, w / 2 + 12, h + 8]);
        for (let i = 1; i < 5; i++) line(ctx, curve(cx - w / 4 - 9 + (i * (w / 2 + 10)) / 5, top - 4, cx - w / 4 - 9 + (i * (w / 2 + 10)) / 5, top + h - 2, 1.5), shade(f.col, -0.18), 0.9, 0.55);
      }
      glow(ctx, x0 + w / 2, top + h / 2, w * 0.4, "#fff1c8", 0.16);
    } else if (o.curtains) {
      const f = o.curtains;
      wash(ctx, rect(x0 - 10, top - 8, w + 20, 5, 2), "#8a6446", { alpha: 1, edge: 0.4 });
      for (const side of [0, 1]) {
        const cx = side ? x0 + w - 2 : x0 + 2;
        const p = new Path2D();
        p.moveTo(cx - 10, top - 6);
        p.lineTo(cx + 10, top - 6);
        p.quadraticCurveTo(cx + (side ? -4 : 4), top + 28, cx + (side ? -2 : 2), top + h - 2);
        p.lineTo(cx + (side ? 7 : -7), top + h - 2);
        p.quadraticCurveTo(cx + (side ? 9 : -9), top + 28, cx - 10, top - 6);
        p.closePath();
        upholster(ctx, p, f, [cx - 12, top - 8, 24, h + 6]);
      }
    }
    // The sill.
    if (!round) {
      wash(ctx, rect(x0 - 10, top + h, w + 20, 8, 2), "#f2ead8", { alpha: 1, edge: 0.45, light: 0.4 });
      wash(ctx, rect(x0 - 8, top + h + 7, w + 16, 4, 1), shade("#f2ead8", -0.12), { alpha: 1, edge: 0.3 });
      o.sill?.(ctx, x0, top + h, w);
    }
  });
}

/** The front door, open, with the day outside; its colour, and what's out there. */
export function frontDoor(key: string, o: { col: string; view: View }): SpriteDef {
  const outside: Outside = o.view === "snow" || o.view === "pond" ? "snow" : o.view === "sea" || o.view === "dunes" ? "sand" : o.view === "lake" ? "lake" : o.view === "hills" ? "hills" : "garden";
  return s(`front-door-${key}`, 104, 60, 52, 56, (ctx) => doorway(ctx, { col: o.col, outside, latch: "brass" }));
}

/** A doorway between rooms: an open door standing against the frame (or a curtain drawn back), seen across the gap. */
export function innerDoor(key: string, o: { col: string; kind: "door" | "curtain" | "arch"; ink?: string }): SpriteDef {
  const W = 52;
  const H = 108;
  return s(`inner-door-${key}`, W, H, W / 2, H - 4, (ctx) => {
    if (o.kind === "curtain") {
      wash(ctx, rect(2, 4, W - 4, 5, 2), "#8a6446", { alpha: 1, edge: 0.4 });
      const p = poly([[4, 8], [16, 8], [12, 60], [18, H - 6], [4, H - 6]]);
      upholster(ctx, p, { col: o.col, pattern: o.ink ? "floral" : "plain", ink: o.ink }, [0, 6, 22, H - 10]);
      return;
    }
    if (o.kind === "arch") return;
    // A door, open against the frame, its panels and a brass knob.
    const p = poly([[4, 10], [14, 4], [14, H - 8], [4, H - 4]]);
    wash(ctx, p, o.col, { alpha: 1, edge: 0.45, light: 0.35 });
    line(ctx, curve(7, 20, 12, 17, 0), shade(o.col, -0.2), 1, 0.8);
    line(ctx, curve(7, 60, 12, 58, 0), shade(o.col, -0.2), 1, 0.8);
    wash(ctx, ellipse(11, 56, 1.8, 1.8), "#c9a24a", { alpha: 1, edge: 0.3 });
  });
}

// ---------------------------------------------------------------------------
// Little things for walls and shelves

/** A clock on the wall: a round kitchen clock, or a cuckoo clock with its pine cones. */
export function wallClock(key: string, o: { kind: "kitchen" | "cuckoo"; col?: string }): SpriteDef {
  const W = 44;
  const H = o.kind === "cuckoo" ? 86 : 44;
  return s(`wallclock-${key}`, W, H, W / 2, H - 4, (ctx) => {
    if (o.kind === "kitchen") {
      wash(ctx, ellipse(22, 20, 17, 17), o.col ?? "#c94a4a", { alpha: 1, edge: 0.45, light: 0.5 });
      wash(ctx, ellipse(22, 20, 13, 13), "#f6f1e6", { alpha: 1, edge: 0.3 });
      for (let k = 0; k < 12; k++) ctx.fillRect(22 + Math.cos((k * Math.PI) / 6) * 11 - 0.6, 20 + Math.sin((k * Math.PI) / 6) * 11 - 0.6, 1.2, 1.2);
      line(ctx, curve(22, 20, 22, 11, 0), "#2a2420", 1.4, 1);
      line(ctx, curve(22, 20, 29, 22, 0), "#2a2420", 1.2, 1);
      return;
    }
    const c = o.col ?? "#7a5434";
    wash(ctx, poly([[4, 24], [22, 6], [40, 24]]), shade(c, -0.1), { alpha: 1, edge: 0.4, light: 0.3 });
    wash(ctx, rect(8, 22, 28, 30, 2), c, { alpha: 1, edge: 0.45, light: 0.35 });
    wash(ctx, ellipse(22, 38, 9, 9), "#f4ecdb", { alpha: 1, edge: 0.3 });
    line(ctx, curve(22, 38, 22, 32, 0), "#2a2420", 1.2, 1);
    line(ctx, curve(22, 38, 26, 39, 0), "#2a2420", 1, 1);
    wash(ctx, rect(18, 24, 8, 6, 1), "#2a2420", { alpha: 1, edge: 0.3 });
    for (const [x, len] of [[16, 26], [28, 18]] as const) {
      line(ctx, curve(x, 52, x, 52 + len, 0), "#8a7a5a", 0.8, 1);
      wash(ctx, ellipse(x, 56 + len, 3, 6), "#5e4330", { alpha: 1, edge: 0.4, light: 0.3 });
    }
    for (const a of [-2.4, -0.7]) wash(ctx, leaf(22, 10, 9, 3, a), "#6f9a54", { alpha: 0.9, edge: 0.2 });
  });
}

/** A mirror on the wall, in a gilt, painted or driftwood frame. */
export function mirror(key: string, o: { frame: string; w?: number; h?: number; round?: boolean }): SpriteDef {
  const w = o.w ?? 40;
  const h = o.h ?? 52;
  return s(`mirror-${key}`, w + 12, h + 12, (w + 12) / 2, h + 12, (ctx) => {
    const p = o.round ? ellipse((w + 12) / 2, (h + 12) / 2, (w + 12) / 2 - 1, (h + 12) / 2 - 1) : rect(0, 0, w + 12, h + 12, 4);
    wash(ctx, p, o.frame, { alpha: 1, edge: 0.45, light: 0.5, grainAmt: 0.25 });
    const g = ctx.createLinearGradient(6, 6, w + 6, h + 6);
    g.addColorStop(0, "#eef3f4");
    g.addColorStop(0.5, "#b9c9cf");
    g.addColorStop(1, "#dbe5e7");
    ctx.fillStyle = g;
    if (o.round) {
      ctx.beginPath();
      ctx.ellipse((w + 12) / 2, (h + 12) / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.fillRect(6, 6, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(12, 10, 3, h - 10);
  });
}

/** A shelf on the wall, with whatever's on it (drawn by `things`, along the shelf's top at `y`). */
export function wallShelf(key: string, o: { w: number; col: string; things: (ctx: Ctx, x0: number, y: number, w: number) => void }): SpriteDef {
  const W = o.w;
  const H = 54;
  return s(`wallshelf-${key}`, W, H, W / 2, H - 2, (ctx) => {
    woodish(ctx, rect(0, H - 12, W, 6, 1.5), o.col, [0, H - 12, W, 6]);
    for (const x of [8, W - 12]) woodish(ctx, poly([[x, H - 6], [x + 4, H - 6], [x + 4, H], [x, H - 3]]), shade(o.col, -0.1), [x, H - 6, 4, 6]);
    o.things(ctx, 0, H - 12, W);
  });
}

/** Pots and pans hanging from a rail (or bunches of herbs drying from a beam). */
export function hanging(key: string, o: { kind: "pans" | "herbs" | "mugs"; w: number }): SpriteDef {
  const W = o.w;
  const H = 70;
  return s(`hanging-${key}`, W, H, W / 2, H - 2, (ctx) => {
    const r = rng(seedOf(key));
    line(ctx, curve(2, 6, W - 2, 6, 0), o.kind === "herbs" ? "#6a4c36" : "#8a8f94", o.kind === "herbs" ? 5 : 2.4, 1);
    const n = Math.floor(W / 18);
    for (let i = 0; i < n; i++) {
      const x = 10 + i * ((W - 20) / Math.max(1, n - 1));
      if (o.kind === "pans") {
        const rad = between(r, 7, 11);
        line(ctx, curve(x, 6, x, 18, 0), "#6a6a6c", 1, 1);
        line(ctx, curve(x, 18, x, 30, 0), pick(r, ["#b87333", "#9aa0a6"]), 3, 1);
        wash(ctx, ellipse(x, 30 + rad, rad, rad), pick(r, ["#b87333", "#c98a4a", "#9aa0a6"]), { alpha: 1, edge: 0.45, light: 0.6 });
      } else if (o.kind === "mugs") {
        line(ctx, curve(x, 6, x, 12, 0), "#8a8f94", 1, 1);
        const c = pick(r, ["#e8b4b0", "#9db592", "#8fa8c9", "#f3df9a", "#f6f1e6"]);
        wash(ctx, rect(x - 6, 12, 12, 13, 2), c, { alpha: 1, edge: 0.4, light: 0.5 });
        line(ctx, curve(x + 6, 15, x + 6, 22, -4), shade(c, -0.15), 1.6, 1);
      } else {
        const c = pick(r, ["#7f9a5e", "#8fa86a", "#a8a07a", "#9a86c8"]);
        line(ctx, curve(x, 6, x, 14, 0), "#c9b79a", 1, 1);
        for (let k = 0; k < 7; k++) wash(ctx, leaf(x + between(r, -3, 3), 14, between(r, 18, 30), 3, Math.PI / 2 + between(r, -0.3, 0.3)), c, { alpha: 0.9, edge: 0.25 });
        if (c === "#9a86c8") for (let k = 0; k < 6; k++) wash(ctx, ellipse(x + between(r, -4, 4), 28 + r() * 14, 1.6, 2.4), "#b9a8e8", { alpha: 0.95, edge: 0.2 });
      }
    }
  });
}

/** A plant in a pot: an aspidistra, a fern on a stand, a spider plant, a geranium, a cheese plant. */
export function housePlant(key: string, o: { kind: "aspidistra" | "fern" | "spider" | "geranium" | "cheese"; pot: string; stand?: boolean }): SpriteDef {
  const W = 56;
  const H = o.stand ? 112 : 76;
  return s(`houseplant-${key}`, W, H, W / 2, H - 4, (ctx) => {
    const r = rng(seedOf(key));
    shadow(ctx, W / 2, H - 4, 14, 4, 0.22);
    const base = o.stand ? H - 44 : H - 6;
    if (o.stand) {
      for (const x of [W / 2 - 8, W / 2 + 8]) line(ctx, curve(x, base + 4, x + (x < W / 2 ? -4 : 4), H - 4, 0), "#6a4c36", 2.4, 1);
      wash(ctx, ellipse(W / 2, base + 4, 14, 3.4), "#7a5a40", { alpha: 1, edge: 0.4 });
    }
    wash(ctx, poly([[W / 2 - 11, base - 18], [W / 2 + 11, base - 18], [W / 2 + 8, base], [W / 2 - 8, base]]), o.pot, { alpha: 1, edge: 0.45, light: 0.5 });
    wash(ctx, rect(W / 2 - 12, base - 20, 24, 4, 1.5), shade(o.pot, 0.1), { alpha: 1, edge: 0.4 });
    const cy = base - 20;
    if (o.kind === "aspidistra") for (let k = 0; k < 9; k++) wash(ctx, leaf(W / 2 + between(r, -3, 3), cy, between(r, 22, 34), 5, -Math.PI / 2 + between(r, -1.1, 1.1)), pick(r, ["#4f7a44", "#5f8a52", "#3f6a3a"]), { alpha: 0.95, edge: 0.3, light: 0.3 });
    if (o.kind === "fern") for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + between(r, -1.5, 1.5);
      const len = between(r, 18, 28);
      line(ctx, curve(W / 2, cy, W / 2 + Math.cos(a) * len, cy + Math.sin(a) * len + 6, 3), "#5f8a4a", 1, 0.9);
      for (let i = 1; i < 6; i++) wash(ctx, leaf(W / 2 + Math.cos(a) * len * (i / 6), cy + Math.sin(a) * len * (i / 6) + i, 5, 1.6, a + 1.2), "#7fa35e", { alpha: 0.9, edge: 0.2 });
    }
    if (o.kind === "spider") for (let k = 0; k < 14; k++) line(ctx, curve(W / 2, cy, W / 2 + between(r, -24, 24), cy + between(r, -18, 16), between(r, -6, 6)), pick(r, ["#7fa35e", "#e8ecd8"]), 2, 0.95);
    if (o.kind === "geranium") {
      for (let k = 0; k < 7; k++) wash(ctx, ellipse(W / 2 + between(r, -12, 12), cy - between(r, 0, 12), 6, 5), pick(r, ["#5f8a4a", "#6f9a54"]), { alpha: 0.95, edge: 0.3 });
      for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) wash(ctx, ellipse(W / 2 - 10 + k * 10 + between(r, -3, 3), cy - 16 - k * 3 + between(r, -3, 3), 2.4, 2.4), "#e0566a", { alpha: 0.95, edge: 0.2 });
    }
    if (o.kind === "cheese") for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + between(r, -1.2, 1.2);
      const lx = W / 2 + Math.cos(a) * 18;
      const ly = cy + Math.sin(a) * 18;
      line(ctx, curve(W / 2, cy, lx, ly, 2), "#4f7a44", 1.4, 1);
      wash(ctx, ellipse(lx, ly - 4, 11, 9), "#3f7a4a", { alpha: 0.95, edge: 0.3, light: 0.3 });
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(lx - 1, ly - 10, 1.4, 9);
    }
  });
}

/** Fine dust in the light, and a few sparkles, for the patch under a window (just paint). */
export function dust(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  speckle(ctx, r, x, y, w, h, 12, ["rgba(255,250,230,0.9)"], [0.4, 1], 0.5);
}

export { hash };

// ---------------------------------------------------------------------------
// Things that play

/** An upright piano against the wall, its lid up (keys showing) or down; music on the stand, a pair of candlesticks. */
export function piano(key: string, o: { wood: string; open: boolean; music?: boolean; candles?: boolean; top?: (ctx: Ctx, w: number) => void }): SpriteDef {
  const W = 112;
  const H = 150;
  return s(`piano-${key}-${o.open ? "open" : "shut"}`, W, H, W / 2, H - 6, (ctx) => {
    const wd = o.wood;
    shadow(ctx, W / 2, H - 6, W / 2 - 4, 6, 0.3);
    woodish(ctx, rect(6, 30, W - 12, H - 38, 4), wd, [6, 30, W - 12, H - 38]);
    woodish(ctx, rect(2, 24, W - 4, 10, 3), shade(wd, 0.08), [2, 24, W - 4, 10]);
    // The fretwork front, with a silk behind it.
    wash(ctx, rect(18, 40, W - 36, 30, 3), "#8a3a3a", { alpha: 0.9, edge: 0.4, light: 0.3 });
    ctx.strokeStyle = shade(wd, -0.2);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(W / 2 + (i - 1.5) * 16, 55, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Candlesticks on brackets.
    if (o.candles !== false) for (const x of [12, W - 12]) {
      wash(ctx, rect(x - 2, 46, 4, 12, 1), "#c9a24a", { alpha: 1, edge: 0.3 });
      wash(ctx, rect(x - 1.5, 36, 3, 10, 1), "#f4efe2", { alpha: 1, edge: 0.3 });
    }
    // The keyboard (or its lid).
    woodish(ctx, rect(4, 78, W - 8, 14, 2), shade(wd, 0.1), [4, 78, W - 8, 14]);
    if (o.open) {
      wash(ctx, rect(8, 80, W - 16, 9, 1), "#f6f2e6", { alpha: 1, edge: 0.2 });
      ctx.fillStyle = "rgba(60,50,40,0.5)";
      for (let x = 10; x < W - 10; x += 4) ctx.fillRect(x, 80, 0.6, 9);
      ctx.fillStyle = "#2a2420";
      for (let x = 12; x < W - 12; x += 4) if ([0, 1, 3, 4, 5].includes(Math.round((x - 12) / 4) % 7)) ctx.fillRect(x + 2.4, 80, 2, 5.4);
      woodish(ctx, rect(6, 66, W - 12, 8, 2), shade(wd, -0.05), [6, 66, W - 12, 8]);
    }
    if (o.music) {
      wash(ctx, poly([[W / 2 - 26, 70], [W / 2 - 1, 72], [W / 2 - 1, 50], [W / 2 - 24, 48]]), "#f4efe2", { alpha: 1, edge: 0.3 });
      wash(ctx, poly([[W / 2 + 1, 72], [W / 2 + 26, 70], [W / 2 + 24, 48], [W / 2 + 1, 50]]), "#f4efe2", { alpha: 1, edge: 0.3 });
      for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) line(ctx, curve(W / 2 + sx * 4, 54 + k * 4, W / 2 + sx * 22, 53 + k * 4, 0), "#8a8478", 0.5, 0.9);
    }
    for (const x of [10, W - 10]) woodish(ctx, rect(x - 5, 92, 10, H - 100, 2), shade(wd, -0.05), [x - 5, 92, 10, H - 100]);
    woodish(ctx, rect(16, H - 16, W - 32, 6, 1), shade(wd, -0.1), [16, H - 16, W - 32, 6]);
    o.top?.(ctx, W);
  });
}

/** A music box on its stand: a little painted box, lid shut, or open with a dancer turning on her spring. */
export function musicBox(key: string, o: { col: string; open: boolean }): SpriteDef {
  return s(`musicbox-${key}-${o.open ? "open" : "shut"}`, 48, 56, 24, 52, (ctx) => {
    shadow(ctx, 24, 52, 16, 3, 0.22);
    if (o.open) {
      wash(ctx, poly([[6, 30], [42, 30], [40, 8], [8, 8]]), shade(o.col, -0.08), { alpha: 1, edge: 0.4, light: 0.3 });
      const g = ctx.createLinearGradient(10, 10, 38, 28);
      g.addColorStop(0, "#eef3f4");
      g.addColorStop(1, "#b9c9cf");
      ctx.fillStyle = g;
      ctx.fillRect(12, 11, 24, 16);
      // The dancer.
      line(ctx, curve(24, 34, 24, 22, 0), "#c9a24a", 0.9, 1);
      wash(ctx, ellipse(24, 22, 6, 2.4), "#f2c4cc", { alpha: 1, edge: 0.3, light: 0.5 });
      wash(ctx, ellipse(24, 17, 1.8, 3.6), "#f2c4cc", { alpha: 1, edge: 0.3 });
      wash(ctx, ellipse(24, 12.4, 1.8, 1.8), "#f0d6c0", { alpha: 1, edge: 0.3 });
      line(ctx, curve(22, 15, 18, 11, -1), "#f0d6c0", 0.9, 1);
      line(ctx, curve(26, 15, 30, 11, 1), "#f0d6c0", 0.9, 1);
    }
    wash(ctx, rect(4, 30, 40, 18, 3), o.col, { alpha: 1, edge: 0.45, light: 0.45 });
    wash(ctx, rect(4, o.open ? 28 : 24, 40, o.open ? 4 : 8, 2), shade(o.col, 0.1), { alpha: 1, edge: 0.4, light: 0.5 });
    for (let k = 0; k < 4; k++) wash(ctx, ellipse(12 + k * 8, 39, 2.2, 2.2), k % 2 ? "#f3df9a" : "#e8b4b0", { alpha: 0.95, edge: 0.2 });
    wash(ctx, ellipse(44, 40, 2, 3), "#c9a24a", { alpha: 1, edge: 0.3 });
  });
}

/** A wireless set in a walnut case: its fretwork speaker, two knobs, and the dial, glowing amber while it's on. */
export function wireless(key: string, o: { on: boolean; wood?: string }): SpriteDef {
  const wd = o.wood ?? "#7a5434";
  return s(`wireless-${key}-${o.on ? "on" : "off"}`, 56, 54, 28, 50, (ctx) => {
    shadow(ctx, 28, 50, 20, 3, 0.22);
    woodish(ctx, poly([[4, 48], [52, 48], [52, 14], [44, 4], [12, 4], [4, 14]]), wd, [4, 4, 48, 44]);
    wash(ctx, ellipse(28, 20, 14, 11), "#c9b48a", { alpha: 1, edge: 0.4, light: 0.3 });
    ctx.strokeStyle = shade(wd, -0.2);
    ctx.lineWidth = 1.4;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(28 + k * 5, 11);
      ctx.lineTo(28 + k * 5, 29);
      ctx.stroke();
    }
    if (o.on) glow(ctx, 28, 38, 14, "#ffcf7a", 0.6);
    wash(ctx, rect(14, 34, 28, 7, 2), o.on ? "#f3c76a" : "#d8c9a4", { alpha: 1, edge: 0.3, light: 0.4 });
    line(ctx, curve(o.on ? 30 : 22, 34, o.on ? 30 : 22, 41, 0), "#5a2a2a", 1, 1);
    for (const x of [12, 44]) wash(ctx, ellipse(x, 44, 3.4, 3), "#3e3a36", { alpha: 1, edge: 0.3, light: 0.5 });
  });
}

/**
 * One picture made of others: a base (a table, a chest, a sideboard) with things standing on it
 * (a lamp, a music box, the wireless), each placed by its own foot, as offsets from the base's.
 * Something left on a seat (a pile of sweaters on a chair) takes it: pass `taken`, and it's no longer
 * somewhere to sit.
 */
export function compose(key: string, base: SpriteDef, parts: readonly { sprite: SpriteDef; dx: number; dy: number }[], taken = false): SpriteDef {
  let x0 = -base.ax;
  let y0 = -base.ay;
  let x1 = base.w - base.ax;
  let y1 = base.h - base.ay;
  for (const p of parts) {
    x0 = Math.min(x0, p.dx - p.sprite.ax);
    y0 = Math.min(y0, p.dy - p.sprite.ay);
    x1 = Math.max(x1, p.dx - p.sprite.ax + p.sprite.w);
    y1 = Math.max(y1, p.dy - p.sprite.ay + p.sprite.h);
  }
  // (Its foot is the base's, so a bed with a hot-water bottle on it is still somewhere to lie down.)
  return s(key, Math.ceil(x1 - x0), Math.ceil(y1 - y0), -x0, -y0, (ctx) => {
    ctx.save();
    ctx.translate(-x0 - base.ax, -y0 - base.ay);
    base.draw(ctx);
    ctx.restore();
    for (const p of parts) {
      ctx.save();
      ctx.translate(-x0 + p.dx - p.sprite.ax, -y0 + p.dy - p.sprite.ay);
      p.sprite.draw(ctx);
      ctx.restore();
    }
  }, taken ? undefined : base.rest);
}
