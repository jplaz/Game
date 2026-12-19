/*
 * The game's screens over the painted world: the bar along the top (who you are, your coin,
 * your sigils, the menu), the card at the bottom for what's said and what you answer, a place's
 * name as you come in, a word now and then, the fight's buttons, and the sheets (the menu, one of
 * your beasts). Plain DOM, built here; every value written as text, never as markup.
 */
import { drawCharacter, type Look } from "../bloom/art/character";
import { drawSigil, type Colors } from "./art/garb";
import { drawRiverfry, drawWhelp, drawWolf } from "./art/beasts";
import { sfx } from "../bloom/audio/audio";
import type { Fight, FightView } from "./fight";
import { needXp } from "./fight";
import { KIND, WAY, maxHpOf, needOf, type BeastRec } from "./pack";
import type { Save } from "./save";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const ICON = {
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="#e2c77e" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  strike: `<svg viewBox="0 0 32 32" fill="none" stroke="#fbf3df" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 26 22 10l4-4-1 5L9 27"/><path d="M5 21l6 6M3 29l3-3"/></svg>`,
  thrust: `<svg viewBox="0 0 32 32" fill="none" stroke="#fbf3df" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h20l4 0-4-3M24 16l-4 3"/><path d="M9 11v10M5 16h4"/></svg>`,
  guard: `<svg viewBox="0 0 32 32" fill="none" stroke="#e8f2f8" stroke-width="2" stroke-linejoin="round"><path d="M16 3 27 7v8c0 7-5 11-11 14C10 26 5 22 5 15V7z"/><path d="M16 8v16M10 13h12" stroke-width="1.6"/></svg>`,
  sic: `<svg viewBox="0 0 32 32" fill="#fbf3df"><ellipse cx="16" cy="21" rx="6" ry="5"/><circle cx="8.5" cy="14" r="2.6"/><circle cx="13" cy="9.5" r="2.6"/><circle cx="19" cy="9.5" r="2.6"/><circle cx="23.5" cy="14" r="2.6"/></svg>`,
  bandage: `<svg viewBox="0 0 32 32" fill="none" stroke="#fbf3df" stroke-width="2"><rect x="6" y="11" width="20" height="10" rx="5" transform="rotate(-35 16 16)"/><path d="M14 14l4 4M18 14l-4 4" stroke-width="1.5"/></svg>`,
  flag: `<svg viewBox="0 0 32 32" fill="none" stroke="#fbf3df" stroke-width="2" stroke-linecap="round"><path d="M8 28V5"/><path d="M8 6c6-3 10 3 16 0v11c-6 3-10-3-16 0"/></svg>`,
};

export type Choice = { text: string; note?: string };

export class UI {
  private hud = el("div");
  private nameEl = el("div", "nm");
  private hpBar = el("i");
  private xpBar = el("i");
  private goldEl = el("span");
  private sigEl = el("span");
  private crest = el("canvas", "crest");
  private placeEl = el("div");
  private toasts = el("div");
  private card = el("div");
  private bannerEl = el("div");
  private fightEl = el("div");
  private sheetEl = el("div");
  readonly titleEl = el("div");
  /** Moves the card on (a tap anywhere while it's up). */
  private next: (() => void) | null = null;
  private typing: { full: string; node: HTMLElement; i: number; timer: number } | null = null;
  onMenu: (() => void) | null = null;

  constructor(private root: HTMLElement) {
    this.hud.id = "hud";
    const who = el("div", "who");
    const hp = el("div", "bar");
    hp.append(this.hpBar);
    const xp = el("div", "bar xp");
    xp.append(this.xpBar);
    who.append(this.nameEl, hp, xp);
    const purse = el("div", "purse");
    const coin = el("span");
    coin.append(el("i", "coin"), this.goldEl);
    this.sigEl.title = "Sigils";
    purse.append(coin, this.sigEl);
    const menu = el("button", "menu");
    menu.setAttribute("aria-label", "Menu");
    menu.innerHTML = ICON.menu;
    menu.addEventListener("click", () => {
      sfx.page();
      this.onMenu?.();
    });
    this.crest.width = 68;
    this.crest.height = 76;
    this.hud.append(this.crest, who, purse, menu);
    this.placeEl.id = "placecard";
    this.toasts.id = "toasts";
    this.card.id = "card";
    this.bannerEl.id = "banner";
    this.fightEl.id = "fightbar";
    this.sheetEl.id = "sheet";
    this.titleEl.id = "title";
    root.append(this.hud, this.placeEl, this.toasts, this.card, this.bannerEl, this.fightEl, this.sheetEl, this.titleEl);
    this.card.addEventListener("pointerdown", (e) => {
      if ((e.target as HTMLElement).closest("button,input")) return;
      e.preventDefault();
      this.advance();
    });
    this.sheetEl.addEventListener("pointerdown", (e) => {
      if (e.target === this.sheetEl) this.closeSheet();
    });
  }

  /** A tap anywhere (on the world, while something's said): finish the line, or go on. */
  advance() {
    const t = this.typing;
    if (t) {
      t.node.textContent = t.full;
      clearInterval(t.timer);
      this.typing = null;
      return;
    }
    const n = this.next;
    if (n) {
      this.next = null;
      n();
    }
  }

  get talking() {
    return this.card.classList.contains("on");
  }

  // ---------------------------------------------------------------------------------------------
  // The top bar

  showHud(on: boolean) {
    this.hud.classList.toggle("hide", !on);
  }

  update(s: Save) {
    this.nameEl.textContent = s.name;
    const lv = el("small", "", `Lv ${s.level}`);
    this.nameEl.append(lv);
    this.hpBar.style.width = `${Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100))}%`;
    this.xpBar.style.width = `${Math.max(0, Math.min(100, (s.xp / needXp(s.level)) * 100))}%`;
    this.goldEl.textContent = s.gold.toLocaleString("en-GB");
    this.sigEl.textContent = `◆ ${s.sigils.length}/9`;
    this.paintCrest(s.colors);
  }

  private crestKey = "";
  private paintCrest(c: Colors) {
    const key = `${c.field}${c.charge}${c.sigil}`;
    if (key === this.crestKey) return;
    this.crestKey = key;
    const g = this.crest.getContext("2d");
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 34, 38);
    const p = new Path2D("M17 2 L31 6 V17 C31 27 24 33 17 36 C10 33 3 27 3 17 V6 Z");
    g.fillStyle = c.field;
    g.fill(p);
    g.strokeStyle = "#c9a85a";
    g.lineWidth = 1.6;
    g.stroke(p);
    drawSigil(g, c.sigil, 17, 18, c.charge, 1.15);
  }

  // ---------------------------------------------------------------------------------------------
  // What's said

  /** Someone says something (or the tale tells it, with no name). Resolves when you tap on. */
  say(name: string | null, text: string, o: { you?: boolean; tell?: boolean } = {}): Promise<void> {
    return new Promise((done) => {
      const paper = this.paper(name, o.you);
      const line = el("div", `line${o.tell || !name ? " tell" : ""}`);
      paper.append(line, el("div", "more", "▼"));
      this.type(line, text);
      sfx.page();
      this.next = () => {
        this.hideCard();
        done();
      };
    });
  }

  /** Choose one (resolves with which). */
  choose(name: string | null, text: string | null, options: readonly (string | Choice)[]): Promise<number> {
    return new Promise((done) => {
      const paper = this.paper(name, false);
      if (text) {
        const line = el("div", `line${!name ? " tell" : ""}`);
        line.textContent = text;
        paper.append(line);
      }
      const list = el("div", "choices");
      options.forEach((o, i) => {
        const c = typeof o === "string" ? { text: o } : o;
        const b = el("button", "choice", c.text);
        if (c.note) b.append(el("small", "", c.note));
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          sfx.pick();
          this.hideCard();
          done(i);
        });
        list.append(b);
      });
      paper.append(list);
      this.next = null;
    });
  }

  /** Ask for a word (a name). */
  ask(name: string | null, text: string, value: string, max = 18): Promise<string> {
    return new Promise((done) => {
      const paper = this.paper(name, false);
      const line = el("div", `line${!name ? " tell" : ""}`);
      line.textContent = text;
      const row = el("div", "ask");
      const input = el("input");
      input.value = value;
      input.maxLength = max;
      input.autocomplete = "off";
      input.spellcheck = false;
      const ok = el("button", "btn", "So be it");
      const go = () => {
        const v = input.value.trim().replace(/\s+/g, " ").slice(0, max) || value;
        sfx.pick();
        this.hideCard();
        done(v);
      };
      ok.addEventListener("click", go);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") go();
      });
      row.append(input, ok);
      paper.append(line, row);
      this.next = null;
      setTimeout(() => input.focus(), 60);
    });
  }

  private paper(name: string | null, you?: boolean): HTMLElement {
    this.typing && clearInterval(this.typing.timer);
    this.typing = null;
    this.card.replaceChildren();
    const paper = el("div", "paper");
    if (name) paper.append(el("div", `speaker${you ? " you" : ""}`, name));
    this.card.append(paper);
    this.card.classList.add("on");
    return paper;
  }

  private type(node: HTMLElement, full: string) {
    node.textContent = "";
    let i = 0;
    const timer = window.setInterval(() => {
      i = Math.min(full.length, i + 2);
      node.textContent = full.slice(0, i);
      if (i >= full.length) {
        clearInterval(timer);
        if (this.typing?.node === node) this.typing = null;
      }
    }, 16);
    this.typing = { full, node, i, timer };
  }

  hideCard() {
    this.card.classList.remove("on");
    this.card.replaceChildren();
    this.next = null;
  }

  // ---------------------------------------------------------------------------------------------
  // Words that come and go

  place(name: string, region: string) {
    const p = this.placeEl;
    p.replaceChildren(el("div", "t", name.toUpperCase()), el("div", "rule"), el("div", "r", region));
    p.classList.add("on");
    clearTimeout((p as unknown as { _t?: number })._t);
    (p as unknown as { _t?: number })._t = window.setTimeout(() => p.classList.remove("on"), 2600);
  }

  toast(text: string, strong?: string) {
    const t = el("div", "toast");
    if (strong) t.append(el("b", "", `${strong}  `));
    t.append(document.createTextNode(text));
    this.toasts.append(t);
    setTimeout(() => t.classList.add("out"), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  banner(text: string, sub = "") {
    const b = this.bannerEl;
    b.replaceChildren(el("div", "t", text), el("div", "s", sub));
    b.classList.add("on");
    setTimeout(() => b.classList.remove("on"), 1500);
  }

  // ---------------------------------------------------------------------------------------------
  // The fight's bar

  readonly fight: FightView = {
    open: (f) => this.openFight(f),
    update: (f) => this.updateFight(f),
    close: () => {
      this.fightEl.classList.remove("on");
      this.fightEl.replaceChildren();
      this.showHud(true);
    },
    banner: (t, s) => this.banner(t, s),
  };
  private fb: { foeName: HTMLElement; foeHp: HTMLElement; hp: HTMLElement; wind: HTMLElement; meNm: HTMLElement; hint: HTMLElement; guard: HTMLElement; strike: HTMLButtonElement; thrust: HTMLButtonElement; sic: HTMLButtonElement; sicRing: HTMLElement; bandage: HTMLButtonElement; under: HTMLElement; chips: Map<string, HTMLElement>; last: string } | null = null;

  private openFight(f: Fight) {
    this.hideCard();
    this.showHud(false);
    const root = this.fightEl;
    root.replaceChildren();
    const top = el("div", "fb-top");
    const me = el("div", "fb-me");
    const meNm = el("div", "nm");
    const hpB = el("div", "bar hp");
    const hp = el("i");
    hpB.append(hp);
    const wB = el("div", "bar wind");
    const wind = el("i");
    wB.append(wind);
    me.append(meNm, hpB, wB);
    const foe = el("div", "fb-foe");
    const foeName = el("div", "nm");
    const fB = el("div", "bar");
    const foeHp = el("i");
    fB.append(foeHp);
    foe.append(foeName, fB);
    top.append(me, foe);
    const hint = el("div", "hint");
    const row = el("div", "fb-row");
    const btn = (cls: string, icon: string, label: string) => {
      const b = el("button", `act ${cls}`);
      b.innerHTML = icon;
      b.append(el("span", "", label));
      return b;
    };
    const thrust = btn("", ICON.thrust, "Thrust");
    const strike = btn("big", ICON.strike, "Strike");
    const guard = btn("big guard", ICON.guard, "Guard");
    const sic = btn("", ICON.sic, "Sic");
    const sicRing = el("i", "ring");
    sic.append(sicRing);
    row.append(thrust, strike, guard, sic);
    const under = el("div", "fb-row under");
    const bandage = btn("small", ICON.bandage, "Bandage");
    const yieldB = btn("small", ICON.flag, f.duel ? "Yield" : "Flee");
    if (!f.duel && !f.opts.flee) yieldB.style.display = "none";
    under.append(bandage, yieldB);
    root.append(top, hint, row, under);
    root.classList.add("on");
    // (Pointer events, not clicks: a fight's quick, and a guard is held.)
    const press = (b: HTMLElement, fn: () => void) =>
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        fn();
      });
    press(strike, () => f.strike("strike"));
    press(thrust, () => f.strike("thrust"));
    press(sic, () => f.sic());
    press(bandage, () => f.bandage());
    press(yieldB, () => f.giveUp());
    guard.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      guard.setPointerCapture?.(e.pointerId);
      f.guard(true);
    });
    const up = () => f.guard(false);
    guard.addEventListener("pointerup", up);
    guard.addEventListener("pointercancel", up);
    guard.addEventListener("lostpointercapture", up);
    // The keyboard: J strike, K thrust, Space (or L) to guard, B sic, H bandage.
    const keys = (e: KeyboardEvent) => {
      if (!this.fb) return;
      const k = e.key.toLowerCase();
      if (e.type === "keydown" && !e.repeat) {
        if (k === "j" || k === "z") f.strike("strike");
        if (k === "k" || k === "x") f.strike("thrust");
        if (k === "b") f.sic();
        if (k === "h") f.bandage();
        if (k === " " || k === "l" || k === "c") f.guard(true);
      }
      if (e.type === "keyup" && (k === " " || k === "l" || k === "c")) f.guard(false);
    };
    window.addEventListener("keydown", keys);
    window.addEventListener("keyup", keys);
    const close = this.fight.close;
    (this.fight as { close: () => void }).close = () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("keyup", keys);
      (this.fight as { close: () => void }).close = close;
      this.fb = null;
      close();
    };
    this.fb = { foeName, foeHp, hp, wind, meNm, hint, guard, strike, thrust, sic, sicRing, bandage, under, chips: new Map(), last: "" };
    this.updateFight(f);
  }

  private updateFight(f: Fight) {
    const b = this.fb;
    if (!b) return;
    const foe = f.foe ?? f.foes[0]!;
    const living = f.foes.filter((x) => !x.down).length;
    const name = `${foe.name} · Lv ${foe.level}${living > 1 ? `  (+${living - 1})` : ""}`;
    if (b.foeName.textContent !== name) b.foeName.textContent = name;
    b.foeHp.style.width = `${(Math.max(0, foe.hp) / foe.maxHp) * 100}%`;
    b.hp.style.width = `${(Math.max(0, f.me.hp) / f.me.maxHp) * 100}%`;
    b.wind.style.width = `${f.wind}%`;
    const meTxt = `You  ${Math.ceil(f.me.hp)}/${f.me.maxHp}`;
    if (b.meNm.textContent !== meTxt) b.meNm.textContent = meTxt;
    if (b.hint.textContent !== f.hint) b.hint.textContent = f.hint;
    b.guard.classList.toggle("on", f.me.guarding);
    b.strike.classList.toggle("dim", f.wind < f.cost("strike"));
    b.thrust.classList.toggle("dim", f.wind < f.cost("thrust"));
    b.sic.classList.toggle("dim", !f.sicReady);
    b.sic.style.display = f.pack.length || f.sicLeft > 0 ? "" : "none";
    const left = f.sicLeft;
    b.sicRing.style.background = left > 0 ? `conic-gradient(rgba(0,0,0,.55) ${left * 360}deg, transparent 0)` : "none";
    const label = b.bandage.querySelector("span");
    const bt = `Bandage ×${f.bandages}`;
    if (label && label.textContent !== bt) label.textContent = bt;
    b.bandage.classList.toggle("dim", !f.bandages);
    // A hurt beast: call it back.
    for (const a of f.pack) {
      const hurt = a.hp < a.maxHp * 0.4;
      let chip = b.chips.get(a.id);
      if (hurt && !chip) {
        chip = el("button", "chip warn", `Call ${a.name} back`);
        chip.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          f.callBack(a);
        });
        b.chips.set(a.id, chip);
        b.under.append(chip);
      }
    }
    for (const [id, chip] of b.chips) if (!f.pack.some((a) => a.id === id)) {
      chip.remove();
      b.chips.delete(id);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Sheets

  /** A sheet up from the bottom; resolves when it's closed (with whatever was chosen). */
  sheet<T = void>(build: (root: HTMLElement, close: (v?: T) => void) => void): Promise<T | undefined> {
    return new Promise((done) => {
      const s = this.sheetEl;
      s.replaceChildren();
      const box = el("div", "sheet");
      const x = el("button", "close", "×");
      let closed = false;
      const close = (v?: T) => {
        if (closed) return;
        closed = true;
        s.classList.remove("on");
        s.replaceChildren();
        this.closeSheet = () => {};
        done(v);
      };
      this.closeSheet = () => close();
      x.addEventListener("click", () => close());
      box.append(x);
      build(box, close);
      s.append(box);
      s.classList.add("on");
    });
  }
  closeSheet: () => void = () => {};

  /** A small painting of a beast (for the sheets). */
  beastPortrait(b: BeastRec): HTMLCanvasElement {
    const c = el("canvas", "portrait");
    c.width = 104;
    c.height = 92;
    const g = c.getContext("2d");
    if (g) {
      g.setTransform(2, 0, 0, 2, 0, 0);
      if (!b.alive) g.filter = "grayscale(0.85)";
      if (b.kind === "whelp") drawWhelp(g, 26, 40, { dir: 1, t: 1, size: 0.72 });
      else if (b.kind === "fry") drawRiverfry(g, 26, 42, { dir: 1, t: 1, size: 0.8 });
      else drawWolf(g, 26, 40, { pose: b.alive ? "sit" : "sleep", dir: 1, t: 1, step: 0, coat: b.coat ?? "grey", size: KIND[b.kind].size * 0.7 });
    }
    return c;
  }

  /** A painting of you, as you'd look (for the maker). */
  paintYou(c: HTMLCanvasElement, look: Look, t = 0) {
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.translate(70, 128);
    g.scale(1.8, 1.8);
    drawCharacter(g, 0, 0, look, { facing: 0, walk: 0, moving: false, action: null, t: 0, time: t });
    g.restore();
  }

  /** One of your beasts, as a row: its picture, its name, what it is and how it is. */
  beastRow(b: BeastRec): HTMLElement {
    const row = el("div", `row${b.alive ? "" : " gone"}`);
    const text = el("div", "grow");
    text.append(el("div", "t", b.alive ? b.name : `${b.name} †`));
    const what = b.alive
      ? `${KIND[b.kind].name}, ${WAY[b.way].name.toLowerCase()} · Lv ${b.level} · ${Math.ceil(b.hp)}/${maxHpOf(b)} · ${b.with ? "with you" : "staying behind"}`
      : `Fell${b.fell ? ` to ${b.fell.to}` : ""}. A cairn stands for ${b.name} in the godswood.`;
    text.append(el("div", "d", what));
    if (b.alive) {
      const bar = el("div", "bar xp");
      const i = el("i");
      i.style.width = `${(b.xp / needOf(b.level)) * 100}%`;
      bar.append(i);
      text.append(bar);
    }
    row.append(this.beastPortrait(b), text);
    return row;
  }
}

export { el };
