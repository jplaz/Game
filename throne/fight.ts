/*
 * A fight, right where you stand: no other screen. You and your foe square up a few steps apart,
 * your beasts at your side, and it's all in your hands: Strike (quick), Thrust (slow, but it goes
 * through a raised guard), and Guard, held up as their blow comes down (held up just as it lands,
 * it's a Parry: their blade turned, them thrown off balance, and your next blow a riposte). Watch
 * for the "!" over a foe as they draw back to strike. Your wind runs down with every swing and
 * while your guard's up. Your beasts fight on their own (Sic sets one on, now), and a foe can go
 * for them too: a beast that falls is gone for good. Call a hurt one back out of it.
 */
import { clamp } from "../bloom/engine/core";
import { sfx } from "../bloom/audio/audio";
import { steel } from "./sound";
import { faceTo, heightOf, type Actor } from "./actors";
import { trainBeast } from "./pack";
import type { Arm } from "./art/garb";
import type { Game } from "./game";

const TILE = 44;
/** How long before the blow lands a raised guard still counts as a parry (seconds). */
export const PARRY = 0.3;

export type FightResult = "won" | "lost" | "yielded" | "fled";

export type FightOpts = {
  foes: Actor[];
  /** A duel in the yard: blunted steel, and yielding ends it. Nobody dies in a duel. */
  duel?: boolean;
  /** Ser Rodrik's lesson: slower blows, and the bar tells you what to do. */
  lesson?: boolean;
  /** Running away is allowed (not from a duel). */
  flee?: boolean;
};

/** The fight's bar on screen (ui.ts). */
export interface FightView {
  open(f: Fight): void;
  update(f: Fight): void;
  close(): void;
  banner(text: string, sub?: string): void;
}

/** How hard each kind of weapon hits, over your own strength. */
export const ARM_POWER: Record<Arm, number> = { none: -1, dagger: 0, sword: 2, longsword: 3.5, axe: 3, spear: 2.5, hammer: 3.5, staff: 1, bow: 1.5, torch: 1 };

/** A foe's strength for its level. */
export function foeStats(level: number, kind: Actor["kind"]): { hp: number; power: number } {
  const beast = kind !== "person";
  return { hp: Math.round((14 + level * 4.2) * (beast ? 0.8 : 1)), power: (2 + level * 0.62) * (beast ? 0.85 : 1) };
}

/** Your strength for your level and what's in your hand. */
export const myPower = (level: number, arm: Arm) => 3.5 + level * 0.65 + ARM_POWER[arm];
/** XP to your next level. */
export const needXp = (level: number) => 25 + level * 15;

type Swing = {
  kind: NonNullable<Actor["swingKind"]>;
  /** Seconds drawing back, striking through, recovering. */
  w: number;
  s: number;
  r: number;
  t: number;
  /** Who it's meant for. */
  at: Actor | null;
  mult: number;
  landed: boolean;
};

type Brain = { state: "idle" | "guard" | "recover"; t: number; combo: number };

export class Fight {
  readonly me: Actor;
  readonly foes: Actor[];
  /** Your beasts in it (still standing, and not called back). */
  side: number;
  wind = 100;
  /** When your guard went up (for a parry). */
  private guardAt = -9;
  private swings = new Map<Actor, Swing>();
  private brains = new Map<Actor, Brain>();
  /** Your beasts' own timers. */
  private sicCool = 0;
  /** Your next blow is a riposte (after a parry), until then. */
  riposteUntil = -9;
  time = 0;
  over: FightResult | null = null;
  private done: ((r: FightResult) => void) | null = null;
  /** Bandaging: seconds left (you can't guard meanwhile). */
  binding = 0;
  /** What the bar says (Ser Rodrik's lesson, a warning). */
  hint = "";
  /** The foes' blows that have just been parried (for the lesson). */
  parries = 0;
  /** Your beasts that fell in this fight. */
  readonly fallen: Actor[] = [];
  private ended = 0;

  constructor(
    readonly game: Game,
    readonly opts: FightOpts,
    readonly view: FightView,
  ) {
    this.me = game.me;
    this.foes = opts.foes;
    const f0 = this.foes[0]!;
    this.side = f0.x >= this.me.x ? 1 : -1;
  }

  get duel() {
    return !!this.opts.duel;
  }
  /** Your beasts in the fight. */
  get pack(): Actor[] {
    return this.game.actors.filter((a) => a.rec && a.rec.with && !a.fallen && !a.kept);
  }
  get foe(): Actor | undefined {
    return this.foes.find((f) => !f.down && !f.fallen);
  }
  has(a: Actor) {
    return !this.over || this.ended < 1.4 ? a === this.me || this.foes.includes(a) || (!!a.rec && a.rec.with && !a.fallen) : false;
  }
  /** The bandages you have. */
  get bandages() {
    return this.game.save.items.bandage ?? 0;
  }
  get sicReady() {
    return this.sicCool <= 0 && this.pack.length > 0;
  }
  get sicLeft() {
    return clamp(this.sicCool / 8, 0, 1);
  }
  cost(kind: "strike" | "thrust") {
    return kind === "strike" ? 18 : 30;
  }

  /** Square up, and fight it out: resolves when it's over. */
  start(): Promise<FightResult> {
    const g = this.game;
    const me = this.me;
    me.team = "you";
    me.arm = g.save.arm;
    me.shield = g.save.shield;
    me.power = myPower(g.save.level, g.save.arm);
    me.path = [];
    me.guarding = false;
    // Room to fight: the foe on their side of you (or the other, if there's a wall there).
    let side = this.side;
    const free = (x: number, y: number) => g.grid.walkable(Math.floor(x / TILE), Math.floor(y / TILE));
    if (!free(me.x + side * 64, me.y)) side = -side;
    this.side = side;
    this.foes.forEach((f, i) => {
      f.team = "foe";
      f.path = [];
      f.down = false;
      const want: [number, number] = [me.x + side * (64 + i * 34), me.y + (i ? (i % 2 ? 22 : -20) : 0)];
      if (free(want[0], want[1])) f.path = [want];
      f.speed = 120;
      this.brains.set(f, { state: "idle", t: 0.9 + i * 0.6 + Math.random() * 0.4, combo: 0 });
    });
    this.pack.forEach((b, i) => {
      b.life?.stop(b);
      b.cool = 1.2 + i * 0.9 + Math.random();
      const want: [number, number] = [me.x + side * (22 + i * 8), me.y + (i ? -18 : 20)];
      b.path = free(want[0], want[1]) ? [want] : [];
      b.speed = 140;
    });
    faceTo(me, me.x + side, me.y);
    g.frame_on(me.x + side * 32, me.y, 1.35);
    g.fight = this;
    this.view.open(this);
    if (this.opts.lesson) this.hint = "Strike when he's open. When the ! shows, hold Guard. Raise it just as his blow lands to parry.";
    sfx.knock();
    return new Promise((r) => (this.done = r));
  }

  // ---------------------------------------------------------------------------------------------
  // Your moves (from the bar, a tap on the foe, or the keyboard)

  strike(kind: "strike" | "thrust" = "strike") {
    const me = this.me;
    if (this.over || me.swing >= 0 || me.hurt > 0.12 || this.binding > 0) return;
    if (this.wind < this.cost(kind)) {
      this.game.float("Winded", me.x, me.y - heightOf(me) - 16, "#d8d0c0", 12);
      return;
    }
    const foe = this.foe;
    if (!foe) return;
    this.wind -= this.cost(kind);
    me.guarding = false;
    faceTo(me, foe.x, foe.y);
    const sw: Swing = kind === "strike" ? { kind, w: 0.2, s: 0.07, r: 0.22, t: 0, at: foe, mult: 1, landed: false } : { kind, w: 0.42, s: 0.09, r: 0.26, t: 0, at: foe, mult: 1.45, landed: false };
    this.swings.set(me, sw);
    me.swing = 0;
    steel.whoosh();
  }

  guard(on: boolean) {
    const me = this.me;
    if (this.over || this.binding > 0) {
      me.guarding = false;
      return;
    }
    if (on && !me.guarding) {
      if (this.wind < 6) return;
      this.guardAt = this.time;
      // (Lowering your blade to guard: a swing still drawing back is given up.)
      const sw = this.swings.get(me);
      if (sw && !sw.landed && sw.t < sw.w) {
        this.swings.delete(me);
        me.swing = -1;
      }
    }
    me.guarding = on;
  }

  /** Set a beast on (now, and harder). */
  sic() {
    if (this.over || !this.sicReady) return;
    const foe = this.foe;
    if (!foe) return;
    const b = this.pack.filter((p) => !this.swings.has(p)).sort((p, q) => q.hp / q.maxHp - p.hp / p.maxHp)[0];
    if (!b) return;
    this.sicCool = 8;
    this.beastAttack(b, foe, 2);
    this.game.bark(this.me, `${b.name}!`, 1.2);
  }

  bandage() {
    const s = this.game.save;
    if (this.over || this.binding > 0 || !s.items.bandage || this.me.hp >= this.me.maxHp) return;
    s.items.bandage -= 1;
    this.binding = 0.9;
    this.me.guarding = false;
    sfx.rustle();
  }

  /** Call a beast back out of the fight (it keeps behind you, out of harm's way). */
  callBack(b: Actor) {
    if (!b.rec || b.fallen) return;
    b.kept = true;
    this.swings.delete(b);
    b.swing = -1;
    const me = this.me;
    b.path = [[me.x - this.side * 54, me.y + 6]];
    b.speed = 150;
    this.game.emote(b, "♥", "#9cc07a", 1.2);
  }

  giveUp() {
    if (this.over) return;
    if (this.duel) this.finish("yielded");
    else if (this.opts.flee) {
      this.finish("fled");
    }
  }

  // ---------------------------------------------------------------------------------------------

  update(dt: number) {
    const g = this.game;
    const me = this.me;
    this.time += dt;
    if (this.over) {
      this.ended += dt;
      if (this.ended > 1.4 && this.done) {
        const d = this.done;
        this.done = null;
        this.wrapUp();
        d(this.over);
      }
      return;
    }
    // Wind: back while you're not swinging, slower behind a raised guard.
    if (me.guarding) {
      this.wind -= dt * 7;
      if (this.wind <= 0) {
        this.wind = 0;
        me.guarding = false;
        me.stagger = 0.6;
        g.float("Guard broken!", me.x, me.y - heightOf(me) - 14, "#e9c27a", 13);
      }
    } else if (me.swing < 0) this.wind = Math.min(100, this.wind + dt * 24);
    this.sicCool = Math.max(0, this.sicCool - dt);
    if (this.binding > 0) {
      this.binding -= dt;
      if (this.binding <= 0) {
        const heal = 12 + g.save.level;
        me.hp = Math.min(me.maxHp, me.hp + heal);
        g.float(`+${heal}`, me.x, me.y - heightOf(me) - 12, "#9cc07a");
        g.burst("sparkle", me.x, me.y - 30, 6, { color: "#cfe7b0", gravity: 0, up: 20 });
      }
    }

    // Everyone's swings.
    for (const [a, sw] of [...this.swings]) {
      sw.t += dt;
      const total = sw.w + sw.s + sw.r;
      a.swing = sw.t < sw.w ? (sw.t / sw.w) * 0.45 : sw.t < sw.w + sw.s ? 0.45 + ((sw.t - sw.w) / sw.s) * 0.17 : 0.62 + ((sw.t - sw.w - sw.s) / sw.r) * 0.38;
      a.swingKind = sw.kind;
      if (!sw.landed && sw.t >= sw.w + sw.s) {
        sw.landed = true;
        this.land(a, sw);
      }
      if (sw.t >= total) {
        this.swings.delete(a);
        a.swing = -1;
        a.swingKind = null;
      }
    }

    // The foes.
    for (const f of this.foes) {
      if (f.down || f.fallen) continue;
      if (f.burn > 0) {
        const was = Math.floor(f.burn * 2);
        f.burn = Math.max(0, f.burn - dt);
        if (Math.floor(f.burn * 2) < was) this.damage(f, 1, "#ffb35a", false);
        if (Math.random() < dt * 14) g.burst("mote", f.x + (Math.random() - 0.5) * 16, f.y - 20 - Math.random() * 20, 1, { color: "#ffb35a", spread: 14, up: 30, gravity: -40, life: 0.7, size: 2.5 });
      }
      if (this.swings.has(f) || f.path.length) continue;
      const b = this.brains.get(f)!;
      if (f.stagger > 0) {
        f.guarding = false;
        continue;
      }
      b.t -= dt;
      if (b.state === "guard") {
        f.guarding = true;
        if (b.t <= 0) {
          f.guarding = false;
          b.state = "idle";
          b.t = 0.3 + Math.random() * 0.4;
        }
        continue;
      }
      if (b.t > 0) continue;
      // What next: draw back to strike (mostly), or put a guard up.
      const lvl = f.level;
      if (f.kind === "person" && Math.random() < (this.opts.lesson ? 0.12 : 0.22 + Math.min(0.12, lvl * 0.008)) && b.combo === 0) {
        b.state = "guard";
        b.t = 0.8 + Math.random() * 0.7;
        continue;
      }
      const target = this.targetFor(f);
      if (!target) continue;
      faceTo(f, target.x, target.y);
      const wind = this.opts.lesson ? 0.95 : f.kind === "wolf" ? Math.max(0.34, 0.58 - lvl * 0.012) : Math.max(0.36, 0.66 - lvl * 0.018);
      this.swings.set(f, { kind: f.kind === "wolf" ? "bite" : "strike", w: b.combo ? 0.3 : wind, s: 0.09, r: 0.3, t: 0, at: target, mult: 1, landed: false });
      f.swing = 0;
      g.emote(f, "!", "#b0402c", wind + 0.25);
      steel.tell();
      if (f.kind === "wolf") steel.growl();
      // A second blow straight after, now and then (the best of them).
      b.combo = b.combo ? 0 : lvl >= 10 && Math.random() < 0.35 ? 1 : 0;
      b.state = "recover";
      b.t = b.combo ? 0.05 : (this.opts.lesson ? 1.6 : Math.max(0.55, 1.5 - lvl * 0.05)) + Math.random() * 0.6;
    }

    // Your beasts, on their own.
    for (const b of this.pack) {
      if (b.path.length || this.swings.has(b) || b.hurt > 0.1) continue;
      b.cool -= dt;
      const foe = this.foe;
      if (b.cool <= 0 && foe) this.beastAttack(b, foe, 1);
    }

    // Over?
    if (!this.foe) this.finish("won");
    else if (me.hp <= 0) this.finish("lost");
    this.view.update(this);
  }

  /** Who a foe goes for: you, mostly; now and then one of your beasts (never in a duel). */
  private targetFor(f: Actor): Actor | null {
    const pack = this.pack;
    if (!this.duel && pack.length && Math.random() < (f.kind === "wolf" ? 0.35 : 0.22)) return pack[Math.floor(Math.random() * pack.length)]!;
    return this.me;
  }

  private beastAttack(b: Actor, foe: Actor, mult: number) {
    const k = b.kind;
    const kind = k === "whelp" ? "breath" : k === "fry" ? "splash" : k === "raven" ? "peck" : "bite";
    faceTo(b, foe.x, foe.y);
    this.swings.set(b, { kind, w: 0.28, s: 0.1, r: 0.3, t: 0, at: foe, mult, landed: false });
    b.swing = 0;
    const way = b.rec?.way;
    b.cool = (way === "hunter" ? 2 : way === "playful" ? 2.4 : 2.8) + Math.random() * 1.2;
    if (kind === "bite") steel.growl();
    if (kind === "breath") steel.breath();
  }

  /** A blow lands (or doesn't). */
  private land(a: Actor, sw: Swing) {
    const g = this.game;
    const t = sw.at;
    if (!t || t.down || t.fallen || (t.kept && a.team === "foe")) return;
    const me = this.me;
    const top = t.y - heightOf(t);
    // A sentinel beast steps in front of a blow meant for you.
    let target = t;
    if (t === me && a.team === "foe" && !this.duel) {
      const guard = this.pack.find((b) => b.rec?.way === "sentinel" && b.hp > b.maxHp * 0.3 && Math.random() < 0.3);
      if (guard) {
        target = guard;
        g.float(`${guard.name} takes it!`, guard.x, guard.y - heightOf(guard) - 18, "#e9d7a7", 12);
      }
    }
    if (a.team === "foe") {
      // Their blow, at you (or yours).
      if (target === me && me.guarding) {
        if (this.time - this.guardAt <= PARRY) {
          // A parry: their blade turned aside, and them thrown off balance.
          a.stagger = 1.15;
          a.hurt = 0.2;
          this.parries++;
          this.riposteUntil = this.time + 1.2;
          steel.parry();
          g.flash("255,250,230", 0.3);
          g.shake(4, 0.15);
          g.burst("sparkle", (a.x + me.x) / 2, me.y - 40, 10, { color: "#ffe9a8", gravity: 60, spread: 90 });
          g.float("Parried!", me.x, top - 14, "#ffe39a", 17);
          this.wind = Math.min(100, this.wind + 20);
          if (this.opts.lesson && this.parries === 1) this.hint = "That's it! Now strike while he's off balance: a riposte hits twice as hard.";
          return;
        }
        // Blocked: a little of it gets through, and it costs you wind.
        steel.clang(0.8);
        g.burst("sparkle", (a.x + me.x) / 2, me.y - 36, 5, { color: "#fff1c8", gravity: 80 });
        this.wind = Math.max(0, this.wind - 12);
        this.damage(me, a.power * 0.18 * (this.duel ? 0.75 : 1), "#e8d7b5", true);
        g.float("Blocked", me.x, top - 14, "#e8dcc4", 12);
        if (this.opts.lesson && this.parries === 0) this.hint = "Blocked. Raise your guard a moment later, just as his blow lands, and you'll parry it.";
        return;
      }
      const dmg = a.power * (0.85 + Math.random() * 0.3) * (this.duel ? 0.75 : 1) * (target === me ? 1 : 0.9);
      // A blow interrupts a swing still drawing back.
      const mine = this.swings.get(target);
      if (mine && !mine.landed && mine.t < mine.w + mine.s * 0.5) {
        this.swings.delete(target);
        target.swing = -1;
      }
      a.kind === "wolf" ? steel.hit(0.8) : steel.hit(1);
      g.shake(target === me ? 7 : 4, 0.2);
      if (target === me) g.flash("170,40,30", 0.22);
      this.damage(target, dmg, "#ff8f7a", true);
      g.burst("drop", target.x, target.y - 30, 4, { color: "#8f2a22", gravity: 260, spread: 50, up: 30, size: 2 });
      if (target.rec && target.hp > 0 && target.hp < target.maxHp * 0.35) {
        g.emote(target, "!", "#c0533e", 1.6);
        this.hint = `${target.name} is hurt. Call it back, or it may not get up again.`;
      }
      return;
    }
    // Yours, at a foe.
    const foe = target;
    if (a === me) {
      const riposte = this.time <= this.riposteUntil || foe.stagger > 0;
      if (foe.guarding && !riposte) {
        if (sw.kind === "thrust") {
          foe.guarding = false;
          const b = this.brains.get(foe);
          if (b) {
            b.state = "idle";
            b.t = 0.6;
          }
          foe.stagger = 0.5;
          steel.clang(1);
          g.float("Through the guard!", foe.x, foe.y - heightOf(foe) - 16, "#ffe39a", 13);
          this.damage(foe, me.power * sw.mult * 0.8, "#fff6e0", true);
          return;
        }
        steel.clang(0.9);
        g.burst("sparkle", (foe.x + me.x) / 2, foe.y - 38, 5, { color: "#fff1c8", gravity: 80 });
        this.damage(foe, me.power * 0.2, "#e8dcc4", true);
        g.float("Guarded", foe.x, foe.y - heightOf(foe) - 16, "#e8dcc4", 12);
        return;
      }
      const mult = sw.mult * (riposte ? 2 : 1) * (0.88 + Math.random() * 0.24);
      if (riposte) {
        this.riposteUntil = -9;
        g.float("Riposte!", foe.x, foe.y - heightOf(foe) - 30, "#ffd36a", 16);
        g.flash("255,240,200", 0.22);
      }
      const mine = this.swings.get(foe);
      if (mine && !mine.landed && mine.t < mine.w) {
        this.swings.delete(foe);
        foe.swing = -1;
        foe.emote = null;
      }
      steel.hit(riposte ? 1.3 : 1);
      g.shake(riposte ? 8 : 4, riposte ? 0.25 : 0.15);
      this.damage(foe, me.power * mult, riposte ? "#ffd36a" : "#fff6e0", true);
      g.burst("drop", foe.x, foe.y - 32, riposte ? 6 : 3, { color: "#8f2a22", gravity: 260, spread: 50, up: 30, size: 2 });
      return;
    }
    // One of your beasts.
    const pw = a.power * sw.mult;
    if (sw.kind === "breath") {
      for (let i = 0; i < 12; i++) g.burst("mote", a.x + (foe.x - a.x) * (i / 12), a.y - 24, 1, { color: i % 2 ? "#ffb347" : "#ff7a2a", gravity: -30, spread: 16, up: 10, life: 0.6, size: 2.4 });
      foe.burn = Math.max(foe.burn, 2.5);
      this.damage(foe, pw, "#ffb35a", true);
    } else if (sw.kind === "splash") {
      g.burst("drop", foe.x, foe.y - 30, 8, { color: "#9cc9e6", gravity: 200, spread: 70 });
      this.damage(foe, pw, "#bfe2f4", true);
      const heal = 2 + Math.round(a.level * 0.5) * sw.mult;
      me.hp = Math.min(me.maxHp, me.hp + heal);
      g.float(`+${heal}`, me.x, me.y - heightOf(me) - 12, "#9cc07a", 13);
      steel.splash();
    } else {
      steel.hit(0.7);
      this.damage(foe, pw, "#fff6e0", true);
      // A bite makes a foe flinch: a blow it was drawing back is lost.
      const theirs = this.swings.get(foe);
      if (theirs && !theirs.landed && theirs.t < theirs.w * 0.8) {
        this.swings.delete(foe);
        foe.swing = -1;
        foe.emote = null;
        g.float("Flinches!", foe.x, foe.y - heightOf(foe) - 28, "#e9d7a7", 12);
      }
    }
    if (sw.mult > 1) g.shake(6, 0.2);
  }

  private damage(a: Actor, amount: number, color: string, show: boolean) {
    const g = this.game;
    const n = Math.max(1, Math.round(amount));
    a.hp = Math.max(0, a.hp - n);
    a.hurt = 0.25;
    if (show) g.float(`-${n}`, a.x + (Math.random() - 0.5) * 10, a.y - heightOf(a) - 6, color, n >= 10 ? 19 : 15);
    if (a.rec) a.rec.hp = a.hp;
    if (a.hp > 0) return;
    if (a === this.me) return;
    if (a.rec) {
      // One of yours, fallen.
      a.fallen = true;
      a.swing = -1;
      this.swings.delete(a);
      this.fallen.push(a);
      g.float(`${a.name} falls`, a.x, a.y - 40, "#d8c3b0", 14);
      steel.defeat();
      return;
    }
    a.down = true;
    a.guarding = false;
    a.swing = -1;
    a.emote = null;
    this.swings.delete(a);
  }

  private finish(r: FightResult) {
    if (this.over) return;
    this.over = r;
    this.ended = 0;
    const g = this.game;
    const me = this.me;
    me.guarding = false;
    for (const f of this.foes) {
      f.guarding = false;
      f.emote = null;
    }
    this.swings.clear();
    for (const a of [me, ...this.foes, ...this.pack]) a.swing = -1;
    if (r === "won") {
      steel.victory();
      this.view.banner(this.duel ? "Well fought" : "Victory");
    } else if (r === "lost") {
      me.down = true;
      steel.defeat();
      this.view.banner("Beaten", this.duel ? "The duel is lost." : "");
    } else if (r === "yielded") {
      this.view.banner("You yield");
    } else {
      this.view.banner("You run for it");
    }
  }

  /** Over: xp and levels, what's kept of your beasts, the view back to normal. */
  private wrapUp() {
    const g = this.game;
    const s = g.save;
    const me = this.me;
    this.view.close();
    g.fight = null;
    g.frame_on(null);
    me.down = false;
    if (this.over === "won") {
      const xp = this.foes.reduce((n, f) => n + f.level * 9 + 10, 0) + (this.opts.lesson ? 10 : 0);
      s.xp += xp;
      let up = false;
      while (s.xp >= needXp(s.level)) {
        s.xp -= needXp(s.level);
        s.level += 1;
        s.maxHp += 5;
        up = true;
      }
      g.float(`+${xp} xp`, me.x, me.y - 80, "#e9d7a7", 13);
      if (up) {
        s.hp = s.maxHp;
        steel.level();
        g.float(`Level ${s.level}!`, me.x, me.y - 98, "#ffd36a", 18);
        g.burst("sparkle", me.x, me.y - 30, 14, { color: "#ffe9a8", gravity: 0, up: 30 });
      }
      for (const b of this.pack) {
        if (!b.rec) continue;
        b.rec.bond = Math.min(100, b.rec.bond + 4);
        const { up: bup, grew } = trainBeast(b.rec, Math.round(xp * 0.8));
        if (grew) g.float(`${b.name} is grown!`, b.x, b.y - 50, "#ffd36a", 15);
        else if (bup) g.float(`${b.name}: level ${b.rec.level}`, b.x, b.y - 50, "#e9d7a7", 13);
      }
    }
    s.hp = Math.max(1, Math.round(this.over === "lost" ? Math.max(1, s.maxHp * 0.25) : me.hp));
    for (const b of this.game.actors) if (b.rec) b.kept = false;
    // A beast that fell is gone.
    for (const b of this.fallen) {
      if (!b.rec) continue;
      b.rec.alive = false;
      b.rec.with = false;
      b.rec.hp = 0;
      b.rec.fell = { place: g.place.id, to: this.foes[0]?.name ?? "a foe", day: s.day };
    }
    g.syncMe();
  }
}
