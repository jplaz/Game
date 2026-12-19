/*
 * Prerendered art. Each piece of art is painted once (at the screen's resolution) into
 * its own small canvas and then simply stamped each frame, so a garden full of flowers
 * costs about the same to draw as an empty one.
 */
import { paintPicture, type Ctx } from "./paint";
import { solidFrom, type Solid } from "./solid";

export type SpriteDef = {
  key: string;
  /** Size in world units. */
  w: number;
  h: number;
  /** The point that sits on the ground, measured from the sprite's top-left (world units). */
  ax: number;
  ay: number;
  /** Paints the art with (0, 0) at the sprite's top-left, in world units. */
  draw: (ctx: Ctx) => void;
  /** How deep snow settles on its top edges, in world units (when it snows). */
  snow?: number;
  /** Somewhere she can sit, or lie down (a chair, a sofa, a bed). */
  rest?: Rest;
  /**
   * A seat in the picture that she sits up on (a window seat, a stone bench, a bale of hay, a seat
   * in a railway carriage), for a place's own seat on it: facing us, how high the front edge of the
   * seat is above the picture's foot (`edge`); side-on, how high its seat is (`side`); and, where she
   * sits up on a floor of its own (a summerhouse's), how high that is (`floor`).
   */
  perch?: { edge?: number; side?: number; floor?: number };
  /** A window's glass, from the top-left (world units; an oval, for a round window): where rain runs down it on a wet day. */
  glass?: { x: number; y: number; w: number; h: number; round?: boolean };
  /** The way in, for a building she can go into: the door as it's painted, which swings open as she goes in (see DoorShape). */
  door?: DoorShape;
};

/**
 * A building's door, as it's painted in its picture: its box from the picture's top-left, in world
 * units, its foot on the threshold. A plain door is a box (`radius`: its corners rounded as they're
 * painted); `arch`, a door whose top is a shallow curve (its corners this far below the top of the
 * curve); `round`, a door with a half-circle top (an arch the width of the door). `pair`: double
 * doors, meeting in the middle; otherwise one door, hung on its left (or `hinge` right). `lean`: a
 * crooked house's lean (its walls, and the door in them, lean over by this much for every unit up).
 * `open`: a doorway that's open already (a shop's door propped open, a barn's slid back): nothing
 * to swing, only somewhere to go through.
 */
export type DoorShape = { x: number; y: number; w: number; h: number; radius?: number; arch?: number; round?: boolean; pair?: boolean; hinge?: "left" | "right"; lean?: number; open?: boolean };

/** The same picture, with its door (see DoorShape). */
export const withDoor = (def: SpriteDef, door: DoorShape): SpriteDef => ({ ...def, door });

/**
 * Somewhere she can sit or lie down in a picture, measured from its anchor (its foot). A seat:
 * where she sits, the way she faces (0 toward us, 1 away, 2 left, 3 right), and what it is
 * ("armchair"), sat `inside` or on; `backless` when there's no back to it to hide her as she sits
 * facing away (a stool); and, for a seat she sits up on facing us, how high the front edge of the
 * seat is above its foot (`edge`): her lap there, her legs hanging down from it to the ground; for a
 * seat she sits up on side-on (turned to face left or right), how high its seat is above its foot,
 * seen from the side (`side`): her lap on it, her knees forward and her legs down to the ground; and
 * `lounge`, for a seat she lies back along (a chaise longue): side-on, her back to its high end and
 * her legs out along it in front of her. A bed: where her head lies on the pillow; which way the top of
 * her head points (up, to a headboard against the wall; down, toward us; or to one side); the parts
 * of the picture that are in front of her, drawn again over her (the covers, up to her chin, the
 * quilt first; a solid headboard nearest us); anything else in front of her that can't just be drawn
 * again (brass rails before the pillows); and what it is ("bed"). `awake`: lying with her eyes
 * open (on her back on a picnic blanket, looking up at the sky).
 */
export type Rest =
  | { kind: "seat"; dx: number; dy: number; facing: 0 | 1 | 2 | 3; noun: string; inside?: boolean; backless?: boolean; edge?: number; side?: number; lounge?: boolean }
  | {
      kind: "bed";
      head: readonly [number, number];
      top: "up" | "down" | "left" | "right";
      covers: readonly (readonly [number, number, number, number])[];
      over?: (ctx: Ctx) => void;
      noun: string;
      awake?: boolean;
    };

/** A picture with a seat to sit up on in it (see SpriteDef's `perch`). */
export const seatedOn = (def: SpriteDef, edge: number, floor?: number): SpriteDef => ({ ...def, perch: { edge, ...(floor ? { floor } : {}) } });

/** The same place to rest in the picture turned the other way round (left for right). */
export function mirrorRest(rest: Rest): Rest {
  if (rest.kind === "seat") return { ...rest, dx: -rest.dx, facing: rest.facing === 2 ? 3 : rest.facing === 3 ? 2 : rest.facing };
  const over = rest.over;
  return {
    ...rest,
    head: [-rest.head[0], rest.head[1]],
    top: rest.top === "left" ? "right" : rest.top === "right" ? "left" : rest.top,
    covers: rest.covers.map(([x, y, w, h]) => [-(x + w), y, w, h] as const),
    ...(over
      ? {
          over: (ctx: Ctx) => {
            ctx.save();
            ctx.scale(-1, 1);
            over(ctx);
            ctx.restore();
          },
        }
      : {}),
  };
}

/**
 * A seasonal finish applied to every picture painted while it's set (snow, frost): worked out a
 * step at a time (each `yield` a step), so a picture painted ahead of time can be finished over a
 * few frames (see SpriteCache.warm).
 */
export type SpriteVariant = { key: string; post: (canvas: HTMLCanvasElement, scale: number, def: SpriteDef) => Generator<void, void, undefined> };

/** A picture being painted, a step at a time: done, it's the finished canvas (or null if it couldn't be). */
type Painting = Generator<void, HTMLCanvasElement | null, undefined>;

export type Sprite = { canvas: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; /** The frame it was last drawn in (the least recently drawn go first, when there are too many). */ used?: number };

/** How many pixels of pictures to keep at most (about 96 MB): past that, the ones drawn longest ago go. */
const KEEP_PIXELS = 24_000_000;

export type StampOptions = {
  alpha?: number;
  /** Mirror left-right around the anchor. */
  flip?: boolean;
  /** Lean around the anchor (radians), for swaying plants. */
  sway?: number;
  /** Grow or shrink around the anchor (used for little pops when something grows). */
  scale?: number;
  /** Squash vertically around the anchor. */
  squash?: number;
};

/** A picture's map of where it's solid has one cell for every so many of the picture's own units. */
const SOLID_CELL = 4;
/** How many pictures' maps of where they're solid to keep at most (a few kilobytes each): past that, they're all let go and made again as they're wanted. */
const KEEP_SOLIDS = 600;

/**
 * Where a picture is solid: the picture painted once more, very small, on a canvas that's quick to
 * read back. (Never read back from the picture that's drawn from: on a phone, that keeps the whole
 * game waiting. A picture that scatters its leaves or its roses by chance may scatter them a
 * little differently this second time: the same shape, but for its ragged edge.) Null where there's
 * nothing to paint on.
 */
function solidOf(def: SpriteDef): Solid | null {
  if (typeof document === "undefined") return null;
  const cols = Math.max(1, Math.ceil(def.w / SOLID_CELL));
  const rows = Math.max(1, Math.ceil(def.h / SOLID_CELL));
  const canvas = document.createElement("canvas");
  try {
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || typeof ctx.getImageData !== "function") return null;
    ctx.scale(1 / SOLID_CELL, 1 / SOLID_CELL);
    paintPicture(ctx, (c) => def.draw(c));
    return solidFrom(ctx.getImageData(0, 0, cols, rows).data, cols, rows, SOLID_CELL);
  } catch {
    return null;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export class SpriteCache {
  private readonly map = new Map<string, Sprite>();
  /** Where each picture is solid (see `solid`): worked out once for each, and kept. */
  private readonly solids = new Map<string, Solid | null>();
  private solidsThisFrame = 0;
  private budgetEnd = 0;
  private paintedThisFrame = 0;
  private pixelCount = 0;
  private frameNo = 0;
  private variant: SpriteVariant | null = null;
  /** A picture being painted ahead of time, a step at a time (see `warm`). */
  private warming: { key: string; steps: Painting } | null = null;

  constructor(private scale: number) {}

  /** Paint pictures with a seasonal finish from now on (or plain again with null). */
  setVariant(v: SpriteVariant | null) {
    if (v?.key !== this.variant?.key) this.dropWarm();
    this.variant = v;
  }

  setScale(scale: number) {
    if (Math.abs(scale - this.scale) < 0.01) return;
    this.scale = scale;
    this.map.clear();
    this.pixelCount = 0;
    this.dropWarm();
  }

  /** Let a picture part painted ahead of time go (and what it was painted on). */
  private dropWarm() {
    this.warming?.steps.return(null);
    this.warming = null;
  }

  private keyOf(def: SpriteDef) {
    const v = this.variant;
    return v ? `${def.key}~${v.key}` : def.key;
  }

  /** Allow at most `ms` of new painting this frame, so nothing stutters. */
  beginFrame(ms = 10) {
    this.budgetEnd = performance.now() + ms;
    this.paintedThisFrame = 0;
    this.solidsThisFrame = 0;
    this.frameNo++;
  }

  /** How many pictures were looked at this frame for where they're solid (work done once, and kept: see Loop.discount). */
  get solidsNow() {
    return this.solidsThisFrame;
  }

  /** Has this picture been looked at yet for where it's solid (see `solid`)? */
  hasSolid(def: SpriteDef): boolean {
    return this.solids.has(def.key);
  }

  /**
   * Where a picture is solid, for telling whether she's out of sight behind it and not just behind
   * the empty frame around it (game/see-through.ts). Worked out the first time it's asked for, one
   * new one a frame at most (it's the picture painted again, small), and kept from then on, whatever
   * size and with whatever seasonal finish the picture itself is painted. Undefined: not this frame
   * (ask again the next). Null: it can't be made here at all.
   */
  solid(def: SpriteDef): Solid | null | undefined {
    const hit = this.solids.get(def.key);
    if (hit !== undefined) return hit;
    if (this.solidsThisFrame > 0) return undefined;
    this.solidsThisFrame += 1;
    if (this.solids.size >= KEEP_SOLIDS) this.solids.clear();
    const made = solidOf(def);
    this.solids.set(def.key, made);
    return made;
  }

  has(key: string) {
    return this.map.has(key);
  }

  /** Painted already (with the season's finish, if one's set). */
  ready(def: SpriteDef): boolean {
    return this.map.has(this.keyOf(def));
  }

  /** How many pixels a picture is painted with (how much painting it is, roughly). */
  pixels(def: SpriteDef): number {
    return Math.max(1, Math.ceil(def.w * this.scale)) * Math.max(1, Math.ceil(def.h * this.scale));
  }

  /** Part way through being painted ahead of time (see `warm`). */
  get warmingNow(): boolean {
    return this.warming !== null;
  }

  /** Room to paint more ahead of time without any that have been drawn having to go. */
  get roomy(): boolean {
    return this.pixelCount < KEEP_PIXELS * 0.6;
  }

  /** How many new pictures were painted this frame. */
  get paintedNow() {
    return this.paintedThisFrame;
  }

  /** The prerendered sprite, painting it now if there is time this frame (otherwise next frame). */
  get(def: SpriteDef, force = false): Sprite | null {
    const key = this.keyOf(def);
    const hit = this.map.get(key);
    if (hit) {
      hit.used = this.frameNo;
      return hit;
    }
    // Always at least one new picture per frame, more while there's time.
    if (!force && this.paintedThisFrame > 0 && performance.now() > this.budgetEnd) return null;
    this.paintedThisFrame += 1;
    // (Wanted now, while it was being painted ahead of time: the rest of it, now.)
    const w = this.warming?.key === key ? this.warming : null;
    if (w) this.warming = null;
    const steps = w ? w.steps : this.paint(def);
    let r = steps.next();
    while (!r.done) r = steps.next();
    return r.value ? this.keep(key, def, r.value) : null;
  }

  /**
   * Paint a picture ahead of time, a step at a time: the painting itself is one step, and with a
   * seasonal finish, the finish is a few more (a band of rows each), then the copy that's drawn
   * from. True once it's painted and kept (or can't be); call again for the next step till then.
   * (One at a time: starting another lets the one part done go, to be started again if it's wanted.)
   */
  warm(def: SpriteDef): boolean {
    const key = this.keyOf(def);
    if (this.map.has(key)) return true;
    if (this.warming?.key !== key) {
      this.dropWarm();
      this.warming = { key, steps: this.paint(def) };
    }
    const w = this.warming;
    const r = w.steps.next();
    if (!r.done) return false;
    this.warming = null;
    if (r.value) this.keep(key, def, r.value);
    return true;
  }

  /**
   * A picture painted just once, at a scale of its own (with the season's finish, if one's set), and
   * not kept: for a picture made of pictures, painted a step at a time (the garden below her
   * balcony, game/garden-below.ts). Done, it's the canvas, the caller's to let go of (or null).
   */
  paintOnce(def: SpriteDef, scale: number): Painting {
    return this.paint(def, scale);
  }

  /** The painting of a picture, ready to go a step at a time (as the cache is set now: its finish; and its scale, unless another's given). */
  private paint(def: SpriteDef, scale = this.scale): Painting {
    const v = this.variant;
    return (function* (): Painting {
      const canvas = document.createElement("canvas");
      const pw = Math.max(1, Math.ceil(def.w * scale));
      const ph = Math.max(1, Math.ceil(def.h * scale));
      canvas.width = pw;
      canvas.height = ph;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      if (!v) {
        ctx.scale(scale, scale);
        paintPicture(ctx, (c) => def.draw(c));
        return canvas;
      }
      // A seasonal finish is worked out pixel by pixel, so the picture is painted and finished on
      // a canvas that's quick to read back, then copied to one that's quick to draw from. (Read
      // back from a phone's graphics chip, every new picture would keep the whole game waiting.)
      const work = document.createElement("canvas");
      let done = false;
      try {
        work.width = pw;
        work.height = ph;
        const wctx = work.getContext("2d", { willReadFrequently: true });
        if (!wctx) return null;
        wctx.scale(scale, scale);
        paintPicture(wctx, (c) => def.draw(c));
        yield;
        yield* v.post(work, scale, def);
        yield;
        ctx.drawImage(work, 0, 0);
        done = true;
        return canvas;
      } finally {
        // (Let go of at once, never left for the phone to tidy up some time: finished, or not wanted after all.)
        work.width = 0;
        work.height = 0;
        if (!done) {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
    })();
  }

  private keep(key: string, def: SpriteDef, canvas: HTMLCanvasElement): Sprite {
    const s: Sprite = { canvas, w: def.w, h: def.h, ax: def.ax, ay: def.ay, used: this.frameNo };
    this.map.set(key, s);
    this.pixelCount += canvas.width * canvas.height;
    // Keep memory in check on phones: past so many, the pictures drawn longest ago go (to be
    // painted again if they're wanted), never the ones on the screen now. (Once, they all went at
    // once, and everything in view had to be painted again together: a stall, just then.)
    if (this.pixelCount > KEEP_PIXELS) this.trim(KEEP_PIXELS * 0.75);
    return s;
  }

  /** Let the least recently drawn pictures go until there are no more than `keep` pixels of them. */
  private trim(keep: number) {
    const old = [...this.map.entries()].filter(([, s]) => (s.used ?? 0) < this.frameNo).sort((a, b) => (a[1].used ?? 0) - (b[1].used ?? 0));
    for (const [key, s] of old) {
      if (this.pixelCount <= keep) break;
      this.map.delete(key);
      this.pixelCount -= s.canvas.width * s.canvas.height;
    }
  }

  /** Stamp a sprite with its anchor at world (x, y). The context is already in world units. */
  stamp(ctx: Ctx, def: SpriteDef, x: number, y: number, o: StampOptions = {}): boolean {
    const s = this.get(def);
    if (!s) return false;
    const { alpha = 1, flip = false, sway = 0, scale = 1, squash = 1 } = o;
    ctx.save();
    ctx.translate(x, y);
    if (sway) ctx.transform(1, 0, Math.tan(sway), 1, 0, 0);
    if (scale !== 1 || flip || squash !== 1) ctx.scale(flip ? -scale : scale, scale * squash);
    if (alpha < 1) ctx.globalAlpha *= alpha;
    ctx.drawImage(s.canvas, -s.ax, -s.ay, s.w, s.h);
    ctx.restore();
    return true;
  }

  clear() {
    this.map.clear();
    this.pixelCount = 0;
    this.dropWarm();
  }
}
