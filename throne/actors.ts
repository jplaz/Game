/*
 * Everyone and everything that moves: people (painted by Bloom's character painter, in the
 * North's clothes), wolves and direwolves, your own beasts (a pup, a dragon whelp, a trout in its
 * globe of water), ravens. How they walk a path, and how each is drawn at a moment: walking,
 * standing, curled up asleep, swinging a blade, guarding, flinching, beaten, fallen.
 */
import { drawCharacter, type Facing, type Look, type Pose } from "../bloom/art/character";
import { armed, type Arm, type Colors } from "./art/garb";
import { drawRaven, drawRiverfry, drawWhelp, drawWolf, type Coat, type WolfPose } from "./art/beasts";
import { BeastLife, KIND, maxHpOf, powerOf, type BeastRec } from "./pack";
import type { Beast, Person } from "./place";
import type { Ctx } from "../bloom/engine/paint";

export type Kind = "person" | "wolf" | "whelp" | "fry" | "raven";

export type Actor = {
  id: string;
  kind: Kind;
  name: string;
  x: number;
  y: number;
  facing: Facing;
  walk: number;
  moving: boolean;
  /** Where it's walking to next (world units), in order. */
  path: [number, number][];
  /** Walking where a scene sends it (it doesn't stop to chat on the way). */
  led?: boolean;
  speed: number;
  look?: Look;
  coat?: Coat;
  size: number;
  arm: Arm;
  shield: boolean;
  colors?: Colors;
  /** Whose side it's on in a fight. */
  team: "you" | "foe" | "none";
  hp: number;
  maxHp: number;
  /** How hard it hits. */
  power: number;
  level: number;
  /** In a swing: 0 at the start, 1 done; -1 not swinging. */
  swing: number;
  /** How long the swing takes (seconds). */
  swingTime: number;
  swingKind: "strike" | "thrust" | "bite" | "breath" | "splash" | "peck" | null;
  /** Whether this swing has landed yet. */
  landed: boolean;
  /** Raised guard (0..1, eased toward `guarding`). */
  guard: number;
  guarding: boolean;
  /** Seconds of flinching left (after a blow), of being thrown off balance, of burning. */
  hurt: number;
  stagger: number;
  burn: number;
  /** Beaten (on a knee). */
  down: boolean;
  /** Fallen for good (a beast that died: it lies where it fell). */
  fallen: boolean;
  /** Called out of a fight (one of your beasts, kept back behind you). */
  kept: boolean;
  /** Seconds until it acts again on its own in a fight. */
  cool: number;
  /** Seconds it waits before the next leg of its walk (people pause along their routes). */
  wait: number;
  route?: readonly (readonly [number, number])[];
  leg: number;
  home: [number, number];
  roam: number;
  sit: boolean;
  /** A few words over its head. */
  say: { text: string; age: number; life: number } | null;
  emote: { sign: string; color: string; age: number; life: number } | null;
  person?: Person;
  beast?: Beast;
  /** One of your own beasts: what the save keeps of it, and its own life about the place. */
  rec?: BeastRec;
  life?: BeastLife;
  /** Its own phase, so a crowd doesn't move in step. */
  t: number;
  /** Fades in/out (0..1). */
  alpha: number;
};

const TILE = 44;

let made = 0;
export function makeActor(o: Partial<Actor> & { id: string; kind: Kind; name: string; x: number; y: number }): Actor {
  made++;
  return {
    facing: 0,
    walk: 0,
    moving: false,
    path: [],
    speed: 118,
    size: 1,
    arm: "none",
    shield: false,
    team: "none",
    hp: 20,
    maxHp: 20,
    power: 3,
    level: 1,
    swing: -1,
    swingTime: 0.5,
    swingKind: null,
    landed: false,
    guard: 0,
    guarding: false,
    hurt: 0,
    stagger: 0,
    burn: 0,
    down: false,
    fallen: false,
    kept: false,
    cool: 1,
    wait: 0,
    leg: 0,
    home: [o.x, o.y],
    roam: 0,
    sit: false,
    say: null,
    emote: null,
    t: (made * 1.37) % 7,
    alpha: 1,
    ...o,
  };
}

export const tileCenter = (tx: number, ty: number): [number, number] => [(tx + 0.5) * TILE, (ty + 0.5) * TILE];

export function personActor(p: Person): Actor {
  const [x, y] = tileCenter(p.at[0], p.at[1]);
  return makeActor({
    id: p.id,
    kind: "person",
    name: p.name,
    x,
    y,
    facing: p.facing ?? 0,
    look: p.look,
    arm: p.arm ?? "none",
    shield: p.shield ?? false,
    colors: p.colors,
    route: p.route,
    sit: p.pose === "sit",
    person: p,
    speed: 64,
    wait: 1 + (made % 5),
  });
}

/** A wild animal (a wolf in the Wolfswood, a raven on the wall). */
export function beastActor(b: Beast): Actor {
  const [x, y] = tileCenter(b.at[0], b.at[1]);
  const dire = b.kind === "direwolf";
  return makeActor({
    id: b.id,
    kind: b.kind === "raven" ? "raven" : "wolf",
    name: b.name ?? (dire ? "Direwolf" : b.kind === "raven" ? "Raven" : "Grey wolf"),
    x,
    y,
    facing: 2,
    coat: b.coat ?? "grey",
    size: dire ? 1.45 : b.kind === "raven" ? 1 : 1.05,
    roam: b.roam ?? 0,
    beast: b,
    speed: 90,
    team: b.foe ? "foe" : "none",
  });
}

/** One of your own beasts, as it is in the save. */
export function ownActor(rec: BeastRec, x: number, y: number, seed: number): Actor {
  const k = rec.kind;
  const a = makeActor({
    id: rec.id,
    kind: k === "whelp" ? "whelp" : k === "fry" ? "fry" : k === "raven" ? "raven" : "wolf",
    name: rec.name,
    x,
    y,
    facing: 3,
    coat: rec.coat ?? (k === "hound" ? "brown" : "grey"),
    size: KIND[k].size,
    team: "you",
    rec,
    life: new BeastLife(rec, seed),
    speed: KIND[k].speed,
  });
  syncBeast(a);
  return a;
}

/** Its strength as the save has it now (after it's grown a level). */
export function syncBeast(a: Actor) {
  const rec = a.rec;
  if (!rec) return;
  a.maxHp = maxHpOf(rec);
  a.hp = Math.min(rec.hp, a.maxHp);
  a.power = powerOf(rec);
  a.level = rec.level;
  a.size = KIND[rec.kind].size;
  a.name = rec.name;
}

/** Walk one step along the path (dt seconds); true while still going. */
export function stepAlong(a: Actor, dt: number): boolean {
  const next = a.path[0];
  if (!next) {
    a.moving = false;
    return false;
  }
  const dx = next[0] - a.x;
  const dy = next[1] - a.y;
  const d = Math.hypot(dx, dy);
  const step = a.speed * dt;
  if (d > 0.5) {
    if (a.kind !== "person" || Math.abs(dx) > Math.abs(dy) * 0.7) a.facing = Math.abs(dx) < 0.5 ? a.facing : dx < 0 ? 2 : 3;
    else a.facing = dy < 0 ? 1 : 0;
  }
  if (d <= step) {
    a.x = next[0];
    a.y = next[1];
    a.path.shift();
  } else {
    a.x += (dx / d) * step;
    a.y += (dy / d) * step;
  }
  a.moving = true;
  a.walk = (a.walk + dt * 1.9 * (a.speed / 118)) % 1;
  return true;
}

/** Turn to face a point. */
export function faceTo(a: Actor, x: number, y: number) {
  const dx = x - a.x;
  const dy = y - a.y;
  if (a.kind !== "person" || Math.abs(dx) >= Math.abs(dy) * 0.8) a.facing = dx < 0 ? 2 : 3;
  else a.facing = dy < 0 ? 1 : 0;
}

/** Facing as a side (every animal is drawn side-on): -1 left, 1 right. */
export const dirOf = (a: Actor) => (a.facing === 2 ? -1 : 1);

/** A beast's pose, from what it's doing. */
function wolfPose(a: Actor): WolfPose {
  if (a.fallen || a.down) return "sleep";
  if (a.hurt > 0.05) return "hurt";
  if (a.swing >= 0) return a.swing > 0.25 && a.swing < 0.8 ? "lunge" : "run";
  if (a.moving) return a.speed > 120 ? "run" : "walk";
  const d = a.life?.doing;
  if (d) {
    if (d.kind === "sit" || d.kind === "watch" || d.kind === "scratch") return "sit";
    if (d.kind === "lie" || d.kind === "sleep" || d.kind === "warm") return "sleep";
    if (d.kind === "howl") return "howl";
    if (d.kind === "pounce") return "lunge";
    if (d.kind === "chase" || d.kind === "play") return Math.sin(d.t * 9) > 0 ? "run" : "lunge";
  }
  if (a.sit) return "sit";
  return "walk";
}

/** Draw an actor as it is now. */
export function drawActor(ctx: Ctx, a: Actor, time: number) {
  if (a.alpha <= 0) return;
  ctx.save();
  if (a.alpha < 1) ctx.globalAlpha = a.alpha;
  // A blow: shaken a touch.
  const shake = a.hurt > 0 ? Math.sin(a.hurt * 60) * 2 * Math.min(1, a.hurt * 4) : 0;
  const x = a.x + shake;
  const y = a.y;
  const t = time + a.t;
  if (a.fallen) ctx.filter = "grayscale(0.7) brightness(0.85)";
  if (a.kind === "person" && a.look) {
    const base: Pose = {
      facing: a.facing,
      walk: a.walk,
      moving: a.moving,
      action: a.sit ? "sit" : a.down ? "kneel" : null,
      t: a.down ? 1 : 0,
      time: t,
      ...(a.sit && a.person?.perch ? { perch: a.person.perch } : {}),
    };
    const showArm = a.arm !== "none" && (a.team !== "none" || a.swing >= 0 || a.guard > 0.01 || a.person?.arm);
    const pose = showArm && !a.down && !a.sit ? armed(base, a.arm, a.swing >= 0 ? a.swing : 0, a.colors, a.shield, a.guard) : base;
    drawCharacter(ctx, x, y, a.look, pose);
  } else if (a.kind === "wolf") {
    const dir = dirOf(a);
    const pose = wolfPose(a);
    const lunge = a.swing >= 0 ? Math.sin(Math.min(1, a.swing / 0.7) * Math.PI) * 16 : 0;
    const d = a.life?.doing;
    const hop = d && (d.kind === "chase" || d.kind === "play") && !a.moving ? Math.abs(Math.sin(d.t * 9)) * 5 : d?.kind === "pounce" ? Math.sin((d.t / 0.5) * Math.PI) * 10 : 0;
    drawWolf(ctx, x + dir * lunge, y - hop, { pose, dir, t, step: a.walk, coat: a.coat, size: a.size });
  } else if (a.kind === "whelp") {
    const d = a.life?.doing;
    const asleep = a.fallen || a.down || d?.kind === "sleep" || d?.kind === "warm" || d?.kind === "lie";
    const breathe = a.swing >= 0 ? Math.sin(Math.min(1, a.swing) * Math.PI) : d?.kind === "puff" ? Math.max(0, Math.sin((d.t / d.dur) * Math.PI)) * 0.35 : 0;
    const hop = d && (d.kind === "chase" || d.kind === "play") ? Math.abs(Math.sin(d.t * 7)) * 6 : 0;
    ctx.save();
    if (asleep) {
      ctx.translate(x, y);
      ctx.scale(1.08, 0.78);
      ctx.translate(-x, -y);
    }
    drawWhelp(ctx, x, y - hop, { dir: dirOf(a), t: asleep ? t * 0.25 : t, breathe, size: a.size });
    ctx.restore();
  } else if (a.kind === "fry") {
    if (a.fallen) ctx.globalAlpha *= 0.5;
    drawRiverfry(ctx, x, y, { dir: dirOf(a), t, size: a.size });
  } else if (a.kind === "raven") {
    drawRaven(ctx, x, y, { dir: dirOf(a), t, flying: a.moving, hop: a.moving ? 0 : Math.max(0, Math.sin(t * 3)) * 0.3 });
  }
  ctx.restore();
}

/** How tall an actor stands (for things drawn over its head), and how wide it is to tap. */
export function heightOf(a: Actor): number {
  if (a.kind === "person") return a.sit || a.down ? 50 : 62;
  if (a.kind === "wolf") return 30 * a.size;
  if (a.kind === "whelp") return 46 * a.size;
  if (a.kind === "fry") return 44;
  return 20;
}
export function widthOf(a: Actor): number {
  if (a.kind === "person") return 15;
  if (a.kind === "wolf") return 24 * a.size;
  return 16;
}
