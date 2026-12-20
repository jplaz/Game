/*
 * What every part of the tale uses: lines that go round, a bout in the yard, a holder of one
 * of the nine sigils and the trial they set, foes who run off, and the realm's people.
 */
import { lookIs } from "../../bloom/art/character";
import type { Actor } from "../actors";
import type { Arm } from "../art/garb";
import type { Save } from "../save";
import type { Scene, Story } from "../story";

/** The next of someone's lines (they go round). */
export function turn(st: Story, key: string, lines: readonly string[]) {
  const n = Number(st.get(`n:${key}`) ?? 0);
  st.set(`n:${key}`, n + 1);
  return lines[n % lines.length]!;
}
export const lad = (st: Story) => (lookIs(st.s.look) === "man" ? "lad" : "lass");
export const living = (s: Save) => s.beasts.filter((b) => b.alive);

/** Off they go (bandits who've had enough): away, and gone. */
export function leave(st: Story, list: readonly Actor[], run = true) {
  const g = st.game;
  for (const a of list) {
    a.team = "none";
    a.down = false;
    if (run) {
      const tx = Math.floor(a.x / 44) + (a.x < g.me.x ? -7 : 7);
      const ty = Math.floor(a.y / 44) + 3;
      g.walkTo(a, tx, ty);
    }
    const fade = () => {
      a.alpha -= 0.025;
      if (a.alpha > 0) requestAnimationFrame(fade);
      else g.actors = g.actors.filter((x) => x !== a);
    };
    setTimeout(fade, run ? 900 : 300);
  }
}

/** A bout in the yard: anyone who'll cross blades with you for the practice of it. */
export function bout(o: { key: string; level: number; arm: Arm; shield?: boolean; hello: string; again: string; win: string; lose: string; gold?: number; need?: (st: Story) => string | null }): Scene {
  return async (st, a) => {
    if (!a) return;
    const won = st.has(`won:${o.key}`);
    const not = o.need?.(st);
    if (not) {
      await st.say(a, not);
      return;
    }
    await st.say(a, won ? o.again : o.hello);
    const c = await st.choose(["A bout, then", "Another time"]);
    if (c === 1) return;
    const r = await st.duel(a, o.level, { arm: o.arm, shield: o.shield });
    if (r === "won") {
      await st.say(a, o.win);
      if (!won) {
        st.set(`won:${o.key}`);
        if (o.gold) st.gold(o.gold);
      }
    } else if (r === "lost") await st.say(a, o.lose);
    else await st.say(a, "Had enough? Fair. Come back with your wind.");
  };
}

/** Whether you hold a sigil. */
export const holds = (s: Save, id: string) => s.sigils.includes(id);

/**
 * One of the nine: they hear you out, set their trial (a word, a deed, a duel), and give the
 * sigil to whoever comes through it. Their friends may fight beside them (a direwolf, a sworn
 * sword), and are themselves again after.
 */
export function holder(o: {
  sigil: string;
  house: string;
  level: number;
  arm: Arm;
  shield?: boolean;
  /** Something to do first ("Come back when..."): a line to say, or null to go on. */
  need?: (st: Story) => string | null;
  /** The first time you meet (said in order). */
  hello: readonly string[];
  /** Before the trial, each time. */
  ready: string;
  /** A test before steel (a question, a judgment): false puts the duel off. */
  test?: (st: Story, a: Actor) => Promise<boolean>;
  win: readonly string[];
  lose: string;
  /** Once you hold their sigil (they go round). */
  after: readonly string[];
  gold?: number;
  /** Who fights beside them, and how hard. */
  with?: readonly { id: string; level: number; arm?: Arm; shield?: boolean }[];
  /** After the win: anything else (flags, gifts). */
  then?: (st: Story, a: Actor) => Promise<void> | void;
}): Scene {
  return async (st, a) => {
    if (!a) return;
    if (holds(st.s, o.sigil)) {
      await st.say(a, turn(st, `after:${o.sigil}`, o.after));
      return;
    }
    const not = o.need?.(st);
    if (not) {
      await st.say(a, not);
      return;
    }
    if (!st.has(`met:${o.sigil}`)) {
      for (const line of o.hello) await st.say(a, line);
      st.set(`met:${o.sigil}`);
    }
    if (o.test && !(await o.test(st, a))) return;
    await st.say(a, o.ready);
    const c = await st.choose(["I'm ready", "Not yet"]);
    if (c === 1) {
      await st.say(a, "Then go and get ready. I will be here.");
      return;
    }
    st.arm_foe(a, o.level, o.arm, o.shield);
    const foes = [a];
    for (const w of o.with ?? []) {
      const f = st.actor(w.id);
      if (!f) continue;
      st.arm_foe(f, w.level, w.arm, w.shield);
      foes.push(f);
    }
    const r = await st.fight(foes, { duel: true });
    for (const f of foes) {
      f.team = "none";
      f.down = false;
      f.hp = f.maxHp;
    }
    if (r === "won") {
      for (const line of o.win) await st.say(a, line);
      st.sigil(o.sigil);
      if (o.gold) st.gold(o.gold);
      st.standing(o.house, 10);
      await o.then?.(st, a);
    } else if (r === "lost") await st.say(a, o.lose);
    else await st.say(a, "Yielded? Then you are not ready. Come back when you are.");
  };
}

/** Walk someone on, from off to one side, to stand beside you. */
export async function walkOn(st: Story, a: Actor, tx: number, ty: number) {
  await st.walk(a, tx, ty);
  st.face(a, st.game.me);
}
