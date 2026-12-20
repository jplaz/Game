/*
 * The story: scenes written as plain little scripts (scenes.ts) that say things, ask you to
 * choose, walk people about, set flags, give and take, and start fights. Here is what they're
 * written with, and what happens when you tap someone, a door, one of your beasts, or the menu.
 */
import { sfx } from "../bloom/audio/audio";
import type { Exit } from "../bloom/content/areas/types";
import { faceTo, heightOf, ownActor, personActor, syncBeast, type Actor } from "./actors";
import { Fight, foeStats, myPower, type FightOpts, type FightResult } from "./fight";
import { drawSigil, type Arm, type Sigil } from "./art/garb";
import type { Game, Hooks } from "./game";
import { KIND, WAY, WAYS, maxHpOf, newBeast, suggestName, type BeastKind, type BeastRec, type Way } from "./pack";
import type { Person, Piece, Place } from "./place";
import { clearSave, storeSave, type Save } from "./save";
import { el, type Choice, type UI } from "./ui";

export type Scene = (s: Story, who?: Actor) => Promise<void>;

/** Everything the story is made of (scenes.ts). */
export type Book = {
  scenes: Readonly<Record<string, Scene>>;
  /** Who has something new to say to you: "!" (something for you), "?" (worth a word). */
  marks: Readonly<Record<string, (s: Save) => "!" | "?" | null>>;
  /** Ways out that ask something of you first: false keeps you here; a place sends you there instead (the road, by the map). */
  gates: Readonly<Record<string, (st: Story, e: Exit) => Promise<boolean | { to: string; arrive: string }>>>;
  /** As you come into a place (its welcome, the first time). */
  arrive?: (st: Story, place: Place, first: boolean) => Promise<void> | void;
  /** The sigils there are to win, in order. */
  sigils: readonly { id: string; name: string; house: string }[];
  /** Where the tale stands (the menu's Tale page): what to do next, and where each sigil is held. */
  guide?: (s: Save) => Guide;
};

export type Guide = {
  /** The next step, in a line or two. */
  now: string;
  /** Something else worth doing, if there is something. */
  also?: string;
  wall?: string;
  atWall?: boolean;
  /** For each sigil you don't hold yet: who holds it and where (or what puts it on your map). */
  where: Record<string, string>;
};

/** The sigils as the art draws them, on their house's field (for the Tale page). */
const SIGIL_ART: Record<string, [Sigil, string, string]> = {
  wolf: ["wolf", "#e9e6df", "#5b6168"],
  trout: ["fish", "#3a6694", "#dfe4ea"],
  falcon: ["falcon", "#5d8fc4", "#f4f6f8"],
  lion: ["lion", "#a3262d", "#e6c25e"],
  rose: ["rose", "#3f7f45", "#e8d27a"],
  kraken: ["kraken", "#25272d", "#d9b44a"],
  viper: ["sun", "#d46f22", "#b8231f"],
  stag: ["stag", "#d8a92a", "#231b14"],
  dragon: ["dragon", "#1f1c1c", "#c0241e"],
};

/** A little shield with a sigil on it. */
function shield(art: [Sigil, string, string]): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 84;
  c.height = 94;
  const g = c.getContext("2d");
  if (!g) return c;
  g.setTransform(2.45, 0, 0, 2.45, 0.35, 0.5);
  const p = new Path2D("M17 2 L31 6 V17 C31 27 24 33 17 36 C10 33 3 27 3 17 V6 Z");
  g.fillStyle = art[1];
  g.fill(p);
  g.strokeStyle = "#b8934a";
  g.lineWidth = 1.3;
  g.stroke(p);
  drawSigil(g, art[0], 17, 17.5, art[2], 1.75);
  return c;
}

export class Story {
  running = 0;
  private said = new Map<string, number>();
  constructor(
    readonly game: Game,
    readonly ui: UI,
    readonly book: Book,
  ) {}

  get s(): Save {
    return this.game.save;
  }

  hooks(): Hooks {
    return {
      talk: (a) => void this.talk(a),
      beast: (a) => void this.beastMenu(a),
      piece: (p) => void this.piece(p),
      exit: (e) => void this.exit(e),
      trigger: (scene) => {
        if (this.running || this.has(`trig:${scene}`)) return;
        this.set(`trig:${scene}`);
        void this.run(scene);
      },
      foe: (a) => void this.wild(a),
      arrived: (place, first) => {
        this.ui.place(place.name, place.region);
        this.ui.update(this.s);
        void this.book.arrive?.(this, place, first);
      },
      mark: (a) => (a.person ? (this.book.marks[a.id]?.(this.s) ?? null) : null),
    };
  }

  /** Run a scene (one at a time); the world waits while it runs. */
  async run(id: string, who?: Actor) {
    const scene = this.book.scenes[id];
    if (!scene) return;
    this.running++;
    this.game.hold++;
    try {
      await scene(this, who);
    } finally {
      this.running--;
      this.game.hold--;
      this.ui.update(this.s);
      storeSave(this.s);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Saying things

  /** Someone says something (an actor, or a name). */
  async say(who: Actor | string, text: string) {
    const a = typeof who === "string" ? this.game.actor(who) : who;
    const name = typeof who === "string" ? (a?.name ?? who) : who.name;
    if (a && a !== this.game.me) {
      faceTo(a, this.game.me.x, this.game.me.y);
      this.game.emote(a, "…", "#8a5a3c", 0.9);
    }
    await this.ui.say(name, this.fill(text));
  }
  /** You say something. */
  async me(text: string) {
    await this.ui.say(this.s.name, this.fill(text), { you: true });
  }
  /** The tale tells it. */
  async tell(text: string) {
    await this.ui.say(null, this.fill(text), { tell: true });
  }
  /** Choose: resolves with which (0, 1, …). */
  choose(options: readonly (string | Choice)[], prompt?: string, who?: Actor | string) {
    const name = who ? (typeof who === "string" ? (this.game.actor(who)?.name ?? who) : who.name) : null;
    return this.ui.choose(name, prompt ? this.fill(prompt) : null, options.map((o) => (typeof o === "string" ? this.fill(o) : { ...o, text: this.fill(o.text) })));
  }
  ask(prompt: string, value: string, who?: string) {
    return this.ui.ask(who ?? null, this.fill(prompt), value);
  }
  /** {name}, {beast}, {house}, {seat} in a line. */
  fill(t: string) {
    const b = this.s.beasts.find((x) => x.alive && x.with) ?? this.s.beasts.find((x) => x.alive);
    return t
      .replace(/\{name\}/g, this.s.name)
      .replace(/\{beast\}/g, b?.name ?? "your beast")
      .replace(/\{house\}/g, String(this.s.flags.houseName ?? "Stark"))
      .replace(/\{seat\}/g, String(this.s.flags.seat ?? "Winterfell"));
  }

  // ---------------------------------------------------------------------------------------------
  // What's kept

  has(k: string) {
    return Boolean(this.s.flags[k]);
  }
  get(k: string) {
    return this.s.flags[k];
  }
  set(k: string, v: number | string | boolean = true) {
    this.s.flags[k] = v;
  }
  gold(n: number) {
    this.s.gold = Math.max(0, this.s.gold + n);
    this.ui.toast(n >= 0 ? `+${n.toLocaleString("en-GB")} gold` : `${n.toLocaleString("en-GB")} gold`);
    sfx.coin();
    this.ui.update(this.s);
  }
  give(item: string, n = 1, label?: string) {
    this.s.items[item] = (this.s.items[item] ?? 0) + n;
    this.ui.toast(label ?? `${n > 1 ? `${n} × ` : ""}${item}`, "Received");
    sfx.chime();
  }
  item(item: string) {
    return this.s.items[item] ?? 0;
  }
  arm(arm: Arm, label: string) {
    this.s.arm = arm;
    this.game.me.arm = arm;
    this.game.me.power = myPower(this.s.level, arm);
    this.ui.toast(label, "Armed");
    sfx.chime();
  }
  sigil(id: string) {
    if (this.s.sigils.includes(id)) return;
    this.s.sigils.push(id);
    const sg = this.book.sigils.find((x) => x.id === id);
    this.ui.banner(sg?.name ?? "A sigil", `${this.s.sigils.length} of 9`);
    sfx.bell();
    this.ui.update(this.s);
  }
  /** Your standing with a house goes up (or down): they'll remember. */
  standing(house: string, d: number) {
    this.s.standing[house] = Math.max(-100, Math.min(100, (this.s.standing[house] ?? 0) + d));
    const name = house[0]!.toUpperCase() + house.slice(1);
    this.ui.toast(d > 0 ? `${name} will remember that.` : `${name} will not forget that.`);
  }
  heal() {
    this.s.hp = this.s.maxHp;
    for (const b of this.s.beasts) if (b.alive) b.hp = maxHpOf(b);
    this.game.syncMe();
    for (const a of this.game.actors) if (a.rec) syncBeast(a);
    this.ui.update(this.s);
  }

  // ---------------------------------------------------------------------------------------------
  // The world

  actor(id: string) {
    return this.game.actor(id);
  }
  walk(a: Actor | string, tx: number, ty: number, speed?: number) {
    const who = typeof a === "string" ? this.game.actor(a) : a;
    return who ? this.game.walk(who, tx, ty, speed) : Promise.resolve();
  }
  face(a: Actor, b: Actor) {
    faceTo(a, b.x, b.y);
  }
  wait(s: number) {
    return new Promise<void>((r) => setTimeout(r, s * 1000));
  }
  emote(a: Actor | undefined, sign: string, color?: string) {
    if (a) this.game.emote(a, sign, color);
  }
  spawn(p: Person): Actor {
    const a = personActor(p);
    this.game.actors.push(a);
    return a;
  }
  remove(id: string) {
    this.game.actors = this.game.actors.filter((a) => a.id !== id);
  }
  /** Go to a place (resolves once you're there). */
  go(place: string, arrive?: string) {
    return new Promise<void>((r) => this.game.go(place, arrive, r));
  }

  /** A new beast of your own (it comes along with you, if there's room). */
  async newBeast(kind: BeastKind, o: Partial<BeastRec> = {}): Promise<BeastRec> {
    const name = await this.ask(`What will you call your ${KIND[kind].name.toLowerCase()}?`, suggestName(kind));
    const withYou = this.s.beasts.filter((b) => b.alive && b.with).length < 2;
    const rec = newBeast(kind, name, this.game.place.id, { with: withYou, ...o });
    this.s.beasts.push(rec);
    // Into the world, beside you.
    const a = ownActor(rec, this.game.me.x + 30, this.game.me.y + 8, this.s.beasts.length * 17);
    if (!withYou) a.life!.tether = [a.x, a.y];
    this.game.actors.push(a);
    this.game.emote(a, "♥", "#c0533e");
    sfx.chime();
    if (!withYou) this.ui.toast(`${name} will stay here: two beasts are with you already.`);
    return rec;
  }

  // ---------------------------------------------------------------------------------------------
  // Fights

  /** Make someone a foe of a given level (their strength for it). */
  arm_foe(a: Actor, level: number, arm?: Arm, shield?: boolean) {
    const st = foeStats(level, a.kind);
    a.level = level;
    a.maxHp = st.hp;
    a.hp = st.hp;
    a.power = st.power;
    if (arm) a.arm = arm;
    if (shield !== undefined) a.shield = shield;
    a.team = "foe";
  }

  /** Fight it out. */
  fight(foes: Actor[], o: Omit<FightOpts, "foes"> = {}): Promise<FightResult> {
    const g = this.game;
    this.ui.hideCard();
    return new Fight(g, { ...o, foes }, this.ui.fight).start().then(async (r) => {
      // Back to how things were (a duel's foe gets up again).
      for (const f of foes) {
        if (o.duel) {
          f.down = false;
          f.team = "none";
          f.hp = f.maxHp;
        }
      }
      this.ui.update(this.s);
      await this.mourn();
      return r;
    });
  }

  /** A duel with someone in the yard. */
  duel(a: Actor, level: number, o: { arm?: Arm; shield?: boolean; lesson?: boolean } = {}) {
    this.arm_foe(a, level, o.arm ?? (a.arm === "none" ? "sword" : a.arm), o.shield);
    return this.fight([a], { duel: true, lesson: o.lesson });
  }

  /** Any of your beasts that fell just now: a moment for each. */
  private async mourn() {
    const g = this.game;
    for (const a of g.actors.filter((x) => x.rec && x.fallen)) {
      const rec = a.rec!;
      if (this.said.has(`fell:${rec.id}`)) continue;
      this.said.set(`fell:${rec.id}`, 1);
      faceTo(g.me, a.x, a.y);
      await this.tell(`${rec.name} does not get up.`);
      await this.tell(`You stay beside ${rec.name} a while. Then you carry ${rec.name} to the godswood, and raise a cairn of grey stones under the sentinels.`);
      g.actors = g.actors.filter((x) => x !== a);
    }
  }

  /** A wild foe has come for you (wolves, mostly): the rest of the pack comes too. */
  private async wild(a: Actor) {
    if (this.running || this.game.fight) return;
    const g = this.game;
    const pack = g.actors.filter((x) => x.team === "foe" && x.beast && !x.down && Math.hypot(x.x - a.x, x.y - a.y) < 44 * 5).slice(0, 3);
    this.running++;
    g.hold++;
    try {
      for (const f of pack) {
        const lvl = f.beast?.foe ? Number(f.beast.foe) || 3 : 3;
        this.arm_foe(f, lvl);
      }
      g.emote(a, "!", "#b0402c");
      const r = await this.fight(pack, { flee: true });
      if (r === "won") {
        for (const f of pack) f.alpha = 1;
        await this.tell(pack.length > 1 ? "The wolves break and run, those that can." : "The wolf breaks and runs, limping, into the trees.");
        for (const f of pack) {
          f.team = "none";
          f.down = false;
          const fade = () => {
            f.alpha -= 0.04;
            f.x += (f.x > g.me.x ? 3 : -3);
            if (f.alpha > 0) requestAnimationFrame(fade);
            else g.actors = g.actors.filter((x) => x !== f);
          };
          fade();
        }
        this.set(`beat:${a.id}`);
      } else if (r === "lost") await this.carriedOff();
      else if (r === "fled") {
        await this.tell("You get clear, and the wolves let you go.");
        for (const f of pack) {
          f.team = "foe";
          f.path = [];
        }
        // Back the way you came, a little.
        const [tx, ty] = g.myTile();
        g.walkTo(g.me, tx + (g.me.x < a.x ? -4 : 4), ty);
        for (const f of pack) f.wait = 5;
        await this.wait(1.2);
      }
    } finally {
      this.running--;
      g.hold--;
      storeSave(this.s);
    }
  }

  /** Beaten out in the wild: carried home to Maester Luwin, lighter in the purse. */
  async carriedOff() {
    const lost = Math.round(this.s.gold * 0.35);
    await this.tell("The world goes grey, and then dark.");
    this.s.gold -= lost;
    this.heal();
    // Carried to the last place with a bed in it (Maester Luwin's turret, unless you've ridden further).
    const rest = String(this.s.flags.restAt ?? "turret:bed");
    const [place, arrive] = rest.split(":");
    if (place && place !== "turret" && this.game.world[place]) {
      await this.go(place, arrive);
      await this.tell("You come to on a straw pallet, with a cold cloth on your head and somebody's dog asleep on your feet. Whoever found you brought you here, and asked nothing, and has not said who they were.");
    } else {
      await this.go("turret", "bed");
      await this.say("Maester Luwin", "Hold still. You were brought in across a horse, which is never how I like to see a rider come home.");
    }
    await this.tell(`Somewhere along the way, ${lost.toLocaleString("en-GB")} gold went missing from your purse.`);
  }

  // ---------------------------------------------------------------------------------------------
  // Taps

  private async talk(a: Actor) {
    if (this.running) return;
    const p = a.person;
    // (A beast that isn't yours: its own scene, if it has one: "beast:greywind".)
    const scene = p?.talk ?? (a.beast ? `beast:${a.id}` : undefined);
    if (scene && this.book.scenes[scene]) {
      await this.run(scene, a);
      return;
    }
    const lines = p?.says ?? [];
    if (!lines.length) {
      this.game.bark(a, a.kind === "person" ? "…" : "");
      return;
    }
    const n = this.said.get(a.id) ?? 0;
    this.said.set(a.id, n + 1);
    this.running++;
    this.game.hold++;
    try {
      await this.say(a, lines[n % lines.length]!);
    } finally {
      this.running--;
      this.game.hold--;
    }
  }

  private async piece(p: Piece) {
    if (this.running) return;
    if (p.scene && this.book.scenes[p.scene]) {
      await this.run(p.scene);
      return;
    }
    if (p.look) {
      this.running++;
      this.game.hold++;
      try {
        await this.tell(p.look);
      } finally {
        this.running--;
        this.game.hold--;
      }
    }
  }

  private async exit(e: Exit) {
    if (this.running) return;
    let dest: { to: string; arrive: string } = e;
    const gate = this.book.gates[e.id];
    if (gate) {
      this.running++;
      this.game.hold++;
      let ok: boolean | { to: string; arrive: string } = false;
      try {
        ok = await gate(this, e);
      } finally {
        this.running--;
        this.game.hold--;
      }
      if (!ok) return;
      if (typeof ok === "object") dest = ok;
    }
    // Your beasts that stay behind keep to where they are.
    for (const a of this.game.actors) if (a.rec && !a.rec.with) a.rec.at = [a.x, a.y];
    this.game.go(dest.to, dest.arrive);
  }

  /** Tapped one of your beasts: a scratch behind the ears, along with you or stay, what it's like, its name. */
  private async beastMenu(a: Actor) {
    if (this.running || !a.rec) return;
    const rec = a.rec;
    const g = this.game;
    this.running++;
    g.hold++;
    try {
      const pick = await this.ui.sheet<string>((root, close) => {
        root.append(el("h2", "", rec.name));
        root.append(el("div", "sub", `${KIND[rec.kind].name}. ${WAY[rec.way].note}`));
        root.append(this.ui.beastRow(rec));
        const acts = el("div", "acts");
        const b = (label: string, v: string, light = false) => {
          const x = el("button", `btn${light ? " light" : ""}`, label);
          x.addEventListener("click", () => close(v));
          acts.append(x);
        };
        b(rec.kind === "fry" ? "Tap the glass" : "Scratch behind the ears", "pet");
        b(rec.with ? "Stay here" : "Come along", rec.with ? "stay" : "come");
        b("Its nature", "way", true);
        b("Rename", "name", true);
        root.append(acts);
      });
      if (pick === "pet") {
        rec.bond = Math.min(100, rec.bond + 3);
        g.emote(a, "♥", "#c0533e", 1.6);
        a.life?.stop(a);
        if (rec.kind === "fry") sfx.splash();
        else if (rec.kind === "raven") sfx.chirp();
        else sfx.brush();
        g.burst("heart", a.x, a.y - heightOf(a), 3, { color: "#d45a4a", gravity: -20, spread: 20, up: 20, life: 1.2, size: 4 });
        if (rec.kind === "whelp") g.burst("smoke", a.x, a.y - 24, 3, { spread: 8, up: 10, gravity: -20, color: "#9a948e", size: 4, life: 1.2 });
      } else if (pick === "stay") {
        rec.with = false;
        rec.home = g.place.id;
        rec.at = [a.x, a.y];
        a.life!.tether = [a.x, a.y];
        a.life?.stop(a);
        this.ui.toast(`${rec.name} will wait for you here.`);
      } else if (pick === "come") {
        if (this.s.beasts.filter((x) => x.alive && x.with).length >= 2) {
          this.ui.toast("Two beasts are with you already. Ask one to stay first.");
        } else {
          rec.with = true;
          rec.at = undefined;
          a.life!.tether = null;
          g.emote(a, "♥", "#9cc07a");
          this.ui.toast(`${rec.name} comes along.`);
        }
      } else if (pick === "way") {
        const i = await this.choose(
          WAYS.map((w) => ({ text: WAY[w].name + (w === rec.way ? " (now)" : ""), note: WAY[w].note })),
          `What is ${rec.name} like?`,
        );
        rec.way = WAYS[i] as Way;
      } else if (pick === "name") {
        rec.name = await this.ask(`A new name for ${rec.name}?`, rec.name);
        a.name = rec.name;
      }
    } finally {
      this.running--;
      g.hold--;
      storeSave(this.s);
    }
  }

  /** The menu: you, your beasts, your satchel, your sigils, and the game. */
  async menu() {
    if (this.running || this.game.fight) return;
    this.running++;
    this.game.hold++;
    try {
      let tab = this.book.guide ? "tale" : "you";
      const pick = await this.ui.sheet<string>((root, close) => {
        const body = el("div");
        const tabs = el("div", "tabs");
        const draw = () => {
          tabs.replaceChildren();
          for (const [id, label] of [
            ["you", "You"],
            ["beasts", "Beasts"],
            ["satchel", "Satchel"],
            ["tale", "Tale"],
            ["game", "Game"],
          ] as const) {
            const t = el("button", `tab${tab === id ? " on" : ""}`, label);
            t.addEventListener("click", () => {
              tab = id;
              draw();
            });
            tabs.append(t);
          }
          body.replaceChildren(...this.tab(tab, close));
        };
        root.append(el("h2", "", this.s.name), el("div", "sub", `${String(this.s.flags.houseName ?? "A ward of Winterfell")} · Day ${this.s.day}`), tabs, body);
        draw();
      });
      if (pick === "title") {
        this.s.x = this.game.me.x;
        this.s.y = this.game.me.y;
        this.s.facing = this.game.me.facing;
        storeSave(this.s);
        location.reload();
      }
      if (pick === "new") {
        const c = await this.choose(["Begin again", "Keep this tale"], "Begin again? This tale will be lost.");
        if (c === 0) {
          this.game.onTick = null;
          clearSave(this.s.slot);
          location.reload();
        }
      }
    } finally {
      this.running--;
      this.game.hold--;
    }
  }

  private tab(tab: string, close: (v?: string) => void): HTMLElement[] {
    const s = this.s;
    if (tab === "you") {
      const grid = el("div", "bars2");
      const bar = (label: string, k: number, value: string) => {
        const b = el("div", "bar");
        const i = el("i");
        i.style.width = `${Math.max(0, Math.min(1, k)) * 100}%`;
        b.append(i);
        const v = el("div");
        v.append(b, el("small", "", value));
        grid.append(el("div", "", label), v);
      };
      bar("Health", s.hp / s.maxHp, `${Math.ceil(s.hp)} / ${s.maxHp}`);
      bar("Level", 1, `${s.level}`);
      const st = el("div");
      for (const [h, v] of Object.entries(s.standing)) {
        const row = el("div", "row");
        const grow = el("div", "grow");
        grow.append(el("div", "t", h[0]!.toUpperCase() + h.slice(1)), el("div", "d", v >= 50 ? "Friends" : v >= 15 ? "Well disposed" : v > -15 ? "Wary" : v > -50 ? "Cold" : "Enemies"));
        row.append(grow, el("div", "d", String(v)));
        st.append(row);
      }
      return [grid, el("h2", "", "Standing"), st];
    }
    if (tab === "beasts") {
      if (!s.beasts.length) return [el("div", "sub", "No beasts yet. Maester Luwin may know of one in need of a rider.")];
      return [el("div", "sub", "Tap one of your beasts in the world to bring it along or ask it to stay. Two can come with you."), ...s.beasts.map((b) => this.ui.beastRow(b))];
    }
    if (tab === "satchel") {
      const list = Object.entries(s.items).filter(([, n]) => n > 0);
      const rows = list.map(([k, n]) => {
        const row = el("div", "row");
        const g = el("div", "grow");
        g.append(el("div", "t", k[0]!.toUpperCase() + k.slice(1)), el("div", "d", ITEM_NOTE[k] ?? ""));
        row.append(g, el("div", "t", `×${n}`));
        return row;
      });
      const arm = el("div", "row");
      const g = el("div", "grow");
      g.append(el("div", "t", ARM_NAME[s.arm] ?? s.arm), el("div", "d", s.shield ? "and a shield on your arm" : "in your hand"));
      arm.append(g);
      return [arm, ...rows];
    }
    if (tab === "tale") {
      const out: HTMLElement[] = [];
      const g = this.book.guide?.(s);
      if (g) {
        const now = el("div", "now");
        now.append(el("div", "k", g.atWall ? "The realm" : "Now"), el("div", "", g.now));
        out.push(now);
        if (g.wall) {
          const watch = el("div", "now");
          watch.append(el("div", "k", "The Wall"), el("div", "", g.wall));
          if (g.atWall) out.unshift(watch);
          else out.push(watch);
        }
        if (g.also) out.push(el("div", "also", g.also));
      }
      const grid = el("div", "sig");
      for (const sg of this.book.sigils) {
        const won = s.sigils.includes(sg.id);
        const tile = el("div", won ? "won" : "");
        const art = SIGIL_ART[sg.id];
        if (won && art) tile.append(shield(art));
        else tile.append(el("b", "", "?"));
        tile.append(el("span", "", won ? sg.house : sg.name.replace(/^The /, "")));
        grid.append(tile);
      }
      out.push(el("h2", "", `The nine sigils · ${s.sigils.length} of 9`), grid);
      const left = this.book.sigils.filter((sg) => !s.sigils.includes(sg.id));
      if (g && left.length) {
        const list = el("div", "where");
        for (const sg of left) {
          const row = el("div", "row");
          const grow = el("div", "grow");
          grow.append(el("div", "t", sg.name), el("div", "d", g.where[sg.id] ?? ""));
          row.append(grow);
          list.append(row);
        }
        out.push(list);
      }
      if (!left.length) out.push(el("div", "sub", "All nine are yours. The realm is listening."));
      return out;
    }
    const acts = el("div", "acts");
    const again = el("button", "btn light", s.slot === "wall" ? "Reset the Wall save" : "Begin a new tale");
    again.addEventListener("click", () => close("new"));
    const title = el("button", "btn", "Save and return to title");
    title.addEventListener("click", () => close("title"));
    acts.append(title, again);
    return [el("div", "sub", "Your tale is kept on this device as you go."), acts];
  }
}

const ITEM_NOTE: Record<string, string> = {
  "black cloak": "Your place in the Night's Watch for the season.",
  dragonglass: "Arrowheads from the Fist. Old Tev at Castle Black can set one in steel.",
  "iron raven": "Awarded for holding the Wall.",
  "ranger's horn": "Your command as First Ranger.",
  bandage: "Binds a wound in a fight (+12 health and more).",
  "raven scroll": "Maester Luwin's letter of passage, sealed in grey wax.",
  "stark signet": "Lord Eddard's signet: a bed at any inn in the North.",
  "sigil banner": "Raised where a house has given you its sigil.",
};
const ARM_NAME: Record<string, string> = { dagger: "A dagger", sword: "An iron sword", longsword: "A castle-forged longsword", axe: "A war axe", spear: "A spear" };

export type { BeastKind };
