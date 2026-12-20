/*
 * The game on screen: a place of Westeros painted the way Bloom paints its garden (the ground in
 * chunks, painted once and kept; buildings, props and trees as prerendered pictures; people and
 * beasts drawn live), with you walking it. Tap the ground to walk there, tap someone to go over
 * and talk, tap a door to go in. Your beasts come along at your heel, or keep to where you left
 * them. Fights happen right here, on the spot (fight.ts), and the story (story.ts) drives the rest.
 */
import { Camera, Grid, clamp, findPath, smoothPath, standingSpot, type Tile } from "../bloom/engine/core";
import { SpriteCache, type SpriteDef, type SpriteVariant } from "../bloom/engine/sprites";
import { attachGestures } from "../bloom/engine/input";
import { Loop } from "../bloom/engine/loop";
import { CHUNK_PAD, CHUNK_W, chunkCols, chunkRows, groundColor, outdoorLook, paintChunkSteps } from "../bloom/art/terrain";
import { snowCapSteps } from "../bloom/art/seasons";
import { lookOfMonth, seasonLook, CLEAR, type SeasonLook, type Weather } from "../bloom/game/seasons";
import { WeatherFx } from "../bloom/art/weather";
import { drawBubble, drawEmote, drawParticle, particle, stepParticles, type Particle } from "../bloom/art/fx";
import { treeSprite } from "../bloom/art/structures";
import { woodlandTile } from "../bloom/art/scenery";
import { WARM, type LightSource } from "../bloom/art/lighting";
import { isWalkable, type Exit } from "../bloom/content/areas/types";
import { resumeAudio, setScene, setWeatherSound, sfx } from "../bloom/audio/audio";
import { drawFire } from "./art/castle";
import { AMBIENT, Lights } from "./light";
import { beastActor, drawActor, faceTo, heightOf, makeActor, ownActor, personActor, stepAlong, tileCenter, widthOf, type Actor } from "./actors";
import { maxHpOf } from "./pack";
import { storeSave, type Save } from "./save";
import type { Piece, Place } from "./place";
import type { Fight } from "./fight";

export const TILE = 44;

/** Bloom's camera, kept to the place: never a strip of nothing past any edge (above the bar at the top included). */
class Cam extends Camera {
  override maxZoom = 2.2;
  override clamp() {
    super.clamp();
    const centre = this.insetTop + (this.viewH - this.insetTop - this.insetBottom) / 2;
    const top = centre / this.zoom;
    const bottom = this.worldH - (this.viewH - centre) / this.zoom;
    this.y = top <= bottom ? Math.min(Math.max(this.y, top), bottom) : (top + bottom) / 2;
  }
}
/** How much painted ground to keep, in pixels (some fifty chunks at full detail on a phone). */
const CHUNK_BUDGET = 26e6;
/** The ground's details: full, a half and a quarter of the screen's pixels a unit (see detailFor). */
const DETAIL = [1, 0.5, 0.25] as const;
/** Chunk keys: detail * LEVEL + row * 64 + column. */
const LEVEL = 4096;

/** A number (or a word) rising off someone in a fight: "-7", "Parried!". */
type Float = { text: string; x: number; y: number; age: number; life: number; color: string; size: number };

/** What the story wants to hear about. */
export type Hooks = {
  /** You've walked up to someone and they're yours to talk to. */
  talk(a: Actor): void;
  /** Tapped one of your own beasts (once you're beside it). */
  beast(a: Actor): void;
  /** Walked up to something you tapped (a door, a shelf, a sign). */
  piece(p: Piece): void;
  /** Stepped on a way out: the story says whether you may go (and goes, or doesn't). */
  exit(e: Exit): void;
  /** Stepped on a trigger's tiles. */
  trigger(scene: string, tiles: number): void;
  /** A foe has come for you. */
  foe(a: Actor): void;
  /** Arrived in a place (the story may play its welcome). */
  arrived(place: Place, first: boolean): void;
  /** Whether someone has something new to say to you (a mark over their head). */
  mark(a: Actor): "!" | "?" | null;
};

/** The places of the world, by id (areas/*.ts). */
export type World = Readonly<Record<string, Place>>;

/** Snow settling on the tops of things (Bloom's winter finish), for places out in the cold. */
const SNOW: SpriteVariant = {
  key: "snow",
  *post(canvas, scale, d) {
    const base = d.snow ?? (d.h >= 160 ? d.h * 0.2 : d.h >= 120 && d.w >= 110 ? 5 : d.h < 60 ? 1.8 : 3);
    yield* snowCapSteps(canvas, base * scale, 0.95, 0.06);
  },
};

const WINTER: SeasonLook = seasonLook("winter", new Date(2026, 0, 10), false);

export class Game {
  readonly ctx: CanvasRenderingContext2D;
  dpr = 1;
  readonly cam = new Cam(1000, 1000, 0);
  readonly sprites: SpriteCache;
  readonly loop: Loop;
  private readonly lights: Lights;
  private readonly weather = new WeatherFx();
  place!: Place;
  grid!: Grid;
  private look: SeasonLook | undefined;
  private chunks = new Map<number, HTMLCanvasElement>();
  /** The pixels all the kept chunks hold. */
  private chunkPx = 0;
  private warming: { key: number; canvas: HTMLCanvasElement; steps: Generator<void, void, undefined> } | null = null;
  actors: Actor[] = [];
  me!: Actor;
  /** Where you've walked lately (for your beasts to follow along). */
  private trail: [number, number][] = [];
  private particles: Particle[] = [];
  private floats: Float[] = [];
  time = 0;
  private shakeT = 0;
  private shakeAmt = 0;
  private flashT = 0;
  private flashColor = "255,255,255";
  /** The black of a change of place (0 clear .. 1 black), and where it's going. */
  private fade = 1;
  private fadeTo = 0;
  /** The view follows you (until you pan away; it comes back when you walk). */
  private following = true;
  /** Something running that the player waits on (a scene, a change of place): no walking off. */
  hold = 0;
  fight: Fight | null = null;
  hooks!: Hooks;
  /** Whether to keep the save as you go (not for the world shown behind the title). */
  keeping = true;
  private arrive: (() => void) | null = null;
  private lastTile = "";
  private keys = new Set<string>();
  private zoomAim: number | null = null;
  /** How far in or out you last pinched, against a place's own walking-about zoom (kept from place to place). */
  private zoomPref = 1;
  /** What lies past the edges of the place (Bloom's woods, hills, sea...), as a pattern. */
  private woods: CanvasPattern | null = null;
  private focus: { x: number; y: number } | null = null;
  private smokeT = 0;
  private breathT = 0;
  private stepPuff = 0;
  private visiblePieces: Piece[] = [];
  /**
   * The most pixels a unit the screen is drawn at (a phone's own, up to 2): lowered a step at a
   * time if this phone can't keep up, so it plays smoothly a touch less sharp rather than stutter.
   */
  private scaleCap = 2;
  /** Seconds of frames coming late lately (see frame), and since arriving in this place. */
  private slowFor = 0;
  private sinceEnter = 0;
  /** How long nothing you'd notice has moved (then the loop eases to 30 frames a second, as Bloom's does). */
  private stillFor = 0;
  private camWas = { x: 0, y: 0, zoom: 0 };
  /** Things to say about the world while nothing else is going on ("A raven has come"). */
  onTick: ((dt: number) => void) | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly world: World,
    public save: Save,
  ) {
    // Opaque: every pixel is painted each frame, so the page needn't be blended in under it.
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("No canvas");
    this.ctx = ctx;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.scaleCap);
    this.sprites = new SpriteCache(this.dpr);
    // The light of a place, laid over the screen by the browser (see Lights).
    let layer: HTMLCanvasElement | null = null;
    if (canvas.parentNode) {
      layer = document.createElement("canvas");
      layer.id = "light";
      canvas.after(layer);
    }
    this.lights = new Lights(layer);
    this.loop = new Loop((dt) => this.frame(dt));
    this.resize();
    window.addEventListener("resize", () => {
      this.resize();
      this.loop.wake();
    });
    attachGestures(canvas, {
      tap: (x, y) => this.tap(x, y),
      pan: (dx, dy) => {
        if (this.fight) return;
        this.following = false;
        this.cam.panBy(dx, dy);
      },
      panEnd: () => {},
      pinch: (f, cx, cy, dx, dy) => {
        this.cam.zoomAt(f, cx, cy);
        this.cam.panBy(dx, dy);
        this.zoomAim = null;
        this.zoomPref = this.cam.zoom / this.homeZoom();
      },
      touch: () => {
        resumeAudio();
        this.stillFor = 0;
        if (!this.loop.throttled) this.loop.cap = 60;
        this.loop.wake();
      },
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        this.cam.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
        this.zoomAim = null;
        this.zoomPref = this.cam.zoom / this.homeZoom();
      },
      { passive: false },
    );
    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement | null)?.closest?.("input,textarea")) return;
      this.keys.add(e.key.toLowerCase());
      resumeAudio();
      if (e.key === "Enter" || e.key === " " || e.key.toLowerCase() === "e") this.keyUse();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
  }

  start() {
    this.loop.start();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.scaleCap);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cam.viewW = w;
    this.cam.viewH = h;
    this.cam.insetTop = 64;
    this.cam.insetBottom = 0;
    this.sprites.setScale(this.dpr);
    if (this.place) {
      this.cam.minZoom = this.farZoom();
      this.cam.zoom = clamp(this.cam.zoom, this.cam.minZoom, this.cam.maxZoom);
    }
    this.cam.clamp();
  }

  // ---------------------------------------------------------------------------------------------
  // Places

  /** Go to a place (at one of its arrivals, or a spot), building everything that's there. */
  enter(id: string, at?: string | { x: number; y: number; facing: 0 | 1 | 2 | 3 }) {
    const place = this.world[id];
    if (!place) throw new Error(`No place ${id}`);
    const was = this.place?.id;
    this.place = place;
    const s = this.save;
    s.place = id;
    const first = !s.seen.includes(id);
    if (first) s.seen.push(id);
    this.look = outdoorLook(place, place.month === undefined ? WINTER : lookOfMonth(place.month));
    this.sprites.setVariant(place.theme !== "inside" && place.wintry ? SNOW : null);
    for (const c of this.chunks.values()) {
      c.width = 0;
      c.height = 0;
    }
    this.chunks.clear();
    this.chunkPx = 0;
    this.sinceEnter = 0;
    this.warming?.steps.return(undefined);
    this.warming = null;
    this.particles = [];
    this.floats = [];
    this.ghosts.clear();
    this.woods = null;
    this.weather.reset();
    this.zoomAim = null;
    this.focus = null;
    this.rebuildGrid();

    // Where you come in.
    let x: number;
    let y: number;
    let facing: 0 | 1 | 2 | 3 = 0;
    if (typeof at === "object") {
      ({ x, y, facing } = at);
    } else {
      const arr = (at && place.arrivals[at]) || Object.values(place.arrivals)[0];
      if (!arr) throw new Error(`${id} has nowhere to arrive`);
      [x, y] = tileCenter(arr.tx, arr.ty);
      facing = arr.facing;
    }
    const meWas = this.me;
    this.me = makeActor({ id: "you", kind: "person", name: s.name, x, y, facing, look: s.look, arm: s.arm, shield: s.shield, colors: s.colors, team: "you", hp: s.hp, maxHp: s.maxHp, level: s.level, speed: 118 });
    if (meWas) this.me.t = meWas.t;
    this.trail = [[x, y]];
    this.lastTile = this.tileKey(x, y);
    this.populate(was);

    this.cam.setWorld(place.cols * TILE, place.rows * TILE);
    this.cam.minZoom = this.farZoom();
    this.cam.zoom = this.wantZoom();
    this.cam.x = x;
    this.cam.y = y - 20;
    this.cam.clamp();
    this.following = true;
    // Everything in view painted now, while the screen is dark (not in bits as you watch).
    this.paintInView();
    for (const p of this.visiblePieces) this.sprites.get(p.sprite, true);
    for (const t of place.trees ?? []) this.sprites.get(treeSprite(t.kind, this.look), true);
    setScene(place.sounds ?? {});
    setWeatherSound(0, place.theme !== "inside");
    this.fade = 1;
    this.fadeTo = 0;
    if (this.keeping) {
      // Save the new coordinates together with the place, even before the next autosave.
      s.x = x;
      s.y = y;
      s.facing = facing;
      storeSave(s);
    }
    this.hooks?.arrived(place, first);
  }

  /** Who's about: people, animals, and your own beasts (those with you, and those staying here). */
  private populate(_from?: string) {
    const s = this.save;
    const place = this.place;
    this.actors = [this.me];
    for (const p of place.people) if (!p.when || p.when(s)) this.actors.push(personActor(p));
    for (const b of place.beasts ?? []) if (!b.when || b.when(s)) this.actors.push(beastActor(b));
    let n = 0;
    for (const rec of s.beasts) {
      if (!rec.alive) continue;
      if (rec.with) {
        const k = ++n;
        const [bx, by] = this.besideMe(k);
        this.actors.push(ownActor(rec, bx, by, k * 31 + 7));
      } else if (rec.home === place.id) {
        const at = rec.at ?? tileCenter(...(Object.values(place.arrivals)[0] ? [Object.values(place.arrivals)[0]!.tx, Object.values(place.arrivals)[0]!.ty] as const : ([2, 2] as const)));
        const a = ownActor(rec, at[0], at[1], ++n * 31 + 11);
        a.life!.tether = [at[0], at[1]];
        this.actors.push(a);
      }
    }
  }

  /** A walkable spot beside you (for a beast coming in with you). */
  private besideMe(k: number): [number, number] {
    const m = this.me;
    const tries: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, 1],
      [-1, 1],
      [1, 1],
      [0, -1],
    ];
    let seen = 0;
    for (const [dx, dy] of tries) {
      const tx = Math.floor(m.x / TILE) + dx;
      const ty = Math.floor(m.y / TILE) + dy;
      if (this.grid.walkable(tx, ty) && ++seen === k) return tileCenter(tx, ty);
    }
    return [m.x, m.y];
  }

  /** Which tiles nobody can walk on: the ground's own (walls, water, trees) and everything standing on it. */
  rebuildGrid() {
    const place = this.place;
    const g = new Grid(place.cols, place.rows);
    for (let y = 0; y < place.rows; y++) for (let x = 0; x < place.cols; x++) if (!isWalkable(place, x, y)) g.block(x, y, true);
    this.visiblePieces = place.pieces.filter((p) => !p.when || p.when(this.save));
    for (const p of this.visiblePieces) for (const [x, y] of p.tiles) g.block(x, y, true);
    for (const t of place.trees ?? []) g.block(t.tx, t.ty, true);
    this.grid = g;
  }

  /** Change of place: dark, then the other place (the story calls this when you may go). */
  go(id: string, arrive?: string, then?: () => void) {
    this.hold++;
    this.fadeTo = 1;
    sfx.latch();
    const wait = () => {
      if (this.fade < 0.98) {
        requestAnimationFrame(wait);
        return;
      }
      this.hold--;
      this.enter(id, arrive);
      then?.();
    };
    requestAnimationFrame(wait);
  }

  // ---------------------------------------------------------------------------------------------
  // Walking and tapping

  private tileKey(x: number, y: number) {
    return `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`;
  }
  myTile(): Tile {
    return [Math.floor(this.me.x / TILE), Math.floor(this.me.y / TILE)];
  }

  /** Walk an actor along a path of tiles (and then do something). */
  walkTiles(a: Actor, path: readonly Tile[], then?: () => void) {
    const pts = smoothPath(this.grid, [...path]).map(([x, y]) => tileCenter(x, y));
    pts.shift();
    a.path = pts;
    if (a === this.me) {
      this.arrive = then ?? null;
      this.following = true;
      if (!pts.length) this.arrived();
    } else if (then) {
      // (However it goes, it ends: someone held up longer than this is put where they were going.)
      const until = performance.now() + 15000;
      const check = () => {
        if (!a.path.length) then();
        else if (performance.now() > until) {
          const [x, y] = a.path[a.path.length - 1]!;
          a.x = x;
          a.y = y;
          a.path = [];
          a.moving = false;
          then();
        } else requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    }
  }

  /** Walk somewhere (a tile): true if there's a way. */
  walkTo(a: Actor, tx: number, ty: number, then?: () => void): boolean {
    const from: Tile = [Math.floor(a.x / TILE), Math.floor(a.y / TILE)];
    if (!this.grid.walkable(tx, ty)) {
      const near = standingSpot(this.grid, from, [[tx, ty]], 2);
      if (!near) return false;
      this.walkTiles(a, near.path, then);
      return true;
    }
    const path = findPath(this.grid, from, [tx, ty]);
    if (!path) return false;
    this.walkTiles(a, path, then);
    return true;
  }

  /** The same, as a promise (for scenes). */
  walk(a: Actor, tx: number, ty: number, speed?: number): Promise<void> {
    return new Promise((done) => {
      if (speed) a.speed = speed;
      a.led = true;
      const end = () => {
        a.led = false;
        done();
      };
      if (!this.walkTo(a, tx, ty, end)) end();
    });
  }

  /** Go and stand beside something (within `reach` tiles of any of these), and then do something. */
  approach(targets: readonly Tile[], then: () => void, reach = 1) {
    const from = this.myTile();
    if (targets.some(([x, y]) => Math.max(Math.abs(x - from[0]), Math.abs(y - from[1])) <= reach)) {
      this.me.path = [];
      this.arrive = null;
      then();
      return;
    }
    const spot = standingSpot(this.grid, from, targets, reach + 1);
    if (!spot) {
      then();
      return;
    }
    this.walkTiles(this.me, spot.path, then);
  }

  /** You've come to the end of a walk. */
  private arrived() {
    const then = this.arrive;
    this.arrive = null;
    then?.();
  }

  private tap(sx: number, sy: number) {
    resumeAudio();
    if (this.hold > 0 || this.fight || this.fade > 0.3) {
      this.onBusyTap?.();
      return;
    }
    const [wx, wy] = this.cam.toWorld(sx, sy);
    // Someone (or something) there?
    const a = this.actorAt(wx, wy);
    if (a && a !== this.me) {
      this.tapActor(a);
      return;
    }
    const p = this.pieceAt(wx, wy);
    if (p && (p.look || p.scene || p.enter)) {
      sfx.pick();
      const door = p.enter ? this.place.exits.find((e) => e.id === p.enter) : undefined;
      if (door) {
        const [dx, dy] = door.tiles[0]!;
        this.walkTo(this.me, dx, dy, () => this.stepped(true));
      } else this.approach(p.tiles, () => this.hooks.piece(p));
      return;
    }
    const tx = Math.floor(wx / TILE);
    const ty = Math.floor(wy / TILE);
    if (this.walkTo(this.me, tx, ty, () => this.stepped(true))) this.ripple(wx, wy);
  }
  /** A tap while something's going on (the story listens: it moves dialogue on). */
  onBusyTap: (() => void) | null = null;

  /** Tap on someone: go over, and then talk (or, for your own beast, see to it). */
  tapActor(a: Actor) {
    sfx.pick();
    const at: Tile = [Math.floor(a.x / TILE), Math.floor(a.y / TILE)];
    a.path = [];
    this.approach([at], () => {
      faceTo(this.me, a.x, a.y);
      if (a.rec) this.hooks.beast(a);
      else if (a.team === "foe") this.hooks.foe(a);
      else {
        if (a.kind === "person") faceTo(a, this.me.x, this.me.y);
        this.hooks.talk(a);
      }
    });
  }

  /** The keyboard's "use": whoever (or whatever) is in front of you. */
  private keyUse() {
    if (this.hold > 0 || this.fight) {
      this.onBusyTap?.();
      return;
    }
    const m = this.me;
    const near = this.actors
      .filter((a) => a !== m && a.alpha > 0.5 && !a.fallen)
      .map((a) => ({ a, d: Math.hypot(a.x - m.x, a.y - m.y) }))
      .filter((o) => o.d < TILE * 1.8)
      .sort((p, q) => p.d - q.d)[0];
    if (near) {
      this.tapActor(near.a);
      return;
    }
    const [tx, ty] = this.myTile();
    const p = this.visiblePieces.find((q) => (q.look || q.scene) && q.tiles.some(([x, y]) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1));
    if (p) this.hooks.piece(p);
  }

  /** You've stepped onto a new tile (or come to the end of a walk): a way out? A trigger? */
  private stepped(end: boolean) {
    const [tx, ty] = this.myTile();
    const exit = this.place.exits.find((e) => e.tiles.some(([x, y]) => x === tx && y === ty));
    if (exit && (end || !this.me.path.length)) {
      this.me.path = [];
      this.hooks.exit(exit);
      return;
    }
    for (const t of this.place.triggers ?? []) if (t.tiles.some(([x, y]) => x === tx && y === ty)) this.hooks.trigger(t.scene, 0);
  }

  actorAt(wx: number, wy: number): Actor | null {
    let best: Actor | null = null;
    let bestD = Infinity;
    for (const a of this.actors) {
      if (a.alpha < 0.5) continue;
      const w = widthOf(a) + 8;
      const h = heightOf(a) + 6;
      if (wx < a.x - w || wx > a.x + w || wy < a.y - h || wy > a.y + 12) continue;
      const d = Math.abs(wx - a.x) + Math.abs(wy - (a.y - h / 2)) * 0.5;
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private pieceAt(wx: number, wy: number): Piece | null {
    // Front-most first (the one lowest on the screen).
    const list = [...this.visiblePieces].filter((p) => p.look || p.scene || p.enter).sort((a, b) => b.y - a.y);
    for (const p of list) {
      const s = p.sprite;
      const x0 = p.x - s.ax;
      const y0 = p.y - s.ay;
      if (wx >= x0 && wx <= x0 + s.w && wy >= y0 && wy <= y0 + s.h) {
        // (A tall building's empty sky above it doesn't count, roughly: the lower 80% of its box.)
        if (wy < y0 + s.h * 0.12) continue;
        return p;
      }
    }
    return null;
  }

  actor(id: string): Actor | undefined {
    return this.actors.find((a) => a.id === id);
  }

  // ---------------------------------------------------------------------------------------------
  // Effects the story and fights use

  bark(a: Actor, text: string, life = 3.2) {
    a.say = { text, age: 0, life };
  }
  emote(a: Actor, sign: string, color = "#8a5a3c", life = 1.4) {
    a.emote = { sign, color, age: 0, life };
  }
  float(text: string, x: number, y: number, color = "#fff6e0", size = 15) {
    this.floats.push({ text, x, y, age: 0, life: 1.1, color, size });
  }
  shake(amt = 6, time = 0.25) {
    this.shakeAmt = Math.max(this.shakeAmt, amt);
    this.shakeT = Math.max(this.shakeT, time);
  }
  flash(color = "255,255,255", amt = 0.35) {
    this.flashColor = color;
    this.flashT = amt;
  }
  burst(kind: Particle["kind"], x: number, y: number, n: number, o: Partial<Particle> & { spread?: number; up?: number } = {}) {
    const spread = o.spread ?? 60;
    const up = o.up ?? 40;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = spread * (0.4 + Math.random() * 0.6);
      this.particles.push(particle(kind, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - up, life: 0.5 + Math.random() * 0.5, size: 2 + Math.random() * 2, gravity: 120, ...o }));
    }
  }
  /** As far out as the view goes here: the place always fills the screen (never a band of dark past its edge). */
  private fillZoom(): number {
    const p = this.place;
    if (!p) return 0.55;
    return Math.min(1.6, Math.max(0.55, this.cam.viewW / (p.cols * TILE), this.cam.viewH / (p.rows * TILE)));
  }
  /** How close the view sits as you walk about: a little closer indoors. */
  private homeZoom(): number {
    // Keep the tunnel and the porter in view together on a portrait screen.
    if (this.place?.id === "castleblack") return Math.min(1.05, Math.max(.68, this.cam.viewW / (TILE * 13)));
    return Math.max(this.place?.theme === "inside" ? 1.2 : 1.05, this.fillZoom());
  }
  /** As far out as you can pinch: the whole place in view (Bloom's own limit, where that's further). */
  private farZoom(): number {
    const p = this.place;
    if (!p) return 0.55;
    const whole = Math.min(this.cam.viewW / (p.cols * TILE), (this.cam.viewH - this.cam.insetTop) / (p.rows * TILE));
    return Math.max(0.2, Math.min(0.55, whole * 0.9));
  }
  /** The zoom you walk about at: the place's own, as far in or out as you last pinched it. */
  private wantZoom(): number {
    return clamp(this.homeZoom() * this.zoomPref, this.cam.minZoom, this.cam.maxZoom);
  }
  /** Bring the view in close on a point (a fight), or back to following you (null). */
  frame_on(x: number | null, y = 0, zoom = 1.35) {
    if (x === null) {
      this.focus = null;
      this.zoomAim = this.wantZoom();
      this.following = true;
      return;
    }
    this.focus = { x, y };
    this.zoomAim = zoom;
  }
  private ripple(x: number, y: number) {
    this.particles.push(particle("ring", x, y, { life: 0.6, size: 10, color: "rgba(255,250,235,0.9)" }));
  }

  /** Your beasts here with you, alive and not kept out of it. */
  pack(): Actor[] {
    return this.actors.filter((a) => a.rec && a.rec.with && !a.fallen);
  }

  /** Lights about the place now. */
  private lightsNow(): LightSource[] {
    const out: LightSource[] = [];
    for (const p of this.visiblePieces) {
      for (const l of p.lights ?? []) out.push({ x: p.x + l.dx, y: p.y + l.dy, r: l.r, color: l.color ?? WARM, strength: l.strength ?? 0.85, glow: l.glow ?? 0.8 });
      if (p.fire) out.push({ x: p.x + p.fire.dx, y: p.y + p.fire.dy - p.fire.h * 0.4, r: 120 + p.fire.w * 3.2, color: [255, 196, 120], strength: 0.95, glow: 1 });
    }
    for (const a of this.actors) if (a.kind === "whelp" && !a.fallen) out.push({ x: a.x, y: a.y - 20, r: 70, color: [255, 170, 100], strength: 0.45 });
    return out;
  }

  // ---------------------------------------------------------------------------------------------
  // Each frame

  private frame(dt: number): boolean {
    this.time += dt;
    if (this.place) {
      this.update(dt);
      this.render();
      this.pace(dt);
    }
    return true;
  }

  /**
   * How fast to draw. Standing still with the view settled, 30 frames a second is plenty (and
   * spares the battery and the heat that makes a phone slow itself down); anything moving, 60.
   * And if frames keep coming late for a few seconds together (not while new ground is painted,
   * which is once only), the screen is drawn a step less sharp.
   */
  private pace(dt: number) {
    const c = this.cam;
    const w = this.camWas;
    const still =
      !this.me.moving && !this.me.path.length && !this.fight && this.fade === this.fadeTo && this.shakeT <= 0 && this.flashT <= 0 && this.keys.size === 0 &&
      Math.abs(c.x - w.x) < 0.05 && Math.abs(c.y - w.y) < 0.05 && Math.abs(c.zoom - w.zoom) < 1e-4;
    w.x = c.x;
    w.y = c.y;
    w.zoom = c.zoom;
    this.stillFor = still ? this.stillFor + dt : 0;
    if (!this.loop.throttled) this.loop.cap = this.stillFor > 1.5 ? 30 : 60;

    this.sinceEnter += dt;
    const late = dt > 1.4 / this.loop.cap;
    if (this.sinceEnter > 3 && late && !still) this.slowFor += dt;
    else this.slowFor = Math.max(0, this.slowFor - dt * 2);
    if (this.slowFor > 2.5 && this.dpr > 1.25) {
      this.scaleCap = Math.max(1.25, this.dpr - 0.25);
      this.slowFor = 0;
      this.resize();
    }
  }

  private update(dt: number) {
    const me = this.me;
    this.onTick?.(dt);
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * (this.fadeTo > this.fade ? 7 : 3.2));
    if (Math.abs(this.fadeTo - this.fade) < 0.01) this.fade = this.fadeTo;
    this.shakeT = Math.max(0, this.shakeT - dt);
    if (this.shakeT <= 0) this.shakeAmt = 0;
    this.flashT = Math.max(0, this.flashT - dt * 1.6);

    // The keyboard: walking straight, not along a path.
    if (!this.hold && !this.fight && this.fade < 0.3) {
      let kx = 0;
      let ky = 0;
      if (this.keys.has("arrowleft") || this.keys.has("a")) kx -= 1;
      if (this.keys.has("arrowright") || this.keys.has("d")) kx += 1;
      if (this.keys.has("arrowup") || this.keys.has("w")) ky -= 1;
      if (this.keys.has("arrowdown") || this.keys.has("s")) ky += 1;
      if (kx || ky) {
        me.path = [];
        this.arrive = null;
        const k = (me.speed * dt) / Math.hypot(kx, ky);
        const nx = me.x + kx * k;
        const ny = me.y + ky * k;
        const ok = (x: number, y: number) => this.grid.walkable(Math.floor(x / TILE), Math.floor(y / TILE));
        if (ok(nx, ny)) {
          me.x = nx;
          me.y = ny;
        } else if (ok(nx, me.y)) me.x = nx;
        else if (ok(me.x, ny)) me.y = ny;
        me.facing = Math.abs(kx) >= Math.abs(ky) ? (kx < 0 ? 2 : 3) : ky < 0 ? 1 : 0;
        me.moving = true;
        me.walk = (me.walk + dt * 1.9) % 1;
        this.following = true;
      } else if (!me.path.length) me.moving = false;
    }

    // You, along your way.
    if (me.path.length) {
      stepAlong(me, dt);
      if (!me.path.length) {
        me.moving = false;
        this.arrived();
      }
    }
    const key = this.tileKey(me.x, me.y);
    if (key !== this.lastTile) {
      this.lastTile = key;
      if (!this.fight) this.stepped(false);
    }
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last[0] - me.x, last[1] - me.y) > 6) {
      this.trail.push([me.x, me.y]);
      if (this.trail.length > 80) this.trail.shift();
    }

    // Your beasts (and everybody else).
    const fires = this.visiblePieces.filter((p) => p.fire).map((p) => [p.x + p.fire!.dx, p.y] as const);
    const inside = this.place.theme === "inside";
    const around = {
      grid: this.grid,
      you: { x: me.x, y: me.y, still: !me.moving && !this.hold },
      fires,
      snow: !inside && !!this.place.wintry,
      night: this.place.ambience?.mood === "night",
      indoors: inside,
      taken: this.actors.filter((a) => a.rec).map((a) => [a.x, a.y] as const),
    };
    let heel = 0;
    for (const a of this.actors) {
      if (a !== me) this.live(a, dt, around, a.rec?.with && !this.fight ? ++heel : 0);
      if (a.say) {
        a.say.age += dt;
        if (a.say.age > a.say.life) a.say = null;
      }
      if (a.emote) {
        a.emote.age += dt;
        if (a.emote.age > a.emote.life) a.emote = null;
      }
      a.hurt = Math.max(0, a.hurt - dt);
      a.stagger = Math.max(0, a.stagger - dt);
      a.guard += ((a.guarding ? 1 : 0) - a.guard) * Math.min(1, dt * 14);
    }
    this.fight?.update(dt);

    // Smoke from chimneys and the forge; embers off the fires; your breath on the cold air.
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      this.smokeT = 0.22;
      for (const p of this.visiblePieces) {
        if (p.smoke) this.particles.push(particle("smoke", p.x + p.smoke.dx + (Math.random() - 0.5) * 8, p.y + p.smoke.dy, { vx: 6 + Math.random() * 8, vy: -16 - Math.random() * 10, life: 3.4, size: 7 + Math.random() * 5, color: "#b9b4ae" }));
        if (p.fire && Math.random() < 0.6) this.particles.push(particle("mote", p.x + p.fire.dx + (Math.random() - 0.5) * p.fire.w * 0.6, p.y + p.fire.dy - p.fire.h * 0.6, { vx: (Math.random() - 0.5) * 14, vy: -34 - Math.random() * 20, life: 1.1, size: 1.4, color: "#ffb35a" }));
      }
    }
    if (!inside && this.place.wintry) {
      this.breathT -= dt;
      if (this.breathT <= 0) {
        this.breathT = 2.4 + Math.random();
        const side = me.facing === 2 ? -1 : me.facing === 3 ? 1 : 0;
        this.particles.push(particle("puff", me.x + side * 9, me.y - 50, { vx: side * 10, vy: -6, life: 1.2, size: 3.2, color: "rgba(255,255,255,0.7)" }));
      }
      // A little kick of snow at your heels as you walk.
      if (me.moving) {
        this.stepPuff -= dt;
        if (this.stepPuff <= 0) {
          this.stepPuff = 0.28;
          this.particles.push(particle("puff", me.x + (Math.random() - 0.5) * 8, me.y + 1, { vx: (Math.random() - 0.5) * 10, vy: -8, life: 0.6, size: 2.6, color: "rgba(255,255,255,0.85)" }));
        }
      }
    }
    this.particles = stepParticles(this.particles, dt);
    for (const f of this.floats) {
      f.age += dt;
      f.y -= dt * 34;
    }
    this.floats = this.floats.filter((f) => f.age < f.life);

    // The weather.
    const w = this.weatherNow();
    const v = this.cam.visible(40);
    this.weather.step(dt, w, v, { amount: 1, pace: 1 });

    // The view.
    if (this.zoomAim !== null) {
      this.cam.zoom += (this.zoomAim - this.cam.zoom) * Math.min(1, dt * 3);
      if (Math.abs(this.zoomAim - this.cam.zoom) < 0.005) this.zoomAim = null;
      this.cam.clamp();
    }
    if (this.focus) this.cam.follow(this.focus.x, this.focus.y - 30, dt, 4);
    else if (this.following) this.cam.follow(me.x, me.y - 26, dt, 3.2);
  }

  private weatherNow(): Weather {
    const snow = this.place.ambience?.snow ?? (this.place.wintry && this.place.theme !== "inside" ? 0.55 : 0);
    return snow ? { ...CLEAR, snow } : CLEAR;
  }

  /** Someone (or something) else, getting on with things. */
  private live(a: Actor, dt: number, around: Parameters<NonNullable<Actor["life"]>["heel"]>[3], heel: number) {
    const inFight = this.fight?.has(a);
    if (a.fallen || a.down) {
      a.moving = false;
      return;
    }
    if (inFight) {
      if (a.path.length) stepAlong(a, dt);
      else a.moving = false;
      return;
    }
    // One of your own beasts: like Bloom's cats.
    if (a.life) {
      const busy = this.hold > 0 && !a.rec?.with;
      if (heel) a.life.heel(a, this.trail, 26 + heel * 30, around, dt);
      else if (!busy) a.life.stay(a, around, dt);
      if (a.path.length) stepAlong(a, dt);
      else a.moving = false;
      a.life.step(a, dt);
      if (a.life.puff) {
        const [px, py] = a.life.puff;
        a.life.puff = null;
        for (let i = 0; i < 5; i++) this.particles.push(particle("puff", px + (Math.random() - 0.5) * 12, py, { vx: (Math.random() - 0.5) * 30, vy: -14 - Math.random() * 10, life: 0.7, size: 3, color: "rgba(255,255,255,0.85)" }));
      }
      if (a.life.sound) {
        const s = a.life.sound;
        a.life.sound = null;
        if (s === "howl" && Math.hypot(a.x - this.me.x, a.y - this.me.y) < TILE * 10) this.howl(a);
        if (s === "snort") this.burst("smoke", a.x + (a.facing === 2 ? -14 : 14), a.y - 22, 3, { spread: 10, up: 10, gravity: -20, color: "#9a948e", size: 4, life: 1.2 });
      }
      // Healing, slowly, out of a fight.
      if (a.rec && a.hp < a.maxHp) {
        a.hp = Math.min(a.maxHp, a.hp + dt * 0.25);
        a.rec.hp = a.hp;
      }
      return;
    }
    // A wild beast: a foe comes for you once it sees you; the rest wander about.
    if (a.beast) {
      const d = Math.hypot(a.x - this.me.x, a.y - this.me.y);
      if (a.team === "foe" && !this.hold && !this.fight && d < TILE * 4.2 && this.fade < 0.3) {
        a.path = [];
        this.hooks.foe(a);
        return;
      }
      if (!a.path.length) {
        a.wait -= dt;
        if (a.wait <= 0 && a.roam > 0) {
          a.wait = 2 + Math.random() * 4;
          const tx = Math.floor(a.home[0] / TILE + (Math.random() - 0.5) * 2 * a.roam);
          const ty = Math.floor(a.home[1] / TILE + (Math.random() - 0.5) * 2 * a.roam);
          a.speed = 60;
          this.walkTo(a, tx, ty);
        }
      }
      if (a.path.length) stepAlong(a, dt);
      else a.moving = false;
      return;
    }
    // People: about their business, pausing along the way (and stopping to talk to you).
    const talking = !a.led && this.hold > 0 && Math.hypot(a.x - this.me.x, a.y - this.me.y) < TILE * 2.2;
    if (a.route && a.route.length && !talking) {
      if (!a.path.length) {
        a.wait -= dt;
        if (a.wait <= 0) {
          a.leg = (a.leg + 1) % a.route.length;
          const [tx, ty] = a.route[a.leg]!;
          a.wait = 2.5 + Math.random() * 4;
          this.walkTo(a, Math.floor(tx), Math.floor(ty));
        }
      }
    }
    if (a.path.length && !talking) stepAlong(a, dt);
    else a.moving = false;
  }

  private howl(a: Actor) {
    this.bark(a, "Awoooo…", 2.4);
  }

  // ---------------------------------------------------------------------------------------------
  // Painting

  private chunkBox(cx: number, cy: number) {
    const w = this.place.cols * TILE;
    const h = this.place.rows * TILE;
    const x0 = Math.max(0, cx * CHUNK_W - CHUNK_PAD);
    const y0 = Math.max(0, cy * CHUNK_W - CHUNK_PAD);
    return { x0, y0, w: Math.min(w, (cx + 1) * CHUNK_W + CHUNK_PAD) - x0, h: Math.min(h, (cy + 1) * CHUNK_W + CHUNK_PAD) - y0 };
  }

  /**
   * The coarsest detail the ground can be shown at for a zoom and still be as sharp as the screen
   * (an index into DETAIL): zoomed well out, a chunk painted at full detail would only be shrunk
   * again, four or sixteen times the pixels kept and read for nothing.
   */
  private detailFor(zoom: number): number {
    for (let l = DETAIL.length - 1; l > 0; l--) if (DETAIL[l]! >= zoom * 0.92) return l;
    return 0;
  }

  private newChunk(cx: number, cy: number, l: number) {
    const scale = Math.min(this.dpr, 2) * DETAIL[l]!;
    const box = this.chunkBox(cx, cy);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(box.w * scale));
    c.height = Math.max(1, Math.ceil(box.h * scale));
    const g = c.getContext("2d");
    if (!g) return null;
    const key = l * LEVEL + cy * 64 + cx;
    // Seen closer already: that, shrunk (no painting at all).
    for (let f = l - 1; f >= 0; f--) {
      const finer = this.chunks.get(f * LEVEL + cy * 64 + cx);
      if (!finer) continue;
      g.imageSmoothingQuality = "high";
      g.drawImage(finer, 0, 0, c.width, c.height);
      return { key, canvas: c, steps: (function* (): Generator<void, void, undefined> {})() };
    }
    g.scale(scale, scale);
    g.translate(cx * CHUNK_W - CHUNK_PAD - box.x0, cy * CHUNK_W - CHUNK_PAD - box.y0);
    return { key, canvas: c, steps: paintChunkSteps(this.place, g, cx, cy, this.look, CHUNK_PAD) };
  }

  /** A chunk of ground at a detail: painted already, or (with `now`) painted on the spot. */
  private chunkAt(cx: number, cy: number, l: number, now: boolean): HTMLCanvasElement | null {
    const key = l * LEVEL + cy * 64 + cx;
    const hit = this.chunks.get(key);
    if (hit || !now) return hit ?? null;
    const w = this.warming?.key === key ? this.warming : this.newChunk(cx, cy, l);
    if (!w) return null;
    while (!w.steps.next().done);
    if (w === this.warming) this.warming = null;
    this.keep(key, w.canvas);
    this.loop.discount();
    return w.canvas;
  }

  /** Whatever there is of a chunk at another detail, to stand in while the right one is painted. */
  private standIn(cx: number, cy: number, l: number): HTMLCanvasElement | null {
    for (const o of [l - 1, l + 1, l - 2, l + 2]) {
      if (o < 0 || o >= DETAIL.length) continue;
      const c = this.chunks.get(o * LEVEL + cy * 64 + cx);
      if (c) return c;
    }
    return null;
  }

  /**
   * Keep a painted chunk, and let the farthest go once there's more than the budget (never one in
   * view at the detail the view wants, so a big screen zoomed out can't paint the same ground over
   * and over).
   */
  private keep(key: number, c: HTMLCanvasElement) {
    const was = this.chunks.get(key);
    if (was && was !== c) this.chunkPx -= was.width * was.height;
    this.chunks.set(key, c);
    this.chunkPx += c.width * c.height;
    if (this.chunkPx <= CHUNK_BUDGET) return;
    const v = this.cam.visible(TILE);
    const mx = (v.x0 + v.x1) / 2;
    const my = (v.y0 + v.y1) / 2;
    const want = this.detailFor(this.cam.zoom);
    const far: { k: number; d: number }[] = [];
    for (const k of this.chunks.keys()) {
      if (k === key) continue;
      const l = Math.floor(k / LEVEL);
      const r = k % LEVEL;
      const b = this.chunkBox(r % 64, Math.floor(r / 64));
      const seen = b.x0 < v.x1 && b.x0 + b.w > v.x0 && b.y0 < v.y1 && b.y0 + b.h > v.y0;
      if (seen && l === want) continue;
      far.push({ k, d: Math.hypot(b.x0 + b.w / 2 - mx, b.y0 + b.h / 2 - my) * (l === want ? 1 : 1.5) });
    }
    far.sort((a, b) => b.d - a.d);
    for (const { k } of far) {
      if (this.chunkPx <= CHUNK_BUDGET) break;
      const old = this.chunks.get(k)!;
      this.chunkPx -= old.width * old.height;
      old.width = 0;
      old.height = 0;
      this.chunks.delete(k);
    }
  }

  private paintInView() {
    const v = this.cam.visible(TILE * 2);
    const cc = chunkCols(this.place);
    const cr = chunkRows(this.place);
    const l = this.detailFor(this.cam.zoom);
    for (let cy = Math.max(0, Math.floor(v.y0 / CHUNK_W)); cy <= Math.min(cr - 1, Math.floor(v.y1 / CHUNK_W)); cy++)
      for (let cx = Math.max(0, Math.floor(v.x0 / CHUNK_W)); cx <= Math.min(cc - 1, Math.floor(v.x1 / CHUNK_W)); cx++) this.chunkAt(cx, cy, l, true);
  }

  /** Paint ahead a little: the nearest chunk not painted yet at the detail the view wants, a few steps a frame. */
  private warmAhead(until: number) {
    if (!this.warming) {
      const v = this.cam.visible(CHUNK_W);
      const cc = chunkCols(this.place);
      const cr = chunkRows(this.place);
      const mx = (v.x0 + v.x1) / 2;
      const my = (v.y0 + v.y1) / 2;
      const l = this.detailFor(this.cam.zoom);
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (let cy = Math.max(0, Math.floor(v.y0 / CHUNK_W)); cy <= Math.min(cr - 1, Math.floor(v.y1 / CHUNK_W)); cy++)
        for (let cx = Math.max(0, Math.floor(v.x0 / CHUNK_W)); cx <= Math.min(cc - 1, Math.floor(v.x1 / CHUNK_W)); cx++) {
          if (this.chunks.has(l * LEVEL + cy * 64 + cx)) continue;
          const d = Math.hypot((cx + 0.5) * CHUNK_W - mx, (cy + 0.5) * CHUNK_W - my);
          if (d < bestD) {
            bestD = d;
            best = [cx, cy];
          }
        }
      if (best) this.warming = this.newChunk(best[0], best[1], l);
    }
    const w = this.warming;
    if (!w) return;
    this.loop.discount();
    while (performance.now() < until) {
      if (w.steps.next().done) {
        this.keep(w.key, w.canvas);
        this.warming = null;
        return;
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const cam = this.cam;
    const dpr = this.dpr;
    const t0 = performance.now();
    this.sprites.beginFrame(8);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    // All dark between places: nothing else to draw. (Otherwise every pixel is painted over below,
    // ground or what lies past it, so there's no clearing the screen first.)
    if (this.fade > 0.995) {
      ctx.fillStyle = "rgb(10,8,8)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    const [ox, oy] = cam.toScreen(0, 0);
    const sh = this.shakeAmt * (this.shakeT > 0 ? 1 : 0);
    const sx = sh ? (Math.random() - 0.5) * sh : 0;
    const sy = sh ? (Math.random() - 0.5) * sh : 0;
    const z = cam.zoom;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (ox + sx), dpr * (oy + sy));
    const v = cam.visible(TILE);
    const W = this.place.cols * TILE;
    const H = this.place.rows * TILE;

    // What lies past the place's edges, where the view goes past them (zoomed well out): Bloom's
    // woods, hills, moor or sea, each strip running a little way in under the ground's edge.
    const [bx0, by0, bx1, by1] = [v.x0 - 50, v.y0 - 50, v.x1 + 50, v.y1 + 50];
    if (bx0 < 0 || by0 < 0 || bx1 > W || by1 > H) {
      if (!this.woods) this.woods = ctx.createPattern(woodlandTile(this.place.outside, this.look?.snow ?? 0), "repeat");
      ctx.fillStyle = this.woods ?? "#4f6f48";
      const inset = 4;
      const top = Math.max(by0, 0);
      const bottom = Math.min(by1, H);
      if (by0 < 0) ctx.fillRect(bx0, by0, bx1 - bx0, -by0 + inset);
      if (by1 > H) ctx.fillRect(bx0, H - inset, bx1 - bx0, by1 - H + inset);
      if (bx0 < 0 && bottom > top) ctx.fillRect(bx0, top, -bx0 + inset, bottom - top);
      if (bx1 > W && bottom > top) ctx.fillRect(W - inset, top, bx1 - W + inset, bottom - top);
    }

    // The ground, at the detail this zoom wants. Close in, a chunk not painted yet is painted on the
    // spot (walking never shows bare ground); further out, what there is of it at another detail
    // stands in while the right one is painted a little each frame, or its plain color.
    const cc = chunkCols(this.place);
    const cr = chunkRows(this.place);
    const lv = this.detailFor(z);
    for (let cy = Math.max(0, Math.floor(v.y0 / CHUNK_W)); cy <= Math.min(cr - 1, Math.floor(v.y1 / CHUNK_W)); cy++)
      for (let cx = Math.max(0, Math.floor(v.x0 / CHUNK_W)); cx <= Math.min(cc - 1, Math.floor(v.x1 / CHUNK_W)); cx++) {
        const b = this.chunkBox(cx, cy);
        const c = this.chunkAt(cx, cy, lv, false) ?? this.standIn(cx, cy, lv) ?? this.chunkAt(cx, cy, lv, lv === 0);
        if (c) ctx.drawImage(c, b.x0, b.y0, b.w, b.h);
        else {
          ctx.fillStyle = groundColor(this.place, this.look);
          ctx.fillRect(b.x0, b.y0, b.w, b.h);
        }
      }

    // What lies flat, then everything standing, back to front.
    const pieces = this.visiblePieces;
    for (const p of pieces) if (p.flat || p.wall) this.stampPiece(p, v);
    type D = { y: number; draw: () => void };
    const ds: D[] = [];
    for (const p of pieces) {
      if (p.flat || p.wall || p.over) continue;
      const s = p.sprite;
      if (p.x - s.ax > v.x1 || p.x - s.ax + s.w < v.x0 || p.y - s.ay > v.y1 || p.y - s.ay + s.h < v.y0) continue;
      ds.push({ y: p.y, draw: () => this.stampPiece(p, v, this.ghostOf(p, p.x, p.y, s)) });
    }
    for (const t of this.place.trees ?? []) {
      const x = t.tx * TILE + TILE / 2;
      const y = t.ty * TILE + TILE - 6;
      const s = treeSprite(t.kind, this.look);
      if (x - s.ax > v.x1 || x - s.ax + s.w < v.x0 || y - s.ay > v.y1 || y - s.ay + s.h < v.y0) continue;
      ds.push({
        y,
        draw: () => {
          const a = this.ghostOf(t, x, y, s);
          if (a < 0.99) {
            ctx.save();
            ctx.globalAlpha = a;
            this.sprites.stamp(ctx, s, x, y);
            ctx.restore();
          } else this.sprites.stamp(ctx, s, x, y);
        },
      });
    }
    for (const a of this.actors) {
      if (a.x < v.x0 - 60 || a.x > v.x1 + 60 || a.y < v.y0 - 80 || a.y > v.y1 + 80) continue;
      ds.push({ y: a.y, draw: () => drawActor(ctx, a, this.time) });
    }
    ds.sort((a, b) => a.y - b.y);
    for (const d of ds) d.draw();
    for (const p of pieces) if (p.over) this.stampPiece(p, v);

    for (const p of this.particles) drawParticle(ctx, p);
    this.weather.draw(ctx, this.weatherNow(), v);

    // Over everyone's heads: what they're saying, how they took it, who has something for you.
    const view = cam.visible(0);
    const room = { x0: view.x0, y0: view.y0 + cam.insetTop / z, x1: view.x1, y1: view.y1 - cam.insetBottom / z };
    for (const a of this.actors) {
      const top = a.y - heightOf(a);
      if (this.fight?.has(a)) this.hpBar(a, top - 10);
      const mark = !this.hold && !this.fight && a !== this.me ? this.hooks?.mark(a) : null;
      if (mark && !a.say) this.markOver(a.x, top - 12, mark);
      if (a.emote) drawEmote(ctx, a.emote.sign, a.emote.color, a.x + 16, top - 6, a.emote.age, a.emote.life, false);
    }
    for (const a of this.actors) {
      if (!a.say) continue;
      const k = a.say.age / a.say.life;
      const alpha = k < 0.08 ? k / 0.08 : k > 0.85 ? (1 - k) / 0.15 : 1;
      drawBubble(ctx, a.say.text, a.x, a.y - heightOf(a) - 4, { side: a === this.me ? "her" : "them", name: a === this.me ? undefined : a.name, alpha, within: room });
    }
    for (const f of this.floats) {
      const k = f.age / f.life;
      ctx.save();
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      ctx.font = `800 ${f.size}px Cinzel, Georgia, serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(30,20,16,0.85)";
      const pop = 1 + Math.max(0, 0.25 - f.age) * 1.6;
      ctx.translate(f.x, f.y);
      ctx.scale(pop, pop);
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    // The light, over it all.
    const mood = this.place.ambience?.mood ?? (this.place.theme === "inside" ? "hall" : "day");
    this.lights.render(ctx, AMBIENT[mood] ?? null, cam, dpr, this.lightsNow(), this.time);

    // A blow's flash, and the dark between places.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.flashT > 0) {
      ctx.fillStyle = `rgba(${this.flashColor},${Math.min(0.6, this.flashT)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    if (this.fade > 0.001) {
      ctx.fillStyle = `rgba(10,8,8,${this.fade})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Paint ahead with the time left.
    const left = 13 - (performance.now() - t0);
    if (left > 2) this.warmAhead(performance.now() + Math.min(6, left - 1));
  }

  private stampPiece(p: Piece, v: { x0: number; y0: number; x1: number; y1: number }, alpha = 1) {
    const s: SpriteDef = p.sprite;
    if (p.x - s.ax > v.x1 || p.x - s.ax + s.w < v.x0 || p.y - s.ay > v.y1 || p.y - s.ay + s.h < v.y0) return;
    const ghost = alpha < 0.99;
    if (ghost) {
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
    }
    this.sprites.stamp(this.ctx, s, p.x, p.y);
    if (p.fire) drawFire(this.ctx, p.x + p.fire.dx, p.y + p.fire.dy, p.fire.w, p.fire.h, this.time);
    if (ghost) this.ctx.restore();
  }

  /** How see-through to draw something tall (a gatehouse, a keep, a wall): faint while you're behind it, so you're never lost from view. */
  private ghosts = new Map<object, number>();
  private ghostOf(key: object, x: number, y: number, s: SpriteDef): number {
    const me = this.me;
    let aim = 1;
    if (s.h >= 150 && me) {
      const x0 = x - s.ax + s.w * 0.12;
      const x1 = x - s.ax + s.w * 0.88;
      const y0 = y - s.ay + s.h * 0.12;
      if (me.y < y - 4 && me.y > y0 && me.x > x0 && me.x < x1) aim = 0.4;
    }
    const was = this.ghosts.get(key) ?? 1;
    const now = was + (aim - was) * 0.16;
    if (aim === 1 && now > 0.99) this.ghosts.delete(key);
    else this.ghosts.set(key, now);
    return now;
  }

  private hpBar(a: Actor, y: number) {
    const ctx = this.ctx;
    const w = a.kind === "person" ? 40 : 32;
    const k = clamp(a.hp / a.maxHp, 0, 1);
    ctx.save();
    ctx.fillStyle = "rgba(24,18,16,0.78)";
    ctx.beginPath();
    ctx.roundRect(a.x - w / 2 - 1.5, y - 1.5, w + 3, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = a.team === "you" ? (a === this.me ? "#c9b26a" : "#9cc07a") : "#c0533e";
    ctx.beginPath();
    ctx.roundRect(a.x - w / 2, y, Math.max(0.01, w * k), 4, 2);
    ctx.fill();
    ctx.restore();
  }

  private markOver(x: number, y: number, mark: string) {
    const ctx = this.ctx;
    const bob = Math.sin(this.time * 3) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = "rgba(251,246,234,0.96)";
    ctx.strokeStyle = "rgba(140,100,50,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = mark === "!" ? "#a2442c" : "#5b6f8a";
    ctx.font = "800 11px Cinzel, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mark, 0, 0.5);
    ctx.restore();
  }

  /** Your hp and level, as the save keeps them (after a fight, a rest, a level). */
  syncMe() {
    const s = this.save;
    const m = this.me;
    m.maxHp = s.maxHp;
    m.hp = Math.min(s.hp, s.maxHp);
    m.level = s.level;
    m.arm = s.arm;
    m.shield = s.shield;
    m.colors = s.colors;
    m.look = s.look;
    m.name = s.name;
  }

  /** Put your own beast back as the save has it (after a fight). */
  restBeasts() {
    for (const a of this.actors) if (a.rec) a.rec.hp = Math.min(maxHpOf(a.rec), a.hp);
  }
}
