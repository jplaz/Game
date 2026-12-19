/*
 * Your beasts, in the way of Bloom's cats (each with its own nature, getting up to its own
 * things about the place): a direwolf pup that sits at your heel, a dragon whelp that finds the
 * warmest spot by any fire, a trout in its globe of river water. One you bring along comes at
 * your side and fights beside you; one you ask to stay keeps to where you left it. And a beast
 * that falls in a fight is gone: there is no bringing it back.
 */
import { between, findPath, pick, rng, smoothPath, type Grid } from "../bloom/engine/core";
import type { Coat } from "./art/beasts";

const TILE = 44;

export type BeastKind = "pup" | "direwolf" | "hound" | "whelp" | "fry" | "raven";

/** Each beast's nature (as Bloom's cats each have their own ways). */
export const WAYS = ["loyal", "hunter", "sentinel", "wanderer", "playful", "fireside"] as const;
export type Way = (typeof WAYS)[number];
export const WAY: Record<Way, { name: string; note: string }> = {
  loyal: { name: "Loyal", note: "Never far from you. Sits at your heel, and lies down when you stop." },
  hunter: { name: "Hunter", note: "Stalks anything that moves and pounces on it. Strikes first in a fight." },
  sentinel: { name: "Sentinel", note: "Sits up and keeps watch. Howls at night. Gets between you and a blow." },
  wanderer: { name: "Wanderer", note: "Off around the whole place, nose into everything, then back again." },
  playful: { name: "Playful", note: "Chases snowflakes, sparks and its own tail. Bounces into a fight." },
  fireside: { name: "Fireside", note: "Finds the warmest spot by any fire and curls up in it." },
};

/** One of your beasts, as the save keeps it. */
export type BeastRec = {
  id: string;
  kind: BeastKind;
  name: string;
  coat?: Coat;
  way: Way;
  level: number;
  xp: number;
  hp: number;
  /** Alive. A beast that fell in a fight stays fallen. */
  alive: boolean;
  /** Where it fell, and to whom (for its cairn). */
  fell?: { place: string; to: string; day: number };
  /** Coming along with you (else it stays at `home`, about `at`). */
  with: boolean;
  home: string;
  at?: [number, number];
  /** How close you are (0..100): grows with a scratch behind the ears, and with every fight won together. */
  bond: number;
};

export const KIND: Record<BeastKind, { name: string; hp: number; grow: number; power: number; speed: number; size: number }> = {
  pup: { name: "Direwolf pup", hp: 18, grow: 3, power: 3, speed: 150, size: 0.82 },
  direwolf: { name: "Direwolf", hp: 34, grow: 4, power: 5, speed: 160, size: 1.4 },
  hound: { name: "Hound", hp: 20, grow: 3, power: 3, speed: 150, size: 0.95 },
  whelp: { name: "Dragon whelp", hp: 14, grow: 2.5, power: 4.5, speed: 120, size: 0.9 },
  fry: { name: "Riverfry", hp: 16, grow: 2.5, power: 2, speed: 110, size: 1 },
  raven: { name: "Raven", hp: 8, grow: 1.5, power: 1.5, speed: 160, size: 1 },
};

export const maxHpOf = (b: BeastRec) => Math.round(KIND[b.kind].hp + (b.level - 1) * KIND[b.kind].grow);
export const powerOf = (b: BeastRec) => (KIND[b.kind].power + (b.level - 1) * 0.55) * (1 + b.bond / 500);
/** XP to the next level. */
export const needOf = (level: number) => 20 + level * 14;
/** A direwolf pup grows into a direwolf at this level. */
export const GROWS_AT = 8;

let made = 0;
export function newBeast(kind: BeastKind, name: string, home: string, o: Partial<BeastRec> = {}): BeastRec {
  made++;
  const b: BeastRec = {
    id: `beast-${Date.now().toString(36)}-${made}`,
    kind,
    name,
    way: kind === "whelp" ? "fireside" : kind === "fry" ? "wanderer" : "loyal",
    level: 1,
    xp: 0,
    hp: 1,
    alive: true,
    with: true,
    home,
    bond: 20,
    ...o,
  };
  b.hp = maxHpOf(b);
  return b;
}

/** Give a beast xp; true if it went up a level (and grew, for a pup old enough). */
export function trainBeast(b: BeastRec, xp: number): { up: boolean; grew: boolean } {
  b.xp += xp;
  let up = false;
  let grew = false;
  while (b.xp >= needOf(b.level)) {
    b.xp -= needOf(b.level);
    b.level += 1;
    up = true;
    if (b.kind === "pup" && b.level >= GROWS_AT) {
      b.kind = "direwolf";
      grew = true;
    }
  }
  if (up) b.hp = maxHpOf(b);
  return { up, grew };
}

/** A body the life below moves about (an Actor). */
export type Body = { x: number; y: number; facing: 0 | 1 | 2 | 3; moving: boolean; path: [number, number][]; speed: number };

/** What it's up to. */
export type Doing = {
  kind: "sit" | "lie" | "sleep" | "sniff" | "scratch" | "shake" | "howl" | "watch" | "stalk" | "pounce" | "chase" | "play" | "warm" | "puff";
  t: number;
  dur: number;
};

/** What the place offers it. */
export type Around = {
  grid: Grid;
  /** You, if you're here. */
  you: { x: number; y: number; still: boolean } | null;
  /** Fires to curl up by (world units). */
  fires: readonly (readonly [number, number])[];
  /** Snow falling (for chasing flakes). */
  snow: boolean;
  night: boolean;
  indoors: boolean;
  /** Where the others are lying (so two don't take one spot). */
  taken: readonly (readonly [number, number])[];
};

const DUR: Record<Doing["kind"], [number, number]> = {
  sit: [3, 7],
  lie: [5, 11],
  sleep: [10, 22],
  sniff: [1.6, 3.2],
  scratch: [1.2, 2],
  shake: [0.8, 1.1],
  howl: [2.4, 3.2],
  watch: [4, 9],
  stalk: [1.4, 2.4],
  pounce: [0.5, 0.5],
  chase: [2.2, 4],
  play: [1.6, 2.8],
  warm: [12, 26],
  puff: [1.4, 2],
};

/**
 * One of your beasts being itself: what it's doing now, where it's off to, and the little things
 * it does along the way (a howl, a puff of snow where it pounced) for the game to show.
 */
export class BeastLife {
  doing: Doing | null = null;
  private next: Doing | null = null;
  private wait: number;
  private readonly r: () => number;
  /** Something it did just now, for the game to show once (a puff of snow where it landed). */
  puff: [number, number] | null = null;
  /** A sound it made just now, for the game to play once. */
  sound: "howl" | "yip" | "snort" | null = null;
  /** Where it was asked to stay (it keeps within a few steps of here). */
  tether: [number, number] | null = null;
  constructor(
    public rec: BeastRec,
    seed: number,
  ) {
    this.r = rng(seed);
    this.wait = between(this.r, 0.3, 3);
  }

  /** Stop whatever it's doing (you're calling it, or a fight's begun). */
  stop(b: Body) {
    this.doing = null;
    this.next = null;
    b.path = [];
    b.moving = false;
  }

  /** It's coming with you: where it trots to (behind you along your way), at `gap` world units. */
  heel(b: Body, trail: readonly (readonly [number, number])[], gap: number, a: Around, dt: number) {
    const you = a.you;
    if (!you) return;
    // Along the way you came, `gap` behind you.
    let left = gap;
    let at: readonly [number, number] = [you.x, you.y];
    for (let i = trail.length - 1; i > 0; i--) {
      const p = trail[i]!;
      const q = trail[i - 1]!;
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d >= left) {
        const k = left / (d || 1);
        at = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        left = 0;
        break;
      }
      left -= d;
      at = q;
    }
    const d = Math.hypot(at[0] - b.x, at[1] - b.y);
    const far = Math.hypot(you.x - b.x, you.y - b.y);
    // Too far behind (round a corner, through a door): it catches up the way you went.
    if (far > TILE * 9) {
      b.x = at[0];
      b.y = at[1];
      b.path = [];
    }
    if (!you.still || d > TILE * 1.6) {
      if (this.doing && this.doing.kind !== "chase") this.doing = null;
      if (d > 6) {
        b.path = [[at[0], at[1]]];
        b.speed = d > TILE * 2.5 ? KIND[this.rec.kind].speed * 1.25 : Math.max(70, KIND[this.rec.kind].speed * (d > TILE ? 1 : 0.6));
      }
      this.wait = between(this.r, 0.4, 1.4);
      return;
    }
    // You've stopped: it settles near you in its own way.
    if (this.doing || b.path.length) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.choose(b, a, [you.x, you.y], this.rec.way === "wanderer" ? TILE * 4 : TILE * 1.8);
  }

  /** Living where it was asked to stay (or wherever it is, with you away). */
  stay(b: Body, a: Around, dt: number) {
    if (this.doing || b.path.length) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const home = this.tether ?? [b.x, b.y];
    this.choose(b, a, home, this.rec.way === "wanderer" ? TILE * 6 : TILE * 3);
  }

  /** What it does next, in its own way. */
  private choose(b: Body, a: Around, home: readonly [number, number], reach: number) {
    const r = this.r;
    const way = this.rec.way;
    const kind = this.rec.kind;
    const wolf = kind === "pup" || kind === "direwolf" || kind === "hound";
    const options: [number, () => void][] = [];
    const add = (w: number, f: () => void) => w > 0 && options.push([w, f]);
    const here = (k: Doing["kind"]) => () => this.begin(k);
    const goDo = (to: readonly [number, number], k: Doing["kind"]) => () => {
      if (this.walkTo(b, a.grid, to)) this.next = make(k, r);
      else this.begin(k);
    };
    const spot = (d: number) => openSpot(a, home, d, r);

    add(3, here("sit"));
    add(way === "loyal" ? 4 : 2, here("lie"));
    add(2, here("sniff"));
    if (wolf) add(1, here("scratch"));
    if (wolf && a.snow) add(1, here("shake"));
    if (wolf && (a.night || way === "sentinel")) add(way === "sentinel" ? 2 : 1, here("howl"));
    if (way === "sentinel") add(4, here("watch"));
    if (kind === "whelp") add(2, here("puff"));
    if (!a.indoors && a.snow && (way === "playful" || way === "hunter")) add(4, here("chase"));
    if (way === "playful") add(3, here("play"));
    if (way === "hunter") {
      const to = spot(TILE * 2.5);
      if (to) add(4, goDo(to, "stalk"));
    }
    // Off somewhere about the place (a wanderer goes all over).
    const roam = spot(reach);
    if (roam) add(way === "wanderer" ? 7 : 3, goDo(roam, r() < 0.5 ? "sniff" : "sit"));
    // Curled up by a fire.
    const fire = a.fires
      .map((f) => [f[0] + between(r, -26, 26), f[1] + between(r, 30, 48)] as const)
      .filter((f) => Math.hypot(f[0] - home[0], f[1] - home[1]) < TILE * 10 && a.grid.walkable(Math.floor(f[0] / TILE), Math.floor(f[1] / TILE)))
      .sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.y) - Math.hypot(q[0] - b.x, q[1] - b.y))[0];
    if (fire) add(way === "fireside" ? 10 : 1, goDo(fire, "warm"));
    if (way === "fireside" || a.night) add(2, here("sleep"));

    let total = options.reduce((s, o) => s + o[0], 0);
    let roll = r() * total;
    for (const [w, f] of options) {
      roll -= w;
      if (roll <= 0) {
        f();
        return;
      }
    }
    total = 0;
    this.begin("sit");
  }

  private begin(k: Doing["kind"]) {
    this.doing = make(k, this.r);
    if (k === "howl") this.sound = "howl";
    if (k === "puff") this.sound = "snort";
  }

  private walkTo(b: Body, grid: Grid, to: readonly [number, number]): boolean {
    const from = [Math.floor(b.x / TILE), Math.floor(b.y / TILE)] as const;
    const goal = [Math.floor(to[0] / TILE), Math.floor(to[1] / TILE)] as const;
    if (!grid.walkable(goal[0], goal[1])) return false;
    const path = findPath(grid, from, goal, 1500);
    if (!path) return false;
    const pts = smoothPath(grid, path).map(([x, y]) => [(x + 0.5) * TILE, (y + 0.5) * TILE] as [number, number]);
    pts.shift();
    if (pts.length) pts[pts.length - 1] = [to[0], to[1]];
    else pts.push([to[0], to[1]]);
    b.path = pts;
    b.speed = KIND[this.rec.kind].speed * 0.55;
    return true;
  }

  /** A step of its life (dt seconds): what it's doing runs its course; arrived, it starts the next thing. */
  step(b: Body, dt: number) {
    if (!b.path.length && this.next) {
      this.doing = this.next;
      this.next = null;
      if (this.doing.kind === "howl") this.sound = "howl";
    }
    const d = this.doing;
    if (!d) return;
    d.t += dt;
    if (d.kind === "stalk" && d.t >= d.dur) {
      // And the pounce.
      this.doing = { kind: "pounce", t: 0, dur: 0.5 };
      this.sound = "yip";
      return;
    }
    if (d.kind === "pounce" && d.t >= d.dur) {
      this.puff = [b.x + (b.facing === 2 ? -16 : 16), b.y];
    }
    if (d.t >= d.dur) {
      this.doing = null;
      this.wait = between(this.r, 0.8, 3.5);
    }
  }
}

const make = (k: Doing["kind"], r: () => number): Doing => ({ kind: k, t: 0, dur: between(r, DUR[k][0], DUR[k][1]) });

/** Somewhere open within `d` of a point, not taken by another beast. */
function openSpot(a: Around, home: readonly [number, number], d: number, r: () => number): [number, number] | null {
  for (let i = 0; i < 12; i++) {
    const ang = r() * Math.PI * 2;
    const k = 0.35 + 0.65 * r();
    const x = home[0] + Math.cos(ang) * d * k;
    const y = home[1] + Math.sin(ang) * d * k * 0.8;
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (!a.grid.walkable(tx, ty)) continue;
    if (a.taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < 30)) continue;
    return [x, y];
  }
  return null;
}

/** A name to offer for a new beast of this kind. */
export function suggestName(kind: BeastKind, r: () => number = Math.random): string {
  const names: Record<BeastKind, readonly string[]> = {
    pup: ["Frost", "Ash", "Smoke", "Thistle", "Sleet", "Bramble", "Rime", "Hollow"],
    direwolf: ["Frost", "Ash", "Smoke", "Thistle", "Sleet", "Rime"],
    hound: ["Bran", "Tansy", "Rook", "Moss"],
    whelp: ["Ember", "Cinder", "Spark", "Soot", "Tinder", "Flint"],
    fry: ["Ripple", "Brook", "Pebble", "Silt", "Eddy", "Reed"],
    raven: ["Quill", "Rook", "Inkwing", "Sable"],
  };
  return pick(r, names[kind]);
}
