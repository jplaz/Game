/*
 * Little bits of feedback, drawn live and gone in a moment: sparkles when something grows,
 * drops of water, leaves flying when brambles are cleared, hearts for the animals, puffs of
 * soil, chimney smoke and the odd mote of pollen in the light.
 */
import { curve, ellipse, leaf, line, type Ctx } from "../engine/paint";
import { drawSparkle } from "./structures";

/** (`scent`: a soft wisp curling up from a flower she's smelling.) */
export type ParticleKind = "sparkle" | "drop" | "leaf" | "heart" | "puff" | "petal" | "smoke" | "mote" | "ring" | "note" | "scent";

export type Particle = {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds lived, and total. */
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  color: string;
  gravity: number;
};

export function particle(kind: ParticleKind, x: number, y: number, o: Partial<Particle> = {}): Particle {
  return { kind, x, y, vx: 0, vy: 0, age: 0, life: 1, size: 3, rot: 0, spin: 0, color: "#ffffff", gravity: 0, ...o };
}

export function stepParticles(list: Particle[], dt: number): Particle[] {
  for (const p of list) {
    p.age += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
    if (p.kind === "leaf" || p.kind === "petal") p.vx *= 1 - dt * 1.5;
  }
  return list.filter((p) => p.age < p.life);
}

export function drawParticle(ctx: Ctx, p: Particle) {
  const k = p.age / p.life;
  const fade = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.5) / 0.5);
  switch (p.kind) {
    case "sparkle":
      drawSparkle(ctx, p.x, p.y, p.size * (0.6 + 0.4 * Math.sin(k * Math.PI)), fade, p.color);
      return;
    case "drop": {
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    case "leaf":
    case "petal": {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.color;
      ctx.fill(leaf(p.x, p.y, p.size * 2, p.size * 0.8, p.rot));
      ctx.restore();
      return;
    }
    case "heart": {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.scale(p.size / 6, p.size / 6);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-7, -1, -4, -7, 0, -3);
      ctx.bezierCurveTo(4, -7, 7, -1, 0, 4);
      ctx.fill();
      ctx.restore();
      return;
    }
    case "puff":
    case "smoke": {
      ctx.save();
      ctx.globalAlpha = (p.kind === "smoke" ? 0.35 : 0.5) * fade;
      ctx.fillStyle = p.color;
      ctx.fill(ellipse(p.x, p.y, p.size * (1 + k), p.size * (0.8 + k * 0.8)));
      ctx.restore();
      return;
    }
    case "mote": {
      ctx.save();
      ctx.globalAlpha = 0.7 * fade;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    case "note": {
      // A little musical note drifting up from someone singing, swaying as it goes.
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      ctx.translate(p.x + Math.sin(p.age * 4 + p.rot) * 3, p.y);
      ctx.fillStyle = p.color;
      ctx.font = `700 ${Math.round(p.size * 4)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.spin > 0 ? "♪" : "♫", 0, 0);
      ctx.restore();
      return;
    }
    case "scent": {
      // A wisp of scent curling up from a flower: a faint, soft swirl that sways and fades as it rises.
      ctx.save();
      ctx.globalAlpha = 0.5 * fade;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      const s = p.size * 3;
      const sway = Math.sin(p.age * 2.2 + p.rot) * s * 0.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + s);
      ctx.quadraticCurveTo(p.x + sway + s * 0.8, p.y + s * 0.4, p.x + sway * 0.4, p.y);
      ctx.quadraticCurveTo(p.x - s * 0.7 - sway * 0.3, p.y - s * 0.4, p.x + sway * 0.2, p.y - s);
      ctx.stroke();
      ctx.restore();
      return;
    }
    case "ring": {
      ctx.save();
      ctx.globalAlpha = 0.7 * (1 - k);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * (0.4 + k * 1.6), p.size * (0.4 + k * 1.6) * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
  }
}

/** Words split into lines no wider than `max` (a single long word keeps its own line). */
function wrapWords(ctx: Ctx, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out.length ? out : [text];
}

type Room = { x0: number; y0: number; x1: number; y1: number };
const LABEL_FONT = "700 11px 'Nunito Variable', Nunito, system-ui, sans-serif";

/** Where a floating label's chip goes: its middle across, its top, its size, and its lines. */
export type LabelBox = { x: number; top: number; w: number; h: number; lines: string[] };

/**
 * Where a little floating label (e.g. "+1 tulip") sits, on its paper chip. Longer words wrap onto
 * more lines (growing upwards, from where a one-line label would sit), and the chip is always
 * kept wholly on screen (`within`: the part of the world that's on screen, clear of the buttons
 * above and below; by an edge it slides in).
 */
export function labelBox(ctx: Ctx, text: string, at: number, y: number, within?: Room): LabelBox {
  ctx.save();
  ctx.font = LABEL_FONT;
  const room = within ? within.x1 - within.x0 - 16 : 260;
  const lines = wrapWords(ctx, text, Math.max(60, Math.min(230, room) - 16));
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16;
  ctx.restore();
  const h = 18 + (lines.length - 1) * 14;
  let x = at;
  let top = y - 10 - (lines.length - 1) * 14;
  if (within) {
    x = Math.min(Math.max(at, within.x0 + w / 2 + 8), within.x1 - w / 2 - 8);
    top = Math.min(Math.max(top, within.y0 + 8), within.y1 - h - 8);
  }
  return { x, top, w, h, lines };
}

const GAP = 4;
const overlaps = (a: LabelBox, top: number, b: LabelBox) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + GAP && top < b.top + b.h + GAP && b.top < top + a.h + GAP;

/**
 * Labels up at the same moment (oldest first), laid out so that none covers another: the newest
 * stays just where it is, and each older one moves up clear of those after it (or, with no room
 * left above, down below them).
 */
export function stackLabels(boxes: readonly LabelBox[], within?: Room): LabelBox[] {
  const placed: LabelBox[] = [];
  const out: LabelBox[] = new Array(boxes.length);
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i]!;
    let top = b.top;
    for (let n = 0; n <= placed.length && placed.some((p) => overlaps(b, top, p)); n++) top = Math.min(...placed.filter((p) => overlaps(b, top, p)).map((p) => p.top)) - b.h - GAP;
    if (within && top < within.y0 + 8) {
      top = b.top;
      for (let n = 0; n <= placed.length && placed.some((p) => overlaps(b, top, p)); n++) top = Math.max(...placed.filter((p) => overlaps(b, top, p)).map((p) => p.top + p.h)) + GAP;
      top = Math.min(top, within.y1 - b.h - 8);
    }
    out[i] = top === b.top ? b : { ...b, top };
    placed.push(out[i]!);
  }
  return out;
}

/** A floating label's paper chip, where `labelBox` (and `stackLabels`) put it. */
export function drawLabel(ctx: Ctx, box: LabelBox, alpha: number) {
  const { x, top, w, h, lines } = box;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = LABEL_FONT;
  ctx.fillStyle = "rgba(251,246,234,0.96)";
  ctx.strokeStyle = "rgba(180,150,100,0.6)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, top, w, h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4a3f35";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, x, top + 9.5 + i * 14));
  ctx.restore();
}

/**
 * A speech bubble over someone's head while they talk with her (their name along its top), or
 * over hers when she answers (in a green tint, so it's plain who's speaking). It points down at
 * the speaker, wraps onto as many lines as it needs, and is always kept wholly on screen.
 */
export function drawBubble(ctx: Ctx, text: string, at: number, y: number, o: { side: "them" | "her"; name?: string; alpha: number; within?: { x0: number; y0: number; x1: number; y1: number } }) {
  ctx.save();
  ctx.globalAlpha = o.alpha;
  ctx.font = "600 12px 'Nunito Variable', Nunito, system-ui, sans-serif";
  const room = o.within ? o.within.x1 - o.within.x0 - 16 : 240;
  const lines = wrapWords(ctx, text, Math.max(80, Math.min(210, room - 24)));
  const head = o.name ? 15 : 0;
  // (Never taller than the room there is: a very long line ends in "…" up here, and is written
  // out in full in the chat below.)
  const fit = o.within ? Math.floor((o.within.y1 - o.within.y0 - 22 - 14 - head) / 15.5) : Infinity;
  if (fit >= 2 && lines.length > fit) {
    lines.length = fit;
    lines[fit - 1] = `${lines[fit - 1]!.replace(/[\s,;:.!?…-]+$/, "")}…`;
  }
  const w = Math.max(o.name ? 60 : 0, ...lines.map((l) => ctx.measureText(l).width)) + 22;
  const h = 14 + head + lines.length * 15.5;
  let x = at - w / 2;
  let top = y - 10 - h;
  if (o.within) {
    x = Math.min(Math.max(x, o.within.x0 + 6), o.within.x1 - w - 6);
    top = Math.min(Math.max(top, o.within.y0 + 6), o.within.y1 - h - 16);
  }
  const her = o.side === "her";
  ctx.fillStyle = her ? "rgba(232,241,222,0.97)" : "rgba(251,246,234,0.98)";
  ctx.strokeStyle = her ? "rgba(110,140,95,0.7)" : "rgba(180,150,100,0.75)";
  ctx.lineWidth = 1;
  ctx.shadowColor = "rgba(40,30,20,0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  // The bubble, and its little tail pointing down at whoever's speaking.
  const tail = Math.min(Math.max(at, x + 16), x + w - 16);
  ctx.beginPath();
  ctx.roundRect(x, top, w, h, 12);
  ctx.moveTo(tail - 7, top + h - 0.5);
  ctx.lineTo(tail, Math.min(top + h + 10, y - 1));
  ctx.lineTo(tail + 7, top + h - 0.5);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.stroke();
  ctx.fillStyle = her ? "rgba(232,241,222,1)" : "rgba(251,246,234,1)";
  ctx.fillRect(tail - 6, top + h - 2, 12, 2.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (o.name) {
    ctx.font = "800 10.5px 'Nunito Variable', Nunito, system-ui, sans-serif";
    ctx.fillStyle = her ? "#4f6b45" : "#8a5a3c";
    ctx.fillText(o.name, x + 11, top + 13);
  }
  ctx.font = "600 12px 'Nunito Variable', Nunito, system-ui, sans-serif";
  ctx.fillStyle = "#3f362d";
  lines.forEach((l, i) => ctx.fillText(l, x + 11, top + 7 + head + 8 + i * 15.5));
  ctx.restore();
}

/**
 * How someone took what she said: a little cream badge beside their head with a sign in it (a
 * note for a laugh, a heart, a thought), popping in, rising a touch and fading. Held still when
 * the garden is still.
 */
export function drawEmote(ctx: Ctx, sign: string, color: string, x: number, y: number, age: number, life: number, still: boolean) {
  const k = Math.min(1, age / 0.22);
  const fade = age > life - 0.5 ? Math.max(0, (life - age) / 0.5) : 1;
  const pop = still ? 1 : k < 1 ? 0.55 + 0.6 * k - 0.15 * k * k : 1;
  const rise = still ? 0 : Math.min(age, 1.2) * 5;
  ctx.save();
  ctx.globalAlpha = fade * (still ? 1 : Math.min(1, k * 1.6));
  ctx.translate(x, y - rise);
  ctx.scale(pop, pop);
  ctx.fillStyle = "rgba(251,246,234,0.98)";
  ctx.shadowColor = "rgba(40,30,20,0.22)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(180,150,100,0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "800 14px 'Nunito Variable', Nunito, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sign, 0, sign === "…" ? -2 : 0.5);
  ctx.restore();
}

export { curve, line };
