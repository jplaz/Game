/*
 * The gardener: drawn fresh each frame (so they can walk, kneel, water and sit), in the
 * same painted style as everything else. The look is up to her: skin tone, hair colour
 * and style (long or short), a beard or not, a slender or broader build, what to wear and in
 * which colour (dresses, overalls, shirts and trousers, sweaters and jeans), a hat (or a
 * flower crown), and glasses.
 */
import { shade } from "../engine/core";
import { curve, ellipse, line, shadow, type Ctx } from "../engine/paint";
import type { Rest, SpriteCache, SpriteDef } from "../engine/sprites";
import { P } from "./palette";

/*
 * (Throne Bound: Bloom's knitting, Christmas and vintage wardrobes are left behind; in their
 * place one hook, `wear`, lets the game add clothes of its own, drawn in this same hand.)
 */
export type Fitting = { top: number; hem: number; halfTop: number; side: boolean; back: boolean; step: number; sit: boolean; skin: string };
export type Wardrobe = {
  /** Draws the clothes for `outfit` if they're the wardrobe's own: their sleeves, and whether short or bare. */
  draw: (ctx: Ctx, look: Look, color: string, fit: Fitting) => { sleeve: string; short?: boolean; bare?: boolean } | null;
  legs: (outfit: number, skin: string, color: string) => string | null;
  shoe: (outfit: number) => string | null;
  /** Clothes long enough to hang on down over the knees, sitting. */
  long: (outfit: number) => boolean;
  /** Draws hat `kind` if it's the wardrobe's own. */
  hat: (ctx: Ctx, kind: number, hy: number, side: boolean, back: boolean, look: Look) => boolean;
};
const wardrobe: Wardrobe = { draw: () => null, legs: () => null, shoe: () => null, long: () => false, hat: () => false };
export function wear(more: Partial<Wardrobe>) {
  Object.assign(wardrobe, more);
}

// Saves refer to these by position, so new choices only ever go on the end.
export const SKINS = ["#f6dcc8", "#efc6a6", "#dba37e", "#b27c58", "#7e5338", "#e6b48f", "#9a6847", "#5c3b29"] as const;
/** The skin tones from lightest to deepest, as the picker shows them. */
export const SKIN_ORDER = [0, 1, 5, 2, 3, 6, 4, 7] as const;
export const HAIRS = ["#8b4a2f", "#5b3a28", "#d8b46e", "#2e2622", "#b4602e", "#bdb5ab", "#ead39c", "#c47a55", "#d79fa9"] as const;
export const HAIR_NAMES = ["Auburn", "Chestnut", "Honey", "Black", "Copper", "Silver", "Flaxen", "Strawberry", "Rose"] as const;
export const STYLES = ["Bun", "Long", "Bob", "Braid", "Curls", "Pixie", "Two braids", "Waves", "Ponytail", "Short", "Crop", "Side part", "Tousled", "Buzz cut", "Bald", "Half up", "Long curls", "Pigtails", "Low bun", "Shoulder length"] as const;
/** The short styles (kept close to the head, with nothing behind): "Short" to "Bald". A man's quick start begins at the first. */
export const FIRST_SHORT_STYLE = 9;
export const isShortStyle = (style: number) => style >= FIRST_SHORT_STYLE && style <= 14;
export const OUTFITS = ["Dress", "Overalls", "Smock", "Cardigan", "Winter coat", "Raincoat", "Shirt and slacks", "Sweater and jeans", "Checked shirt", "Work jacket", "Sundress", "Long skirt", "Pinafore", "Tea dress", "Sweater and skirt"] as const;
/** A man's clothes (a shirt or sweater over trousers or jeans): "Shirt and slacks" to "Work jacket". A man's quick start begins at the first. */
export const FIRST_MENS_OUTFIT = 6;
export const isMensOutfit = (outfit: number) => outfit >= FIRST_MENS_OUTFIT && outfit <= 9;
export const BEARDS = ["No beard", "Stubble", "Short beard", "Full beard", "Mustache"] as const;
export const BUILDS = ["Slender", "Broad"] as const;
const RAINCOAT = "#e8c14a";
export const DRESSES = [P.sage, "#d9a3a8", P.lavender, P.sky, "#e7d6b0", "#d6b066", "#cf8d70", "#a385a8", "#7f9a62", "#ecd486", P.coral, "#56658c", "#efc6c1", "#6b9b96", "#a5566a"] as const;
export const DRESS_NAMES = ["Sage", "Dusty rose", "Lavender", "Soft blue", "Oat", "Mustard", "Terracotta", "Plum", "Moss", "Butter", "Coral", "Navy", "Blush", "Teal", "Berry"] as const;
export const HATS = ["No hat", "Straw sun hat", "Flower crown", "Headscarf", "Knit hat", "Ribbon", "Flowers in hair", "Beret", "Floppy sun hat"] as const;
/** The hats a man's quick start takes off (the flower crown, the headscarf, the ribbon, flowers in the hair, the floppy hat). */
const SOFT_HATS: ReadonlySet<number> = new Set([2, 3, 5, 6, 8]);

/**
 * The gardener's look. Each is a position in its list above (so saves keep their meaning as
 * new choices are added on the end); `beard` and `build` came later, and a look without them
 * has no beard and the slender build, just as before.
 */
export type Look = {
  skin: number;
  hair: number;
  style: number;
  dress: number;
  hat: number;
  outfit?: number;
  glasses?: number;
  beard?: number;
  build?: number;
  /** A knitted scarf or hat, in these stripes (from the bottom up, or end to end). */
  knit?: { hat?: readonly string[]; scarf?: readonly string[] };
  /** Any color for the clothes, in place of `dress` (a house's colors). */
  tint?: string;
  /** Any color for the hair, in place of `hair`. */
  hairTint?: string;
  /** A cloak over the shoulders, in this color (fur-trimmed with `fur`). */
  cloak?: string;
  fur?: boolean;
};
export const DEFAULT_LOOK: Look = { skin: 1, hair: 0, style: 0, dress: 0, hat: 1, outfit: 0, glasses: 0 };

/** A quick start for a woman, or a man: sensible choices to begin from (every option stays open). */
export function startAs(look: Look, as: "woman" | "man"): Look {
  if (as === "man") {
    const hat = SOFT_HATS.has(look.hat) ? 0 : look.hat;
    return { ...look, style: isShortStyle(look.style) ? look.style : FIRST_SHORT_STYLE, outfit: isMensOutfit(look.outfit ?? 0) ? look.outfit : FIRST_MENS_OUTFIT, build: 1, beard: look.beard ?? 0, hat };
  }
  return { ...look, style: isShortStyle(look.style) ? 0 : look.style, outfit: isMensOutfit(look.outfit ?? 0) ? 0 : look.outfit, build: 0, beard: 0 };
}
/** Which of the quick starts a look is closest to (by build). */
export const lookIs = (look: Look): "woman" | "man" => ((look.build ?? 0) === 1 ? "man" : "woman");

const positions = (n: number, keep: (i: number) => boolean) => Array.from({ length: n }, (_, i) => i).filter(keep);
/** The choices in the order the picker shows them: hers first for a woman, his first for a man (each list stays in its own order). */
export const styleOrder = (as: "woman" | "man") => [...positions(STYLES.length, (i) => isShortStyle(i) === (as === "man")), ...positions(STYLES.length, (i) => isShortStyle(i) !== (as === "man"))];
export const outfitOrder = (as: "woman" | "man") => [...positions(OUTFITS.length, (i) => isMensOutfit(i) === (as === "man")), ...positions(OUTFITS.length, (i) => isMensOutfit(i) !== (as === "man"))];

/** A surprise: a woman or a man, in any combination (she can always change it). */
export function randomLook(r: () => number = Math.random): Look {
  const pick = (n: number) => Math.floor(r() * n);
  const from = (list: readonly number[]) => list[pick(list.length)]!;
  const glasses = r() < 0.25 ? 1 : 0;
  const base = { skin: pick(SKINS.length), hair: pick(HAIRS.length), dress: pick(DRESSES.length), glasses };
  if (r() < 0.5) {
    const hats = [0, 0, 1, 4, 7];
    return { ...base, style: from(positions(STYLES.length, isShortStyle)), outfit: r() < 0.8 ? from(positions(OUTFITS.length, isMensOutfit)) : pick(FIRST_MENS_OUTFIT), hat: from(hats), build: 1, beard: r() < 0.55 ? pick(BEARDS.length) : 0 };
  }
  return { ...base, style: from(positions(STYLES.length, (i) => !isShortStyle(i))), outfit: from(positions(OUTFITS.length, (i) => !isMensOutfit(i))), hat: pick(HATS.length), build: 0, beard: 0 };
}

/** 0 = facing us, 1 = away, 2 = left, 3 = right. */
export type Facing = 0 | 1 | 2 | 3;
/** (`smell`: kneeling down to a flower, eyes closed, breathing it in.) */
export type Action = "cast" | "water" | "kneel" | "pick" | "sit" | "hold" | "smell" | null;
export type Pose = {
  facing: Facing;
  walk: number;
  moving: boolean;
  action: Action;
  t: number;
  time: number;
  /** With "hold" (facing us): what she's holding up, drawn between her hands (which then go over it). */
  held?: (ctx: Ctx, left: readonly [number, number], right: readonly [number, number]) => void;
  /**
   * Sitting with something in her hands (a cup, a book), facing us or side-on: how far apart her
   * hands are round it, how high it's lifted (0 resting in her lap, 1 up by her chin), and how to
   * draw it, centered at x, y (her hands then go over it).
   */
  lap?: { spread: number; lift: number; draw: (ctx: Ctx, x: number, y: number, side: boolean) => void };
  /**
   * Sitting side-on on her bicycle (measured from where she sits, facing forward to the left):
   * how far around the pedals have turned, where they turn and how far out, and where her hand
   * is on the handlebars. Her legs go down to the pedals and around with them.
   */
  cycle?: { pedal: number; crank: readonly [number, number]; r: number; grip: readonly [number, number] };
  /**
   * Side-on, reaching out with her hand (to brush a cat, say): where it goes, measured from her
   * feet as she's drawn facing left (so forward is to the left), and what she has in it, drawn
   * there (her hand then goes over it). With her back to us, it's her right hand (on the right as
   * we see her), measured from her feet the same way.
   */
  reach?: { at: readonly [number, number]; draw: (ctx: Ctx, x: number, y: number) => void; front?: boolean };
  /**
   * (Throne Bound.) Anything carried, drawn last in the figure's own frame (so side-on facing right
   * it's mirrored with them): a sword, a shield. Given where the hands are and the shoulders.
   */
  gear?: (ctx: Ctx, at: { hands: readonly (readonly [number, number])[]; top: number; halfTop: number; hy: number; side: boolean; back: boolean; skin: string }) => void;
  /** Out in the rain, standing or walking: her umbrella up over her head, in one hand (`open`, from 0, furled, to 1, as she puts it up). */
  umbrella?: { open: number };
  /**
   * Sitting up on something, facing us or side-on (a bench, a chair, a sofa): see Perched. (Without
   * it, sitting on the ground: on a blanket, the grass, the sand.)
   */
  perch?: Perched;
};

/**
 * Sitting up on a seat, facing us: how high the front edge of the seat is above where she's drawn
 * (`lap`: her lap is there, at the edge of the seat), and how far below where she's drawn the
 * ground in front of it is (`ground`: where her shoes rest, if her legs reach; up on anything
 * higher, a window seat or a bar stool, her feet dangle). Side-on, `lap` is how high the seat is
 * under her (her knees out in front of her, over its edge). `lounge`: side-on on a seat she lies
 * back along (a chaise longue), her back to its high end and her legs out along it in front of her.
 */
export type Perched = { lap: number; ground: number; lounge?: boolean };

const at = <T>(list: readonly T[], i: number) => list[((i % list.length) + list.length) % list.length]!;
const SHIRT = "#f4ecdb";
const TROUSERS = "#8f7b69";
const SKIRT = "#b9a68c";
/** For a man's clothes: dark trousers, jeans, khakis, and his boots. */
const SLACKS = "#575a60";
const JEANS = "#5b7493";
const KHAKI = "#a48f6c";
const BOOTS = "#4a392c";
/** Warm tights (under a pinafore, or a sweater and skirt), and the sweater's pleated skirt. */
const TIGHTS = "#5d5053";
const PLEATS = "#8c6e58";
/** A work jacket is a canvas one, in a muted take on the chosen color. */
const jacketOf = (col: string) => shade(col, -0.14);

/** Her umbrella's panels: poppy red and cream, by turns. */
export const UMBRELLA_COLORS = ["#cf5a4e", "#f2e4c8"] as const;
/** Where her umbrella is: her hand on its stick, the middle of its rim, how it leans, and how far it's open. */
type Brolly = { hand: readonly [number, number]; cx: number; rim: number; tilt: number; open: number };
function brollyAt(open: number, side: boolean, back: boolean, top: number, halfTop: number): Brolly {
  const k = Math.max(0, Math.min(1, open));
  if (side) return { hand: [-3, top + 12], cx: -3, rim: top - 25, tilt: -0.1, open: k };
  if (back) return { hand: [2.5, top - 4], cx: 1.5, rim: top - 25, tilt: 0.04, open: k };
  return { hand: [halfTop + 1.5, top + 12], cx: 5, rim: top - 25, tilt: 0.08, open: k };
}
/** How tall its canopy is, furled (thin and tall) to open (wide and low). */
const brollyHeight = (b: Brolly) => 22 - 5 * b.open;
/** The very top of it. */
function brollyApex(b: Brolly): [number, number] {
  const h = brollyHeight(b);
  return [b.cx + h * Math.sin(b.tilt), b.rim - h * Math.cos(b.tilt)];
}
/** Its stick, from her hand up to the top of it, and (in her hand) its crook, curling around below. */
function brollyStick(ctx: Ctx, b: Brolly, hx: number, hy: number, crook = true) {
  const [ax, ay] = brollyApex(b);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#5a4a3e";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(hx, hy + (crook ? 4 : 0));
  ctx.lineTo(ax, ay);
  ctx.stroke();
  if (crook) {
    ctx.strokeStyle = "#7a5034";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 2);
    ctx.lineTo(hx + 0.2, hy + 6);
    ctx.quadraticCurveTo(hx + 0.6, hy + 9.5, hx - 2.4, hy + 9.4);
    ctx.quadraticCurveTo(hx - 4.4, hy + 9.2, hx - 4.2, hy + 7.2);
    ctx.stroke();
  }
  ctx.restore();
}
/** Its canopy: panels in turn red and cream from the top down to the rim's scallops, its ribs, and the tip on top. */
function brollyTop(ctx: Ctx, b: Brolly) {
  const R = 4 + 21 * b.open;
  const H = brollyHeight(b);
  const n = 5;
  const tips: (readonly [number, number])[] = [];
  // (The rim, seen a little from above: the tips in the middle a little lower, nearer us.)
  for (let i = 0; i < n; i++) tips.push([-R + (2 * R * i) / (n - 1), Math.sin((i / (n - 1)) * Math.PI) * 3.5 * b.open]);
  const rib = (x: number, y: number) => [x * 0.92, -H * 0.42 + y * 0.3] as const;
  ctx.save();
  ctx.translate(b.cx, b.rim);
  ctx.rotate(b.tilt);
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = tips[i]!;
    const [x1, y1] = tips[i + 1]!;
    const [c0x, c0y] = rib(x0, y0);
    const [c1x, c1y] = rib(x1, y1);
    const panel = new Path2D();
    panel.moveTo(0, -H);
    panel.quadraticCurveTo(c0x, c0y, x0, y0);
    panel.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 3 * b.open, x1, y1);
    panel.quadraticCurveTo(c1x, c1y, 0, -H);
    panel.closePath();
    ctx.fillStyle = UMBRELLA_COLORS[i % 2]!;
    ctx.fill(panel);
    // (The panels around at the sides in a little shade.)
    const edge = Math.abs((i + 0.5) / (n - 1) - 0.5) * 2;
    ctx.fillStyle = `rgba(48,30,28,${0.05 + edge * 0.15})`;
    ctx.fill(panel);
  }
  ctx.strokeStyle = "rgba(70,44,38,0.5)";
  ctx.lineWidth = 0.7;
  for (const [x, y] of tips) {
    const [cx, cy] = rib(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -H);
    ctx.quadraticCurveTo(cx, cy, x, y);
    ctx.stroke();
  }
  // A sheen of wet on it, and its tip.
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.ellipse(-R * 0.3, -H * 0.62, R * 0.3, H * 0.16, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a3b30";
  for (const [x, y] of tips) {
    ctx.beginPath();
    ctx.arc(x, y + 0.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#4a3b30";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -H);
  ctx.lineTo(0, -H - 3.4);
  ctx.stroke();
  ctx.restore();
}

export function drawCharacter(ctx: Ctx, x: number, y: number, look: Look, pose: Pose) {
  const skin = at(SKINS, look.skin);
  const hair = look.hairTint ?? at(HAIRS, look.hair);
  const dress = look.tint ?? at(DRESSES, look.dress);
  const outfit = (((look.outfit ?? 0) % OUTFITS.length) + OUTFITS.length) % OUTFITS.length;
  const broad = (look.build ?? 0) === 1;
  const step = pose.moving ? Math.sin(pose.walk * Math.PI * 2) : 0;
  const bob = pose.moving ? Math.abs(Math.cos(pose.walk * Math.PI * 2)) * 1.6 : Math.sin(pose.time * 1.6) * 0.4;
  const low = pose.action === "kneel" || pose.action === "smell" ? 9 * Math.sin(Math.min(1, pose.t * 3) * Math.PI * 0.5) : pose.action === "sit" ? 11 : pose.action === "pick" ? 5 * Math.sin(pose.t * Math.PI) : 0;

  const side = pose.facing === 2 || pose.facing === 3;
  const back = pose.facing === 1;
  const cycle = pose.action === "sit" && side ? pose.cycle : undefined;
  // Sitting up on a seat: all of her above her knees up on it, and her legs down from there.
  // Facing us, her lap at its front edge; side-on, her lap on it and her knees forward over its
  // front edge. (With her back to us, it's hidden by her.)
  const perch = pose.action === "sit" && !back && !cycle ? pose.perch : undefined;
  const lift = perchLift(perch);
  const feet = perch ? perchedFeet(perch, side) : 0;
  // (Lying back along a chaise longue: her legs are up on it with her.)
  const lounge = side && Boolean(perch?.lounge);
  // (On her bicycle, it's the bicycle's shadow on the ground; up on a seat, just a little one under
  // her shoes, if they're on the ground: the seat has its own. Side-on, her shoes are out in front.)
  if (perch) {
    if (!lounge && feet >= perch.ground) shadow(ctx, x + (side ? (pose.facing === 3 ? 1 : -1) * (SIDE_KNEE + 0.6) : 0), y + feet + 1.6, 7.5, 2.2, 0.22);
  } else if (!cycle) shadow(ctx, x, y + 1, 12, 4, 0.3);
  ctx.save();
  ctx.translate(x, y);
  if (pose.facing === 3) ctx.scale(-1, 1);
  const by = -bob + low;

  // Feet (green wellies with the raincoat; boots with a man's clothes; the right shoes with each of Second Bloom's vintage clothes).
  const shoe = wardrobe.shoe(look.outfit ?? 0) ?? (outfit === 5 ? "#5f7a52" : isMensOutfit(outfit) ? BOOTS : "#6b4e3c");
  if (cycle) {
    // On her bicycle: her legs go down to the pedals and around with them (drawn first, so her
    // skirt or her coat falls over the tops of them).
    pedaling(ctx, cycle, legColor(outfit, wardrobe.legs(look.outfit ?? 0, skin, dress), dress, skin), shoe, by - 19);
  } else if (perch) {
    // Her legs, from her knees (just under the hem of what she's wearing, which comes after) down
    // to her shoes; and then the rest of her, up on the seat. (A long skirt or a long dress hangs on
    // down over her knees.) Side-on, her thighs along the seat first, out to her knees.
    const legs = legColor(outfit, wardrobe.legs(look.outfit ?? 0, skin, dress), dress, skin);
    const drape = (look.outfit ?? 0) === 11 || wardrobe.long(look.outfit ?? 0) ? dress : undefined;
    if (lounge) loungeLegs(ctx, legs, shoe, perch.lap, drape);
    else if (side) sideLegs(ctx, legs, shoe, perch.lap, feet, drape);
    else perchedLegs(ctx, legs, shoe, -perch.lap - KNEE_UNDER, feet, drape);
    ctx.translate(0, -lift);
    // (Lying back: all of her above her lap leans back from there, onto the high end behind her.)
    if (lounge) {
      ctx.translate(0, -SEATED_LAP);
      ctx.rotate(LOUNGE_LEAN);
      ctx.translate(0, SEATED_LAP);
    }
  } else if (pose.action === "sit") {
    ctx.fillStyle = shoe;
    ctx.beginPath();
    ctx.ellipse(side ? -6 : -4, -2, 3.4, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(side ? -2 : 4, -1, 3.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (side) {
    ctx.fillStyle = shoe;
    ctx.beginPath();
    ctx.ellipse(-3 + step * 4, -1.5, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(1 - step * 4, -1.5, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = shoe;
    ctx.beginPath();
    ctx.ellipse(-4, -1.5 - Math.max(0, step) * 2.5, 3.2, 2.3, 0, 0, Math.PI * 2);
    ctx.ellipse(4, -1.5 - Math.max(0, -step) * 2.5, 3.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // What she's wearing.
  const top = -38 + by;
  const hy = top - 9;
  // Long hair is painted behind the body, leaving the neckline and shoulders clear.
  if (!back) hairBehind(ctx, look.style, hair, hy, side);
  // (On her bicycle, her skirt or coat ends at her hips, over the saddle; her legs go on down to the pedals.)
  const hem = cycle ? by - 16 : -5 + by * 0.4 + (pose.action === "sit" ? -3 : 0);
  // (A broader build has wider, squarer shoulders.)
  const halfTop = (side ? 6 : 8) + (broad ? (side ? 1.1 : 1.9) : 0);
  const fit = { top, hem, halfTop, side, back, step, sit: pose.action === "sit", skin };
  if (cycle) {
    // (Nothing of her clothes hangs down below the saddle.)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, -100, 80, by + 84.5);
    ctx.clip();
  }
  if (lounge) {
    // (Lying back, nothing of her clothes hangs down below the seat she's lying on: cut off level
    // with it, as it lies, not as she leans.)
    ctx.save();
    ctx.translate(0, -SEATED_LAP);
    ctx.rotate(-LOUNGE_LEAN);
    ctx.beginPath();
    ctx.rect(-60, -120, 120, 120.6);
    ctx.clip();
    ctx.rotate(LOUNGE_LEAN);
    ctx.translate(0, SEATED_LAP);
  }
  // (Christmas clothes from the Christmas Village come first: art/outfits-christmas.ts; then the
  // vintage clothes from Second Bloom on the green: art/outfits-vintage.ts.)
  const festive: string | null = null;
  const vintage = wardrobe.draw(ctx, look, dress, fit);
  if (vintage) {
    // (Drawn already, with its own sleeves below.)
  } else if (outfit === 1) dungarees(ctx, dress, fit);
  else if (outfit === 2) smock(ctx, dress, fit);
  else if (outfit === 3) cardigan(ctx, dress, fit);
  else if (outfit === 4) winterCoat(ctx, dress, fit);
  else if (outfit === 5) raincoat(ctx, fit);
  else if (outfit === 6) shirtAndTrousers(ctx, dress, fit);
  else if (outfit === 7) sweaterAndJeans(ctx, dress, fit);
  else if (outfit === 8) checkedShirt(ctx, dress, fit);
  else if (outfit === 9) workJacket(ctx, dress, fit);
  else if (outfit === 10) sundress(ctx, dress, fit);
  else if (outfit === 11) longSkirt(ctx, dress, fit);
  else if (outfit === 12) pinafore(ctx, dress, fit);
  else if (outfit === 13) teaDress(ctx, dress, fit);
  else if (outfit === 14) sweaterAndSkirt(ctx, dress, fit);
  else dressAndApron(ctx, dress, fit);
  if (cycle || lounge) ctx.restore();
  const sleeve = festive ?? vintage?.sleeve ?? (outfit === 1 || outfit === 11 || outfit === 12 ? SHIRT : outfit === 4 ? shade(dress, -0.18) : outfit === 5 ? RAINCOAT : outfit === 9 ? jacketOf(dress) : dress);
  // Bare arms with the sundress (and the beaded dress); short sleeves with the tea dress (and some of the vintage clothes).
  const bare = vintage ? Boolean(vintage.bare) : outfit === 10;
  const shortSleeves = vintage ? Boolean(vintage.short) : outfit === 13;

  // Arms: sleeves and hands, swinging as she walks.
  const swing = pose.moving ? step * 3 : 0;
  const reach = pose.action === "kneel" || pose.action === "pick" || pose.action === "smell" ? 1 : 0;
  // Holding something up to show it: both hands come up in front, at the height of her chest.
  const hold = pose.action === "hold" && !side && !back;
  // Sitting with a cup or a book: her hands round it, in front of her (one hand, side-on).
  const lap = pose.action === "sit" && !back && pose.lap ? pose.lap : null;
  const hands: [number, number][] = [];
  // (Side-on, the hand we see; with her back to us, her right hand, on the right as we see her.)
  const out = (side || back || pose.reach?.front) && pose.reach ? pose.reach.at : null;
  const reached: [number, number][] = [];
  // Out in the rain: her umbrella, in her right hand as we see her facing us (the hand we see,
  // side-on; held out in front of her, out of sight, with her back to us).
  const brolly = pose.umbrella && !hold && !lap && !cycle && !out ? brollyAt(pose.umbrella.open, side, back, top, halfTop) : null;
  const arm = (sx: number, dir: number, phase: number) => {
    const holds = Boolean(brolly && !back && (side || dir > 0));
    const mine = out && (side || dir > 0) ? out : null;
    const handX = holds ? brolly!.hand[0] : mine ? mine[0] : cycle ? cycle.grip[0] : hold ? sx + dir * 3 : lap ? (side ? -lap.spread - 3 : dir * lap.spread) : sx + dir * 2 + (side ? phase * 1.5 : 0) + (reach ? -dir * 3 : 0);
    const handY = holds ? brolly!.hand[1] : mine ? mine[1] : cycle ? cycle.grip[1] : hold ? top + 15 : lap ? top + 19 - lap.lift * 11 : top + 22 + (side ? 0 : phase) + reach * 6;
    const along = curve(sx, top + 4, handX, handY - 2, dir * 1.5);
    if (bare || shortSleeves) {
      line(ctx, along, shade(skin, -0.22), 5, 0.4);
      line(ctx, along, skin, 4.1, 1);
      if (shortSleeves) line(ctx, curve(sx, top + 3.6, sx + (handX - sx) * 0.36 + dir * 0.4, top + 4 + (handY - top - 6) * 0.36, dir * 0.5), sleeve, 5.8, 1);
    } else line(ctx, along, sleeve, 5, 1);
    // (Its stick, up from her hand to the top of it, and its crook below her hand.)
    if (holds) brollyStick(ctx, brolly!, handX, handY);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(handX, handY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    hands.push([handX, handY]);
    if (mine) reached.push([handX, handY]);
  };
  if (side) arm(1, 1, swing);
  else {
    arm(-halfTop - 0.5, -1, swing);
    if (pose.action !== "water") arm(halfTop + 0.5, 1, -swing);
  }
  // (With her back to us, its stick shows above her shoulders, going up to it.)
  if (brolly && back) brollyStick(ctx, brolly, brolly.hand[0], brolly.hand[1], false);
  if (pose.reach && reached[0]) {
    const [hx, hy] = reached[0];
    pose.reach.draw(ctx, hx, hy);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hold && pose.held && hands.length === 2) {
    pose.held(ctx, hands[0]!, hands[1]!);
    for (const [hx, hy] of hands) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (lap && hands.length) {
    const [ax, ay] = hands[0]!;
    const [bx, by2] = hands[hands.length - 1]!;
    // (Side-on, just in front of her hand; facing us, between her hands. Lying back, she holds it
    // level all the same: her cup stays the right way up.)
    if (lounge) {
      ctx.save();
      ctx.translate(ax - 1.5, ay - 0.5);
      ctx.rotate(-LOUNGE_LEAN);
      lap.draw(ctx, 0, 0, true);
      ctx.restore();
    } else if (side) lap.draw(ctx, ax - 1.5, ay - 0.5, true);
    else lap.draw(ctx, (ax + bx) / 2, (ay + by2) / 2 - 0.5, false);
    for (const [hx, hy] of hands) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A scarf she knitted herself, wrapped around her neck.
  const knit = knitColors(look.knit);
  if (knit.scarf) knitScarf(ctx, knit.scarf, top, side, back);

  // Head.
  const head = ellipse(side ? -0.5 : 0, hy, 9.6, 10.2);
  paint(ctx, head, skin, 0.25, 0.18);
  if (back) {
    hairBack(ctx, look.style, hair, hy);
  } else {
    // Face.
    ctx.fillStyle = "#3b2f28";
    // (Breathing in the scent of a flower, her eyes close for a moment.)
    const shut = pose.action === "smell" && pose.t > 0.2 && pose.t < 0.92;
    if (side) {
      if (shut) line(ctx, curve(-6.4, hy + 1.3, -3.6, hy + 1.3, 0.7), "#3b2f28", 0.95, 0.9);
      else {
        ctx.beginPath();
        ctx.ellipse(-5, hy + 1, 1.1, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(226,140,128,0.45)";
      ctx.beginPath();
      ctx.ellipse(-4, hy + 4.5, 2.4, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const blink = Math.sin(pose.time * 0.9) > 0.985;
      if (shut) for (const ex of [-3.6, 3.6]) line(ctx, curve(ex - 1.6, hy + 1.2, ex + 1.6, hy + 1.2, 0.8), "#3b2f28", 0.95, 0.9);
      else
        for (const ex of [-3.6, 3.6]) {
          ctx.beginPath();
          if (blink) ctx.ellipse(ex, hy + 1.5, 1.4, 0.4, 0, 0, Math.PI * 2);
          else ctx.ellipse(ex, hy + 1, 1.15, 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      ctx.fillStyle = "rgba(226,140,128,0.45)";
      for (const cx of [-5.6, 5.6]) {
        ctx.beginPath();
        ctx.ellipse(cx, hy + 4.4, 2.2, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      line(ctx, curve(-1.4, hy + 5.4, 1.4, hy + 5.4, 0.9), "#9c5f52", 0.9, 0.8);
    }
    if (look.beard) beard(ctx, look.beard, hair, hy, side);
    if (look.glasses) glasses(ctx, hy, side, look.glasses);
    // Keep face-framing hair above the jaw; trailing lengths are behind the clothes.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-32, hy - 32, 64, 40.5);
    ctx.clip();
    hairFront(ctx, look.style, hair, hy, side);
    ctx.restore();
  }
  if (knit.hat) knitHat(ctx, knit.hat, hy, side);
  else if (!wardrobe.hat(ctx, look.hat, hy, side, back, look)) headwear(ctx, look.hat, hy, side, back);
  // Her umbrella, up over her head.
  if (brolly) brollyTop(ctx, brolly);
  // (Throne Bound: a blade, a shield, whatever they carry.)
  if (pose.gear) pose.gear(ctx, { hands, top, halfTop, hy, side, back, skin });

  // The watering can, held out in front.
  if (pose.action === "water") {
    const tilt = Math.min(1, pose.t * 4) * (pose.t < 0.85 ? 1 : (1 - pose.t) / 0.15);
    drawCan(ctx, side ? -12 : 12, top + 20, side ? -1 : 1, tilt);
    if (!side) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(halfTop + 3, top + 18, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Which way she's turned, lying with the top of her head pointing up the screen, down it, or to one side. */
const LYING: Record<"up" | "down" | "left" | "right", number> = { up: 0, down: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };

/**
 * Lying down, tucked up in bed: her head on the pillow at (x, y), the top of it pointing `top` (up
 * to a headboard by the wall, down toward us, or to one side), her eyes closed and a small smile,
 * her shoulders just showing, and no hat. The covers, drawn over her afterward, hide the rest. With
 * her head toward us, her face is turned up and away, so it's her hair on the pillow that shows.
 * (`awake`: her eyes open, looking up.)
 */
export function drawResting(ctx: Ctx, x: number, y: number, look: Look, top: keyof typeof LYING, awake = false) {
  const skin = at(SKINS, look.skin);
  const hair = look.hairTint ?? at(HAIRS, look.hair);
  const dress = look.tint ?? at(DRESSES, look.dress);
  // (Drawn just as when she's standing, her head where it always is, and turned to lie with it on the pillow.)
  const hy = -47;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(LYING[top]);
  ctx.translate(0, -hy);
  if (top === "down") {
    paint(ctx, ellipse(0, hy, 9.6, 10.2), skin, 0.25, 0.18);
    hairBack(ctx, look.style, hair, hy);
    ctx.restore();
    return;
  }
  hairBehind(ctx, look.style, hair, hy, false);
  paint(ctx, ellipse(0, hy + 14, 11.5, 6), dress, 0.25, 0.3);
  paint(ctx, ellipse(0, hy, 9.6, 10.2), skin, 0.25, 0.18);
  // Eyes closed (or open, looking up), a little color in her cheeks, and a small smile.
  if (awake) {
    ctx.fillStyle = "#3b2f28";
    for (const ex of [-3.6, 3.6]) {
      ctx.beginPath();
      ctx.ellipse(ex, hy + 0.4, 1.15, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else for (const ex of [-3.6, 3.6]) line(ctx, curve(ex - 1.6, hy + 1.2, ex + 1.6, hy + 1.2, 0.8), "#3b2f28", 0.95, 0.9);
  ctx.fillStyle = "rgba(226,140,128,0.45)";
  for (const cx of [-5.6, 5.6]) {
    ctx.beginPath();
    ctx.ellipse(cx, hy + 4.4, 2.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  line(ctx, curve(-1.4, hy + 5.6, 1.4, hy + 5.6, 0.8), "#9c5f52", 0.9, 0.8);
  if (look.beard) beard(ctx, look.beard, hair, hy, false);
  if (look.glasses) glasses(ctx, hy, false, look.glasses);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-32, hy - 32, 64, 40.5);
  ctx.clip();
  hairFront(ctx, look.style, hair, hy, false);
  ctx.restore();
  ctx.restore();
}

/**
 * Her, lying on her back in the snow making a snow angel, her head at (x, y) and her feet toward
 * us: her arms out from her shoulders as far as she's swept them (`arms`: from 0, down by her
 * sides, to 1, up beside her head) and her legs apart as far as she's swept them (`legs`, from 0 to
 * 1), looking up at the sky. (Just the shape her arms and legs sweep in the snow: content/snow-angels.ts
 * and art/snow-angel.ts.)
 */
export function drawSnowAngelMaker(ctx: Ctx, x: number, y: number, look: Look, arms: number, legs: number) {
  const skin = at(SKINS, look.skin);
  const dress = at(DRESSES, look.dress);
  const outfit = (((look.outfit ?? 0) % OUTFITS.length) + OUTFITS.length) % OUTFITS.length;
  const shoe = wardrobe.shoe(look.outfit ?? 0) ?? (outfit === 5 ? "#5f7a52" : isMensOutfit(outfit) ? BOOTS : "#6b4e3c");
  const legCol = legColor(outfit, wardrobe.legs(look.outfit ?? 0, skin, dress), dress, skin);
  const deg = Math.PI / 180;
  // (As when she's standing, her feet at 0 and her head 47 above them; laid out here with her head at (x, y).)
  ctx.save();
  ctx.translate(x, y + 47);
  // Her legs, from her hips, swept apart, and her shoes at the ends of them.
  for (const side of [-1, 1]) {
    const a = (90 - side * (8 + 24 * legs)) * deg;
    const hx = side * 3;
    const fx = hx + Math.cos(a) * 15.5;
    const fy = -16 + Math.sin(a) * 15.5;
    const leg = new Path2D();
    leg.moveTo(hx, -16);
    leg.lineTo(fx, fy);
    limb(ctx, leg, legCol, 4.4);
    ctx.fillStyle = shoe;
    ctx.beginPath();
    ctx.ellipse(fx + Math.cos(a) * 1.5, fy + Math.sin(a) * 1.5, 2.6, 3.3, a - Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // What she's wearing, from her shoulders down.
  const body = new Path2D();
  body.moveTo(-7.5, -38);
  body.quadraticCurveTo(0, -40, 7.5, -38);
  body.lineTo(11, -14.5);
  body.quadraticCurveTo(0, -11, -11, -14.5);
  body.closePath();
  paint(ctx, body, dress, 0.3, 0.35);
  // Her arms, out from her shoulders as far as they've swept, her sleeves and her hands.
  for (const side of [-1, 1]) {
    const a = (side > 0 ? 80 - 150 * arms : 100 + 150 * arms) * deg;
    const sx = side * 7;
    const ex = sx + Math.cos(a) * 17.5;
    const ey = -34 + Math.sin(a) * 17.5;
    const arm = new Path2D();
    arm.moveTo(sx, -34);
    arm.lineTo(ex, ey);
    limb(ctx, arm, dress, 4.6);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(ex + Math.cos(a) * 2.2, ey + Math.sin(a) * 2.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Her head and shoulders, looking up.
  drawResting(ctx, x, y, look, "up", true);
}

/**
 * Her shape under the covers, from her shoulders to her toes, lying as in drawResting with her head
 * at (x, y) and room for her up to `reach` along the bed: a soft rise in the quilt, lit on the side
 * toward the light and shaded on the other, gently lifting and settling as she breathes (`breath`,
 * 0 to 1). (Drawn over the covers, kept within them.)
 */
export function drawTucked(ctx: Ctx, x: number, y: number, top: keyof typeof LYING, breath: number, reach = 66) {
  const a = LYING[top];
  const len = Math.max(44, Math.min(76, reach * 0.9));
  // (Along her, from her head toward her feet, on the screen.)
  const along = (d: number): [number, number] => [x - Math.sin(a) * d, y + Math.cos(a) * d];
  const rise = (d: number, across: number, length: number, shadow: number, light: number) => {
    const [cx, cy] = along(d);
    glow(ctx, cx + 2.2, cy + 2.8, across + 2, length + 2, a, "70,48,32", shadow);
    glow(ctx, cx - 1.6, cy - 1.8, across * 0.8, length * 0.85, a, "255,252,244", light);
  };
  rise(len * 0.36, 12 + breath * 0.6, len * 0.3, 0.2, 0.22 + breath * 0.06);
  rise(len * 0.7, 9, len * 0.24, 0.15, 0.16);
  rise(len * 0.94, 6.5, 4.5, 0.12, 0.16);
}

/** A soft patch of light or shade (an ellipse fading to nothing at its edge), for shapes under cloth. */
function glow(ctx: Ctx, x: number, y: number, rx: number, ry: number, angle: number, rgb: string, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.5, `rgba(${rgb},${alpha * 0.7})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Her, lying in a bed (its picture standing with its foot at ax, ay): her head on the pillow; the
 * covers over her (the bed drawn again, just where they are); her shape under them, rising and
 * falling a little as she breathes; and whatever's nearer us than her head (brass rails at the head
 * of a bed turned round).
 */
export function drawInBed(ctx: Ctx, sprites: SpriteCache, bed: SpriteDef, ax: number, ay: number, rest: Extract<Rest, { kind: "bed" }>, look: Look, breath: number) {
  const { head, top, covers, over } = rest;
  const hx = ax + head[0];
  const hy = ay + head[1];
  drawResting(ctx, hx, hy, look, top, rest.awake);
  for (const [cx, cy, cw, ch] of covers) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ax + cx, ay + cy, cw, ch);
    ctx.clip();
    sprites.stamp(ctx, bed, ax, ay);
    ctx.restore();
  }
  const quilt = covers[0];
  if (quilt) {
    const [qx, qy, qw, qh] = quilt;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ax + qx, ay + qy, qw, qh);
    ctx.clip();
    // (How far the quilt runs on from her head, the way she lies.)
    const reach = top === "up" ? ay + qy + qh - hy : top === "down" ? hy - (ay + qy) : top === "left" ? ax + qx + qw - hx : hx - (ax + qx);
    drawTucked(ctx, hx, hy, top, breath, reach);
    ctx.restore();
  }
  if (over) {
    ctx.save();
    ctx.translate(ax, ay);
    over(ctx);
    ctx.restore();
  }
}

function paint(ctx: Ctx, p: Path2D, col: string, lightAmt: number, edge = 0.4) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.fill(p);
  ctx.clip(p);
  const g = ctx.createLinearGradient(-10, -60, 10, 0);
  g.addColorStop(0, `rgba(255,255,255,${lightAmt * 0.6})`);
  g.addColorStop(0.6, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(60,40,30,${lightAmt * 0.5})`);
  ctx.fillStyle = g;
  ctx.fillRect(-20, -70, 40, 72);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = edge;
  ctx.strokeStyle = shade(col, -0.35);
  ctx.lineWidth = 0.9;
  ctx.stroke(p);
  ctx.restore();
}

/** A soft stroke with a darker edge, for legs and straps. */
function limb(ctx: Ctx, p: Path2D, col: string, w: number) {
  line(ctx, p, shade(col, -0.3), w + 1.1, 0.45);
  line(ctx, p, col, w, 1);
}

/** What color her legs are, below what she's wearing: her trousers or her tights, her wellies, or bare. */
function legColor(outfit: number, festive: string | null, dress: string, skin: string): string {
  if (festive) return festive;
  if (outfit === 1) return dress;
  if (outfit === 2) return TROUSERS;
  if (outfit === 5) return "#5f7a52";
  if (outfit === 6 || outfit === 9) return SLACKS;
  if (outfit === 7) return JEANS;
  if (outfit === 8) return KHAKI;
  if (outfit === 4 || outfit === 12 || outfit === 14) return TIGHTS;
  return skin;
}

/**
 * Her legs on her bicycle, from her hips down to the pedals (the knees bending forward), and
 * her shoes on them: the far leg first, a little in shadow, then the near one.
 */
function pedaling(ctx: Ctx, c: NonNullable<Pose["cycle"]>, col: string, shoe: string, hipY: number) {
  const THIGH = 10.5;
  const SHIN = 10;
  const hx = 0.5;
  for (const [k, tone] of [[Math.PI, -0.3], [0, 0]] as const) {
    const a = c.pedal + k;
    const px = c.crank[0] + Math.cos(a) * c.r;
    const py = c.crank[1] + Math.sin(a) * c.r;
    const full = Math.hypot(px - hx, py - hipY) || 1;
    const ux = (px - hx) / full;
    const uy = (py - hipY) / full;
    const d = Math.min(THIGH + SHIN - 0.01, full);
    const along = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
    // (The knee comes up in front of her: forward is to the left, as she's drawn.)
    const kx = hx + ux * along - uy * out;
    const ky = hipY + uy * along + ux * out;
    const leg = shade(col, tone);
    limb(ctx, curve(hx, hipY, kx, ky, 0), leg, 5.4);
    limb(ctx, curve(kx, ky, px, py, 0), leg, 4.6);
    ctx.fillStyle = shade(shoe, tone);
    ctx.beginPath();
    ctx.ellipse(px - 1, py, 3.3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Sitting: how far above where she's drawn the hem of what she's wearing comes (at her knees). */
const SEATED_LAP = 3.6;
/** Up on a seat: how far below the front edge of the seat her knees are. */
const KNEE_UNDER = 1.2;
/**
 * Up on a seat: how far her legs reach down from her knees to the middle of her shoes (about as
 * long as they are when she stands, and no longer: from anything higher, a window seat, a station
 * bench, her feet hang above the ground).
 */
const SHIN = 18;
/** ...and how much further they'll stretch to rest her feet on the ground, rather than leave them dangling just short of it. */
const STRETCH = 4;
/**
 * Side-on, her shins are as long as they are when she stands, and no longer (from her knees down to
 * the middle of her shoes): on a chair (side-on, its seat's as high as it really is, higher than its
 * front edge looks facing us) her feet don't reach the floor, and hang a little way above it.
 */
const SIDE_SHIN = 14;
/** ...and how much further they'll stretch to rest her feet on the ground, from a low seat (a log, a garden bench), rather than hang just short of it. */
const SIDE_STRETCH = 4;

/** Up on a seat, facing us or side-on (see Pose's `perch`): how much higher all of her above her knees is drawn than sitting on the ground. */
export const perchLift = (perch: Perched | undefined): number => (perch ? Math.max(0, perch.lap - SEATED_LAP) : 0);

/** Up on a seat (facing us, or `side`-on): where her shoes are, below where she's drawn (on the ground, if they reach it; otherwise dangling, higher up). */
export function perchedFeet(perch: Perched, side = false): number {
  const ground = perch.ground + 0.5;
  const reach = -perch.lap - KNEE_UNDER + (side ? SIDE_SHIN : SHIN);
  return ground - reach <= (side ? SIDE_STRETCH : STRETCH) ? ground : reach;
}

/**
 * Up on a seat, facing us: her legs from her knees (at the front edge of the seat) down to her
 * shoes, knees and feet together; a little in the shade of her lap at the top.
 */
function perchedLegs(ctx: Ctx, col: string, shoe: string, knee: number, feet: number, drape?: string) {
  const ankle = feet - 1.2;
  for (const dir of [-1, 1]) limb(ctx, curve(dir * 3.5, knee, dir * 3, ankle, 0), shade(col, -0.05), 4.4);
  // (The shade under her lap.)
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#2c2420";
  ctx.beginPath();
  ctx.ellipse(0, knee + 1.8, 7, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // A long skirt hangs on down over her knees, nearly to her ankles, its lower tier gathered as it is standing.
  if (drape) {
    const top = knee - 2.5;
    const bottom = Math.max(top + 4, feet - 2.8);
    const skirt = new Path2D();
    skirt.moveTo(-8.2, top);
    skirt.lineTo(8.2, top);
    skirt.quadraticCurveTo(9.4, (top + bottom) / 2, 9.6, bottom);
    skirt.quadraticCurveTo(0, bottom + 1.6, -9.6, bottom);
    skirt.quadraticCurveTo(-9.4, (top + bottom) / 2, -8.2, top);
    skirt.closePath();
    paint(ctx, skirt, drape, 0.42);
    ctx.save();
    ctx.clip(skirt);
    const seam = top + (bottom - top) * 0.45;
    line(ctx, curve(-10, seam, 10, seam, 1.2), shade(drape, -0.24), 1, 0.75);
    for (let x = -9.5; x <= 9.5; x += 2.6) line(ctx, curve(x, seam + 0.8, x + 0.3, seam + 3.4, 0), shade(drape, -0.18), 0.55, 0.5);
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = shade(drape, -0.35);
    ctx.fillRect(4, top, 16, bottom - top + 3);
    ctx.restore();
  }
  ctx.fillStyle = shoe;
  ctx.beginPath();
  ctx.ellipse(-3.2, feet, 3, 2.1, 0, 0, Math.PI * 2);
  ctx.ellipse(3.2, feet, 3, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Up on a seat side-on: how far in front of where she's drawn her knees come, out over the front of the seat. */
const SIDE_KNEE = 9;
/** Lying back along a chaise longue: how far back all of her above her lap leans (as she's drawn, facing left: back is to the right). */
const LOUNGE_LEAN = 0.92;

/**
 * Lying back along a seat, side-on (as she's drawn, facing left: forward is to the left): her legs
 * out along it in front of her, her lap `lap` above where she's drawn; the far leg first, a little
 * in the shade and its knee drawn up a little, and her shoes at the end of them, toes up.
 */
function loungeLegs(ctx: Ctx, col: string, shoe: string, lap: number, drape?: string) {
  const thigh = -lap - 2.4;
  const heel = -(SIDE_KNEE + SIDE_SHIN);
  // The far leg, its knee up a little.
  const far = shade(col, -0.3);
  limb(ctx, curve(-0.2, thigh - 0.9, -SIDE_KNEE - 0.5, thigh - 4.4, 0), far, 5.2);
  limb(ctx, curve(-SIDE_KNEE - 0.5, thigh - 4.4, heel + 3.4, thigh - 0.3, 0), far, 4.4);
  ctx.fillStyle = shade(shoe, -0.25);
  ctx.beginPath();
  ctx.ellipse(heel + 2.2, thigh - 1.9, 2.1, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // The near one, straight out along the seat.
  const near = shade(col, -0.04);
  limb(ctx, curve(1.5, thigh, -SIDE_KNEE, thigh + 0.2, 0), near, 5.4);
  limb(ctx, curve(-SIDE_KNEE + 0.3, thigh + 0.3, heel + 0.6, thigh + 0.5, 0), near, 4.4);
  // A long skirt lies along her legs, nearly to her ankles.
  if (drape) {
    const skirt = new Path2D();
    skirt.moveTo(3.4, thigh - 3.4);
    skirt.quadraticCurveTo(-SIDE_KNEE, thigh - 7.4, heel + 5.4, thigh - 3.2);
    skirt.quadraticCurveTo(heel + 3.6, thigh + 0.6, heel + 5, thigh + 3.5);
    skirt.lineTo(3.4, thigh + 3.3);
    skirt.closePath();
    paint(ctx, skirt, drape, 0.42);
    ctx.save();
    ctx.clip(skirt);
    const seam = heel + 5 + (3.4 - heel - 5) * 0.45;
    line(ctx, curve(seam, thigh - 8, seam - 0.6, thigh + 5, 1), shade(drape, -0.24), 1, 0.75);
    for (let y = thigh - 6; y <= thigh + 3; y += 2.4) line(ctx, curve(seam - 0.8, y, seam - 3.4, y + 0.3, 0), shade(drape, -0.18), 0.55, 0.5);
    ctx.restore();
  }
  ctx.fillStyle = shoe;
  ctx.beginPath();
  ctx.ellipse(heel - 0.6, thigh - 1.2, 2.2, 3.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Up on a seat side-on (as she's drawn, facing left: forward is to the left): her thighs along the
 * seat, her lap `lap` above where she's drawn, out to her knees over its front edge, and her legs
 * down from there to her shoes; the far leg first, a little in the shade, just beyond the near one.
 */
function sideLegs(ctx: Ctx, col: string, shoe: string, lap: number, feet: number, drape?: string) {
  const thigh = -lap - 2.4;
  const kx = -SIDE_KNEE;
  for (const [dx, dy, tone] of [
    [-1.7, -0.9, -0.3],
    [0, 0, -0.04],
  ] as const) {
    const leg = shade(col, tone);
    limb(ctx, curve(1.5 + dx, thigh + dy, kx + dx, thigh + dy + 0.3, 0), leg, 5.4);
    limb(ctx, curve(kx + dx + 0.3, thigh + dy + 1.2, kx + dx + 0.9, feet + dy - 1.3, 0), leg, 4.4);
  }
  // (The shade under her lap, at the front of the seat.)
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#2c2420";
  ctx.beginPath();
  ctx.ellipse(kx + 2.5, -lap + 1.6, 4.5, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // A long skirt hangs on down from her knees, nearly to her ankles, its lower tier gathered as it is standing.
  if (drape) {
    const top = -lap - 1.5;
    const bottom = Math.max(top + 4, feet - 2.8);
    const skirt = new Path2D();
    skirt.moveTo(kx - 3.6, top);
    skirt.lineTo(kx + 7.5, top);
    skirt.quadraticCurveTo(kx + 6.6, (top + bottom) / 2, kx + 5.8, bottom);
    skirt.quadraticCurveTo(kx + 0.6, bottom + 1.3, kx - 4.8, bottom);
    skirt.quadraticCurveTo(kx - 4.4, (top + bottom) / 2, kx - 3.6, top);
    skirt.closePath();
    paint(ctx, skirt, drape, 0.42);
    ctx.save();
    ctx.clip(skirt);
    const seam = top + (bottom - top) * 0.45;
    line(ctx, curve(kx - 6, seam, kx + 8, seam, 1), shade(drape, -0.24), 1, 0.75);
    for (let x = kx - 4.5; x <= kx + 6; x += 2.6) line(ctx, curve(x, seam + 0.8, x + 0.3, seam + 3.4, 0), shade(drape, -0.18), 0.55, 0.5);
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = shade(drape, -0.35);
    ctx.fillRect(kx + 2, top, 8, bottom - top + 3);
    ctx.restore();
  }
  // Her shoes, pointing forward: the far one first.
  for (const [dx, dy, tone] of [
    [-1.7, -0.9, -0.3],
    [0, 0, 0],
  ] as const) {
    ctx.fillStyle = shade(shoe, tone);
    ctx.beginPath();
    ctx.ellipse(kx + dx - 0.4, feet + dy, 3.7, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tapering shape along a curve (a ponytail, a plait's end, a scarf's tails). */
function taper(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w0: number, w1: number): Path2D {
  const n = 10;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
    const dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.hypot(dx, dy) || 1;
    const w = w0 + (w1 - w0) * t;
    left.push([x - (dy / len) * w, y + (dx / len) * w]);
    right.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  const p = new Path2D();
  p.moveTo(left[0]![0], left[0]![1]);
  for (const [px, py] of left.slice(1)) p.lineTo(px, py);
  for (const [px, py] of right.reverse()) p.lineTo(px, py);
  p.closePath();
  return p;
}

// ---------------------------------------------------------------------------
// Clothes

type Fit = { top: number; hem: number; halfTop: number; side: boolean; back: boolean; step: number; sit: boolean; skin: string };

/** An A-line dress with a soft hem and a little apron in front (her first outfit). */
function dressAndApron(ctx: Ctx, col: string, { top, hem, halfTop, side, back }: Fit) {
  const halfHem = side ? 11 : 13;
  const body = new Path2D();
  body.moveTo(-halfTop, top);
  body.quadraticCurveTo(-halfTop - 2, (top + hem) / 2, -halfHem, hem);
  body.quadraticCurveTo(0, hem + 3.5, halfHem, hem);
  body.quadraticCurveTo(halfTop + 2, (top + hem) / 2, halfTop, top);
  body.quadraticCurveTo(0, top - 3, -halfTop, top);
  body.closePath();
  paint(ctx, body, col, 0.45);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 3, top, 14, hem - top + 4);
  ctx.restore();
  if (!back && !side) {
    const apron = new Path2D();
    apron.moveTo(-6, top + 12);
    apron.quadraticCurveTo(-8, hem - 4, -7, hem - 1);
    apron.quadraticCurveTo(0, hem + 1.5, 7, hem - 1);
    apron.quadraticCurveTo(8, hem - 4, 6, top + 12);
    apron.closePath();
    paint(ctx, apron, "#fbf4e6", 0.2);
    // Collar.
    line(ctx, curve(-5, top + 1, 5, top + 1, 2.5), "#fbf4e6", 2.4, 0.95);
  }
}

/** Two legs from the hips to just above the shoes, as she walks. */
function legs(ctx: Ctx, col: string, waist: number, side: boolean, step: number) {
  const ankle = -3;
  if (side) {
    for (const fx of [-3 + step * 4, 1 - step * 4]) limb(ctx, curve(-1, waist + 2, fx, ankle, 0), col, 5.6);
  } else {
    limb(ctx, curve(-3.8, waist + 2, -4, ankle - Math.max(0, step) * 2.5, 0), col, 6.2);
    limb(ctx, curve(3.8, waist + 2, 4, ankle - Math.max(0, -step) * 2.5, 0), col, 6.2);
  }
  const seat = new Path2D();
  seat.roundRect(side ? -5.6 : -7.8, waist - 1, side ? 10.4 : 15.6, 8, 3);
  paint(ctx, seat, col, 0.3);
}

/** A torso shape from the shoulders down to `bottom`, flaring to `half`. */
function torso(top: number, bottom: number, halfTop: number, half: number, round = 2.5): Path2D {
  const p = new Path2D();
  p.moveTo(-halfTop, top);
  p.quadraticCurveTo(-halfTop - 2, (top + bottom) / 2, -half, bottom);
  p.quadraticCurveTo(0, bottom + round, half, bottom);
  p.quadraticCurveTo(halfTop + 2, (top + bottom) / 2, halfTop, top);
  p.quadraticCurveTo(0, top - 3, -halfTop, top);
  p.closePath();
  return p;
}

function dungarees(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const waist = top + 17;
  paint(ctx, torso(top, waist + 1, halfTop, halfTop + 1, 0.5), SHIRT, 0.35);
  legs(ctx, col, waist, side, step);
  if (back) {
    // The straps cross on her back.
    limb(ctx, curve(-5, top + 1, 4, waist, 0), col, 1.8);
    limb(ctx, curve(5, top + 1, -4, waist, 0), col, 1.8);
    return;
  }
  const bib = new Path2D();
  if (side) bib.roundRect(-4.8, top + 7, 6, waist - top - 5, 1.5);
  else bib.roundRect(-5.5, top + 7, 11, waist - top - 5, 1.5);
  paint(ctx, bib, col, 0.35);
  if (side) limb(ctx, curve(-1.5, top + 7.5, 0.5, top + 0.5, 0), col, 1.8);
  else {
    limb(ctx, curve(-4.5, top + 7.5, -halfTop + 1.5, top + 0.5, 0), col, 1.8);
    limb(ctx, curve(4.5, top + 7.5, halfTop - 1.5, top + 0.5, 0), col, 1.8);
    ctx.fillStyle = P.goldDeep;
    for (const bx of [-4.3, 4.3]) {
      ctx.beginPath();
      ctx.arc(bx, top + 8.6, 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
    const pocket = new Path2D();
    pocket.roundRect(-2.6, top + 11.5, 5.2, 4, 1);
    paint(ctx, pocket, shade(col, -0.12), 0.2);
  }
}

function smock(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const waist = top + 17;
  legs(ctx, TROUSERS, waist, side, step);
  const body = torso(top, waist + 7, halfTop, side ? 9 : 11.5);
  paint(ctx, body, col, 0.45);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 3, top, 14, waist - top + 12);
  ctx.restore();
  if (!back && !side) {
    const pocket = new Path2D();
    pocket.roundRect(1.6, top + 15, 5.6, 4.6, 1.2);
    paint(ctx, pocket, shade(col, -0.12), 0.2);
    line(ctx, curve(-4.5, top + 1, 4.5, top + 1, 2.2), shade(col, -0.25), 1.2, 0.8);
  }
}

function cardigan(ctx: Ctx, col: string, { top, hem, halfTop, side, back }: Fit) {
  const waist = top + 16;
  const halfHem = side ? 11 : 13;
  const skirt = new Path2D();
  skirt.moveTo(-halfTop - 1, waist);
  skirt.quadraticCurveTo(-halfTop - 3, (waist + hem) / 2, -halfHem, hem);
  skirt.quadraticCurveTo(0, hem + 3.5, halfHem, hem);
  skirt.quadraticCurveTo(halfTop + 3, (waist + hem) / 2, halfTop + 1, waist);
  skirt.closePath();
  paint(ctx, skirt, SKIRT, 0.35);
  const cw = halfTop + 1.5;
  const body = new Path2D();
  body.moveTo(-halfTop, top);
  body.quadraticCurveTo(-cw - 0.5, top + 10, -cw, waist + 4);
  body.lineTo(cw, waist + 4);
  body.quadraticCurveTo(cw + 0.5, top + 10, halfTop, top);
  body.quadraticCurveTo(0, top - 3, -halfTop, top);
  body.closePath();
  paint(ctx, body, col, 0.4);
  if (!back && !side) {
    // Open at the front over a cream blouse, with little buttons down one side.
    const blouse = new Path2D();
    blouse.moveTo(-2.6, top - 0.6);
    blouse.lineTo(2.6, top - 0.6);
    blouse.lineTo(1.5, waist + 4);
    blouse.lineTo(-1.5, waist + 4);
    blouse.closePath();
    paint(ctx, blouse, SHIRT, 0.2, 0.25);
    ctx.fillStyle = shade(col, -0.4);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-3.5, top + 5 + i * 5, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A ribbed hem.
  line(ctx, curve(-cw + 0.5, waist + 3.2, cw - 0.5, waist + 3.2, 0), shade(col, -0.2), 1.6, 0.8);
}

/** A long, warm coat in a deeper shade of her colour, with a knitted scarf. */
function winterCoat(ctx: Ctx, col: string, { top, hem, halfTop, side, back }: Fit) {
  const coat = shade(col, -0.18);
  const halfHem = side ? 11.5 : 13.5;
  const body = new Path2D();
  body.moveTo(-halfTop - 0.5, top);
  body.quadraticCurveTo(-halfTop - 2.5, (top + hem) / 2, -halfHem, hem + 0.5);
  body.quadraticCurveTo(0, hem + 3, halfHem, hem + 0.5);
  body.quadraticCurveTo(halfTop + 2.5, (top + hem) / 2, halfTop + 0.5, top);
  body.quadraticCurveTo(0, top - 3, -halfTop - 0.5, top);
  body.closePath();
  paint(ctx, body, coat, 0.45);
  if (!back && !side) {
    // Toggles down the front, and a belt.
    line(ctx, curve(0.5, top + 2, 0.5, hem, 0), shade(coat, -0.3), 0.9, 0.8);
    ctx.fillStyle = "#e9dcc0";
    for (let i = 0; i < 3; i++) ctx.fillRect(-2.2, top + 7 + i * 6, 4.4, 1.4);
  }
  line(ctx, curve(-halfTop - 1.5, top + 17, halfTop + 1.5, top + 17, 0), shade(coat, -0.32), 2, 0.9);
  // The scarf: wrapped twice, one end hanging down in front.
  const scarf = "#c0504d";
  line(ctx, curve(-halfTop + 0.5, top + 0.5, halfTop - 0.5, top + 0.5, 1.5), scarf, 4.2, 1);
  if (!back) {
    line(ctx, curve(side ? 1 : 3.5, top + 1, side ? 2 : 4.5, top + 13, side ? 1 : -1), scarf, 3.4, 1);
    for (let i = 0; i < 3; i++) line(ctx, curve((side ? 2 : 4.5) - 1.2 + i * 1.2, top + 13, (side ? 2 : 4.5) - 1.4 + i * 1.3, top + 15.5, 0), shade(scarf, -0.2), 0.7, 0.9);
  }
}

/** A sunny yellow raincoat with toggles (and green wellies, below). */
function raincoat(ctx: Ctx, { top, hem, halfTop, side, back }: Fit) {
  const halfHem = side ? 11 : 13;
  const body = new Path2D();
  body.moveTo(-halfTop - 0.5, top);
  body.quadraticCurveTo(-halfTop - 2.5, (top + hem) / 2, -halfHem, hem - 1);
  body.quadraticCurveTo(0, hem + 2, halfHem, hem - 1);
  body.quadraticCurveTo(halfTop + 2.5, (top + hem) / 2, halfTop + 0.5, top);
  body.quadraticCurveTo(0, top - 3, -halfTop - 0.5, top);
  body.closePath();
  paint(ctx, body, RAINCOAT, 0.5);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = shade(RAINCOAT, -0.35);
  ctx.fillRect(side ? -2 : 3, top, 14, hem - top + 4);
  ctx.restore();
  if (!back && !side) {
    ctx.fillStyle = "#7a5a2a";
    for (let i = 0; i < 3; i++) ctx.fillRect(-1.8, top + 6 + i * 6, 3.6, 1.6);
    // The hood, folded down at the collar.
    line(ctx, curve(-halfTop + 1, top + 0.5, halfTop - 1, top + 0.5, 2.5), shade(RAINCOAT, -0.12), 3, 1);
  }
}

// A man's clothes: a shirt or sweater (in the chosen color) over trousers or jeans.

/** A straight-cut top from the shoulders to `bottom` (narrowing a touch to `half`): a shirt, a sweater, a jacket. */
function straightTop(top: number, bottom: number, halfTop: number, half: number): Path2D {
  const p = new Path2D();
  p.moveTo(-halfTop, top);
  p.quadraticCurveTo(-halfTop - 0.5, (top + bottom) / 2, -half, bottom);
  p.quadraticCurveTo(0, bottom + 1, half, bottom);
  p.quadraticCurveTo(halfTop + 0.5, (top + bottom) / 2, halfTop, top);
  p.quadraticCurveTo(0, top - 2.6, -halfTop, top);
  p.closePath();
  return p;
}

/** A shirt's collar points, at the neck. */
function collar(ctx: Ctx, col: string, top: number) {
  for (const s of [-1, 1]) {
    const p = new Path2D();
    p.moveTo(s * 4.3, top - 0.8);
    p.lineTo(s * 0.5, top + 3.4);
    p.lineTo(s * 0.4, top - 0.6);
    p.closePath();
    paint(ctx, p, col, 0.3, 0.5);
  }
}

/** Buttons down the front. */
function buttons(ctx: Ctx, col: string, x: number, from: number, to: number) {
  ctx.fillStyle = col;
  for (let y = from; y < to; y += 4.2) {
    ctx.beginPath();
    ctx.arc(x, y, 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A shirt (sleeves rolled), tucked into dark trousers, with a belt. */
function shirtAndTrousers(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const waist = top + 18;
  legs(ctx, SLACKS, waist, side, step);
  const half = side ? halfTop - 0.4 : halfTop - 0.7;
  const body = straightTop(top, waist + 1.4, halfTop, half);
  paint(ctx, body, col, 0.4);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 3, top, 14, waist - top + 4);
  ctx.restore();
  line(ctx, curve(-half + 0.3, waist + 0.7, half - 0.3, waist + 0.7, 0), "#4a3528", 1.9, 1);
  if (back) {
    line(ctx, curve(-halfTop + 1.5, top + 3.5, halfTop - 1.5, top + 3.5, 0.6), shade(col, -0.2), 0.7, 0.6);
    return;
  }
  if (side) {
    buttons(ctx, shade(col, 0.5), -half + 1.2, top + 4, waist - 1);
    return;
  }
  collar(ctx, shade(col, 0.16), top);
  line(ctx, curve(0, top + 3, 0, waist, 0), shade(col, -0.22), 0.8, 0.7);
  buttons(ctx, shade(col, 0.55), 0.9, top + 5.5, waist - 1);
  ctx.fillStyle = P.goldDeep;
  ctx.fillRect(-1.3, waist - 0.2, 2.6, 1.8);
  // A pocket on the chest.
  const pocket = new Path2D();
  pocket.roundRect(-halfTop + 2.2, top + 4.5, 3.8, 3.6, 0.8);
  paint(ctx, pocket, shade(col, -0.08), 0.2, 0.45);
}

/** A crew-neck sweater, with a ribbed hem and a cable down the front, over jeans. */
function sweaterAndJeans(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const waist = top + 17;
  legs(ctx, JEANS, waist, side, step);
  const hemY = waist + 5;
  const half = halfTop + (side ? 0.2 : 0.4);
  const body = straightTop(top, hemY, halfTop, half);
  paint(ctx, body, col, 0.42);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 3.5, top, 14, hemY - top + 4);
  ctx.restore();
  // The ribbing at the hem.
  line(ctx, curve(-half + 0.4, hemY - 1.3, half - 0.4, hemY - 1.3, 0.6), shade(col, -0.14), 2.4, 0.95);
  for (let x = -half + 1.2; x < half - 0.6; x += 1.7) line(ctx, curve(x, hemY - 2.4, x, hemY - 0.2, 0), shade(col, -0.3), 0.5, 0.55);
  if (back || side) return;
  line(ctx, curve(-4.4, top + 0.2, 4.4, top + 0.2, 3), shade(col, -0.22), 2.2, 0.95);
  // A cable stitch down the middle.
  for (let y = top + 5; y < hemY - 4; y += 3.4) {
    line(ctx, curve(-1.2, y, 1.2, y + 3, 0.8), shade(col, -0.25), 0.9, 0.7);
    line(ctx, curve(1.2, y, -1.2, y + 3, -0.8), shade(col, 0.2), 0.9, 0.6);
  }
  // The jeans' pockets peek out below.
  line(ctx, curve(-6.6, hemY + 1, -3.2, hemY + 3.2, 0.6), shade(JEANS, -0.3), 0.7, 0.7);
  line(ctx, curve(6.6, hemY + 1, 3.2, hemY + 3.2, -0.6), shade(JEANS, -0.3), 0.7, 0.7);
}

/** A checked flannel shirt, worn loose over khakis. */
function checkedShirt(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const waist = top + 17;
  legs(ctx, KHAKI, waist, side, step);
  const hemY = waist + 4;
  const half = halfTop + 0.3;
  const body = straightTop(top, hemY, halfTop, half);
  paint(ctx, body, col, 0.4);
  // The checks: dark stripes both ways, a fine light line between.
  ctx.save();
  ctx.clip(body);
  const dark = shade(col, -0.42);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = dark;
  for (let x = -half - 1.6; x < half + 2; x += 4) ctx.fillRect(x, top - 3, 1.6, hemY - top + 6);
  for (let y = top + 0.8; y < hemY + 2; y += 4) ctx.fillRect(-half - 2, y, half * 2 + 4, 1.6);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = shade(col, 0.55);
  for (let x = -half + 0.6; x < half + 2; x += 4) ctx.fillRect(x, top - 3, 0.45, hemY - top + 6);
  ctx.restore();
  if (back) return;
  if (side) {
    buttons(ctx, shade(col, 0.5), -half + 1.2, top + 4, hemY - 2);
    return;
  }
  collar(ctx, shade(col, -0.08), top);
  line(ctx, curve(0, top + 3, 0, hemY, 0), shade(col, -0.3), 0.9, 0.8);
  buttons(ctx, "#efe6d4", 0.9, top + 5.5, hemY - 2);
  // Two chest pockets with flaps.
  for (const s of [-1, 1]) {
    const flap = new Path2D();
    flap.roundRect(s > 0 ? 2.4 : -6.4, top + 5, 4, 1.6, 0.6);
    paint(ctx, flap, shade(col, -0.2), 0.2, 0.4);
  }
}

/** A canvas work jacket, open over a white tee, with a corduroy collar, over dark trousers. */
function workJacket(ctx: Ctx, col: string, { top, halfTop, side, back, step }: Fit) {
  const coat = jacketOf(col);
  const waist = top + 17;
  legs(ctx, SLACKS, waist, side, step);
  const hemY = waist + 6;
  const half = halfTop + 0.8;
  const body = straightTop(top - 0.3, hemY, halfTop + 0.3, half);
  if (!back && !side) {
    // The tee showing between the fronts.
    paint(ctx, straightTop(top, hemY - 1, halfTop - 1, halfTop - 1.5), SHIRT, 0.3);
    line(ctx, curve(-2.6, top + 0.2, 2.6, top + 0.2, 1.8), shade(SHIRT, -0.15), 1.2, 0.9);
    for (const s of [-1, 1]) {
      const front = new Path2D();
      front.moveTo(s * (halfTop + 0.3), top - 0.3);
      front.quadraticCurveTo(s * (halfTop + 0.8), (top + hemY) / 2, s * half, hemY);
      front.lineTo(s * 2.4, hemY + 0.6);
      front.quadraticCurveTo(s * 2.1, top + 9, s * 3.3, top + 1.2);
      front.closePath();
      paint(ctx, front, coat, 0.42);
      // A flap pocket low down, and the corduroy collar folded back.
      const pocket = new Path2D();
      pocket.roundRect(s > 0 ? 3.4 : -3.4 - 4.6, hemY - 7, 4.6, 4.4, 0.9);
      paint(ctx, pocket, shade(coat, -0.06), 0.2, 0.5);
      line(ctx, curve(s > 0 ? 3.4 : -8, hemY - 7, s > 0 ? 8 : -3.4, hemY - 7, 0), shade(coat, -0.3), 1.1, 0.9);
      const lapel = new Path2D();
      lapel.moveTo(s * 3.3, top + 1.2);
      lapel.lineTo(s * (halfTop - 0.6), top - 0.2);
      lapel.lineTo(s * 4.6, top + 5.6);
      lapel.closePath();
      paint(ctx, lapel, "#6b4a32", 0.25, 0.4);
    }
    return;
  }
  paint(ctx, body, coat, 0.42);
  // A seam across the shoulders, and the hem's stitching.
  line(ctx, curve(-halfTop, top + 4, halfTop, top + 4, back ? 0.8 : 0.4), shade(coat, -0.25), 0.8, 0.7);
  line(ctx, curve(-half + 0.5, hemY - 1.4, half - 0.5, hemY - 1.4, 0.4), shade(coat, -0.25), 0.7, 0.7);
  if (side) {
    const pocket = new Path2D();
    pocket.roundRect(-half + 1, hemY - 7, 4.4, 4.4, 0.9);
    paint(ctx, pocket, shade(coat, -0.06), 0.2, 0.5);
    line(ctx, curve(-half + 1, top + 0.5, -half + 4, top + 3.5, 0), "#6b4a32", 2, 1);
  }
}

// More of her clothes: a sundress, a long skirt and blouse, a pinafore, a tea dress, a sweater and skirt.

/** A skirt from the waist, flaring out to a soft hem (with a scalloped edge, if it swings). */
function skirtShape(waist: number, halfWaist: number, hemY: number, halfHem: number, flare: number, scallops = 0): Path2D {
  const p = new Path2D();
  p.moveTo(-halfWaist, waist);
  p.quadraticCurveTo(-halfWaist - flare, (waist + hemY) / 2, -halfHem, hemY);
  if (scallops) {
    for (let i = 0; i < scallops; i++) {
      const x0 = -halfHem + (2 * halfHem * i) / scallops;
      const x1 = -halfHem + (2 * halfHem * (i + 1)) / scallops;
      p.quadraticCurveTo((x0 + x1) / 2, hemY + 2.8, x1, hemY);
    }
  } else p.quadraticCurveTo(0, hemY + 3, halfHem, hemY);
  p.quadraticCurveTo(halfWaist + flare, (waist + hemY) / 2, halfWaist, waist);
  p.closePath();
  return p;
}

/** Soft folds falling down a skirt, and its shadowed side. */
function folds(ctx: Ctx, col: string, p: Path2D, waist: number, hemY: number, side: boolean, n = 2) {
  ctx.save();
  ctx.clip(p);
  for (let i = -n; i <= n; i++) line(ctx, curve(i * 2.1, waist + 1.5, i * 4.4, hemY + 1, i * 0.3), shade(col, -0.24), 0.75, 0.45);
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 4, waist, 16, hemY - waist + 5);
  ctx.restore();
}

/** A little bow (at a waist, or on a collar). */
function bow(ctx: Ctx, col: string, x: number, y: number, k = 1) {
  for (const s of [-1, 1]) paint(ctx, taper(x, y, x + s * 1.5 * k, y - 1.6 * k, x + s * 2.9 * k, y + 0.3 * k, 0.55 * k, 1.05 * k), col, 0.25, 0.35);
  paint(ctx, ellipse(x, y, 0.85 * k, 0.8 * k), shade(col, -0.12), 0.2, 0.35);
}

/** A summer sundress: thin straps over bare shoulders, a fitted bodice with a bow, and a full, swingy skirt to the calf. */
function sundress(ctx: Ctx, col: string, { top, hem, halfTop, side, back, step, skin }: Fit) {
  const waist = top + 14;
  const hemY = hem - 4.5;
  legs(ctx, skin, waist + 1, side, step);
  // Her shoulders, bare above the bodice.
  paint(ctx, torso(top, top + 9, halfTop, halfTop - 0.6, 0.6), skin, 0.22, 0.16);
  const neck = top + (back ? 2.6 : 4.2);
  const halfWaist = halfTop - (side ? 0.8 : 1.6);
  const bodice = new Path2D();
  bodice.moveTo(-halfTop + 0.5, neck);
  bodice.quadraticCurveTo(-halfTop - 0.3, (neck + waist) / 2, -halfWaist, waist);
  bodice.lineTo(halfWaist, waist);
  bodice.quadraticCurveTo(halfTop + 0.3, (neck + waist) / 2, halfTop - 0.5, neck);
  if (!back && !side) {
    // A sweetheart neckline: two soft curves meeting in a little dip.
    bodice.quadraticCurveTo(halfTop * 0.5, neck - 1.8, 0, neck + 1.3);
    bodice.quadraticCurveTo(-halfTop * 0.5, neck - 1.8, -halfTop + 0.5, neck);
  } else bodice.quadraticCurveTo(0, neck + 0.6, -halfTop + 0.5, neck);
  bodice.closePath();
  paint(ctx, bodice, col, 0.4);
  const skirt = skirtShape(waist - 0.4, halfWaist, hemY, side ? 12 : 14.5, 4, side ? 4 : 5);
  paint(ctx, skirt, col, 0.45);
  folds(ctx, col, skirt, waist, hemY, side);
  // The straps.
  const strap = shade(col, -0.06);
  if (side) line(ctx, curve(-0.8, neck + 0.4, 0.2, top - 0.6, 0), strap, 1.3, 1);
  else for (const s of [-1, 1]) line(ctx, curve(s * (halfTop - 2.1), neck + 0.4, s * (halfTop - 2.7), top - 0.8, 0), strap, 1.3, 1);
  // A seam at the waist, and a bow in front.
  line(ctx, curve(-halfWaist, waist - 0.2, halfWaist, waist - 0.2, 0), shade(col, -0.2), 1.1, 0.8);
  if (!back && !side) bow(ctx, P.white, 0, waist - 0.4);
}

/** A cream blouse with a frilled collar, tucked into a long tiered skirt that reaches her ankles. */
function longSkirt(ctx: Ctx, col: string, { top, hem, halfTop, side, back }: Fit) {
  const waist = top + 15;
  const foot = hem + 1.5;
  const halfHem = side ? 11.5 : 13.5;
  const skirt = skirtShape(waist, halfTop - 0.2, foot, halfHem, 3);
  paint(ctx, skirt, col, 0.42);
  ctx.save();
  ctx.clip(skirt);
  // Two tiers, each a little fuller than the one above: their seams, and the gathers below them.
  for (const k of [0.34, 0.67]) {
    const y = waist + (foot - waist) * k;
    line(ctx, curve(-halfHem - 2, y, halfHem + 2, y, 1.2), shade(col, -0.24), 1, 0.75);
    for (let x = -halfHem; x <= halfHem; x += 2.6) line(ctx, curve(x, y + 0.8, x + 0.3, y + 3.4, 0), shade(col, -0.18), 0.55, 0.5);
  }
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = shade(col, -0.35);
  ctx.fillRect(side ? -2 : 4, waist, 16, foot - waist + 5);
  ctx.restore();
  // The blouse, tucked in at a narrow waistband.
  paint(ctx, torso(top, waist + 0.8, halfTop, halfTop - 1, 0.6), SHIRT, 0.32);
  line(ctx, curve(-halfTop + 0.7, waist + 0.5, halfTop - 0.7, waist + 0.5, 0), shade(col, -0.14), 2, 1);
  if (back) return;
  if (side) {
    paint(ctx, ellipse(-1.6, top + 1, 2.6, 1.3), shade(SHIRT, -0.03), 0.2, 0.35);
    return;
  }
  // A frilled round collar, and little buttons.
  for (let i = -2; i <= 2; i++) paint(ctx, ellipse(i * 1.75, top + 1.1 - Math.abs(i) * 0.3, 1.35, 1.1), shade(SHIRT, -0.03), 0.2, 0.35);
  buttons(ctx, shade(SHIRT, -0.4), 0, top + 4.8, waist - 1);
}

/** A pinafore dress with wide straps and a pocket, over a cream top and warm tights. */
function pinafore(ctx: Ctx, col: string, { top, hem, halfTop, side, back, step }: Fit) {
  const waist = top + 15;
  const hemY = hem - 3.5;
  legs(ctx, TIGHTS, waist, side, step);
  // The top underneath (its sleeves are her arms).
  paint(ctx, torso(top, top + 12, halfTop, halfTop - 0.4, 0.6), SHIRT, 0.3);
  const bibTop = top + (back ? 7 : 4.6);
  const bibHalf = side ? 3.6 : 5;
  const halfHem = side ? 11 : 13;
  const body = new Path2D();
  body.moveTo(-bibHalf, bibTop);
  body.lineTo(bibHalf, bibTop);
  body.quadraticCurveTo(bibHalf + 0.6, waist - 3, halfTop - 0.6, waist);
  body.quadraticCurveTo(halfTop + 2.6, (waist + hemY) / 2, halfHem, hemY);
  body.quadraticCurveTo(0, hemY + 2.8, -halfHem, hemY);
  body.quadraticCurveTo(-halfTop - 2.6, (waist + hemY) / 2, -halfTop + 0.6, waist);
  body.quadraticCurveTo(-bibHalf - 0.6, waist - 3, -bibHalf, bibTop);
  body.closePath();
  paint(ctx, body, col, 0.42);
  folds(ctx, col, body, waist, hemY, side, 1);
  if (back) {
    // The straps cross on her back.
    limb(ctx, curve(-bibHalf + 1, bibTop + 0.4, halfTop - 2, top + 0.4, 0), col, 2.2);
    limb(ctx, curve(bibHalf - 1, bibTop + 0.4, -halfTop + 2, top + 0.4, 0), col, 2.2);
    return;
  }
  const straps = side ? [0] : [-1, 1];
  for (const s of straps) {
    const sx = side ? -0.6 : s * (bibHalf - 1.3);
    limb(ctx, curve(sx, bibTop + 0.6, side ? 0.4 : s * (halfTop - 2.2), top + 0.3, 0), col, 2.3);
    ctx.fillStyle = "#efe6d4";
    ctx.beginPath();
    ctx.arc(sx, bibTop + 1.3, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  if (side) return;
  // A pocket on the front of the skirt, with its stitching.
  const pocket = new Path2D();
  pocket.roundRect(-3.4, waist + 1.6, 6.8, 4.6, 1.4);
  paint(ctx, pocket, shade(col, -0.08), 0.2, 0.45);
  line(ctx, curve(-2.8, waist + 2.6, 2.8, waist + 2.6, 0), shade(col, 0.22), 0.5, 0.7);
}

/** A tea dress in a little floral print: short sleeves, a V neck, a thin belt, and a skirt to the calf. */
function teaDress(ctx: Ctx, col: string, { top, hem, halfTop, side, back, step, skin }: Fit) {
  const waist = top + 15;
  const hemY = hem - 4;
  legs(ctx, skin, waist, side, step);
  const halfHem = side ? 11.5 : 13.5;
  const body = new Path2D();
  body.moveTo(-halfTop, top);
  body.quadraticCurveTo(-halfTop - 0.6, waist - 6, -halfTop + 1.1, waist);
  body.quadraticCurveTo(-halfTop - 3, (waist + hemY) / 2, -halfHem, hemY);
  body.quadraticCurveTo(0, hemY + 3, halfHem, hemY);
  body.quadraticCurveTo(halfTop + 3, (waist + hemY) / 2, halfTop - 1.1, waist);
  body.quadraticCurveTo(halfTop + 0.6, waist - 6, halfTop, top);
  body.quadraticCurveTo(0, top - 3, -halfTop, top);
  body.closePath();
  paint(ctx, body, col, 0.42);
  // The print: tiny flowers scattered over it (the same every time), kept within the dress.
  ctx.save();
  ctx.clip(body);
  const petals = new Path2D();
  const hearts = new Path2D();
  for (let row = 0; row * 3.9 < hemY - top + 4; row++)
    for (let c = 0; c < 7; c++) {
      const fx = -halfHem - 0.6 + c * 4.6 + (row % 2) * 2.3;
      const fy = top + 1.4 + row * 3.9;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + row;
        petals.moveTo(fx + Math.cos(a) * 0.75 + 0.55, fy + Math.sin(a) * 0.75);
        petals.arc(fx + Math.cos(a) * 0.75, fy + Math.sin(a) * 0.75, 0.55, 0, Math.PI * 2);
      }
      hearts.moveTo(fx + 0.4, fy);
      hearts.arc(fx, fy, 0.4, 0, Math.PI * 2);
    }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = shade(col, 0.55);
  ctx.fill(petals);
  ctx.fillStyle = shade(col, -0.38);
  ctx.fill(hearts);
  ctx.restore();
  folds(ctx, col, body, waist, hemY, side, 1);
  // A thin belt, with a little buckle in front.
  line(ctx, curve(-halfTop + 1, waist, halfTop - 1, waist, 0), shade(col, -0.36), 1.5, 1);
  if (back || side) return;
  ctx.fillStyle = P.goldDeep;
  ctx.fillRect(-1.1, waist - 0.9, 2.2, 1.8);
  // The V neck.
  const v = new Path2D();
  v.moveTo(-2.8, top - 0.6);
  v.lineTo(0, top + 4.6);
  v.lineTo(2.8, top - 0.6);
  v.closePath();
  paint(ctx, v, skin, 0.15, 0.1);
  line(ctx, curve(-2.9, top - 0.4, 0, top + 4.6, 0), shade(col, -0.25), 0.8, 0.8);
  line(ctx, curve(2.9, top - 0.4, 0, top + 4.6, 0), shade(col, -0.25), 0.8, 0.8);
}

/** A chunky Fair Isle sweater, cozy and a little long, over a pleated skirt and warm tights. */
function sweaterAndSkirt(ctx: Ctx, col: string, { top, hem, halfTop, side, back, step }: Fit) {
  const waist = top + 17;
  const hemY = hem - 3;
  legs(ctx, TIGHTS, waist, side, step);
  const halfHem = side ? 11 : 13;
  const skirt = new Path2D();
  skirt.moveTo(-halfTop - 0.6, waist);
  skirt.lineTo(-halfHem, hemY);
  skirt.quadraticCurveTo(0, hemY + 2, halfHem, hemY);
  skirt.lineTo(halfTop + 0.6, waist);
  skirt.closePath();
  paint(ctx, skirt, PLEATS, 0.38);
  ctx.save();
  ctx.clip(skirt);
  for (let i = -3; i <= 3; i++) line(ctx, curve(i * 2.2, waist, i * 3.9, hemY + 2, 0), shade(PLEATS, -0.3), 0.75, 0.6);
  ctx.restore();
  // The sweater: roomy, with a ribbed hem.
  const sweaterHem = waist + 3.5;
  const half = halfTop + (side ? 0.9 : 1.6);
  const body = straightTop(top - 0.2, sweaterHem, halfTop + 0.5, half);
  paint(ctx, body, col, 0.42);
  // The Fair Isle yoke: a band of little diamonds and dots around the shoulders.
  ctx.save();
  ctx.clip(body);
  const cream = "#f3ead8";
  const band = new Path2D();
  band.rect(-half - 2, top + 3.4, (half + 2) * 2, 4.4);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = shade(col, -0.22);
  ctx.fill(band);
  ctx.fillStyle = cream;
  for (let x = -half - 1; x < half + 2; x += 3.2) {
    ctx.beginPath();
    ctx.moveTo(x, top + 4);
    ctx.lineTo(x + 1.2, top + 5.6);
    ctx.lineTo(x, top + 7.2);
    ctx.lineTo(x - 1.2, top + 5.6);
    ctx.closePath();
    ctx.fill();
  }
  for (let x = -half + 0.6; x < half + 2; x += 3.2) {
    ctx.fillRect(x, top + 2.2, 0.8, 0.8);
    ctx.fillRect(x, top + 8.4, 0.8, 0.8);
  }
  ctx.restore();
  // The ribbing at the hem.
  line(ctx, curve(-half + 0.4, sweaterHem - 1.3, half - 0.4, sweaterHem - 1.3, 0.6), shade(col, -0.14), 2.4, 0.95);
  for (let x = -half + 1.2; x < half - 0.6; x += 1.7) line(ctx, curve(x, sweaterHem - 2.4, x, sweaterHem - 0.2, 0), shade(col, -0.3), 0.5, 0.55);
  if (back || side) return;
  // A soft rolled neck.
  line(ctx, curve(-4.2, top + 0.1, 4.2, top + 0.1, 2.4), shade(col, -0.12), 2.6, 1);
}

// ---------------------------------------------------------------------------
// Hair

/** Soft round curls around part of an ellipse (angles in radians). */
function curls(ctx: Ctx, col: string, cx: number, cy: number, rx: number, ry: number, from: number, to: number, r: number, n: number) {
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    const k = 0.9 + ((i * 7) % 3) * 0.08;
    paint(ctx, ellipse(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r * k, r * k * 0.96), col, 0.3, 0.28);
  }
}

/** A plait: little rounded sections, and a ribbon at the end. */
function plait(ctx: Ctx, col: string, x: number, y: number, n: number, lean = 0) {
  for (let i = 0; i < n; i++) paint(ctx, ellipse(x + lean * i, y + i * 4.1, 2.7 - i * 0.12, 2.5), col, 0.35);
  const ty = y + n * 4.1 - 1.2;
  ctx.fillStyle = P.roseDeep;
  ctx.beginPath();
  ctx.ellipse(x + lean * n - 1.5, ty, 1.5, 1, -0.4, 0, Math.PI * 2);
  ctx.ellipse(x + lean * n + 1.5, ty, 1.5, 1, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** Long wavy hair, falling behind the shoulders. */
function wavesShape(hy: number, ox: number, narrow: boolean): Path2D {
  const r = narrow ? 11 : 13;
  const p = new Path2D();
  p.moveTo(ox - 10, hy - 2);
  p.bezierCurveTo(ox - 14, hy + 4, ox - 9, hy + 9, ox - 13, hy + 15);
  p.bezierCurveTo(ox - 15, hy + 20, ox - 10, hy + 24, ox - 11, hy + 27);
  p.quadraticCurveTo(ox, hy + 30.5, ox + r - 2, hy + 27);
  p.bezierCurveTo(ox + r - 3, hy + 24, ox + r + 2, hy + 20, ox + r, hy + 15);
  p.bezierCurveTo(ox + r - 4, hy + 9, ox + r + 1, hy + 4, ox + 10, hy - 2);
  p.closePath();
  return p;
}

/** Long hair falling behind the shoulders (the long style, and half up). */
function longBehind(ctx: Ctx, col: string, hy: number, side: boolean) {
  const p = new Path2D();
  p.moveTo(-10, hy - 2);
  p.quadraticCurveTo(-13, hy + 16, -9, hy + 24);
  p.lineTo(side ? 6 : 9, hy + 24);
  p.quadraticCurveTo(side ? 9 : 13, hy + 16, 10, hy - 2);
  p.closePath();
  paint(ctx, p, col, 0.3);
}

/** A ringlet: a soft, springy curl (a little longer than it's wide) with a twist drawn into it. */
function ringlet(ctx: Ctx, col: string, x: number, y: number, r: number) {
  paint(ctx, ellipse(x, y, r * 0.8, r * 1.12), col, 0.3, 0.2);
  line(ctx, curve(x - r * 0.5, y - r * 0.55, x + r * 0.45, y + r * 0.15, r * 0.45), shade(col, -0.26), 0.55, 0.5);
  line(ctx, curve(x - r * 0.4, y + r * 0.2, x + r * 0.4, y + r * 0.8, r * 0.35), shade(col, -0.26), 0.5, 0.4);
}

/** Long curls: a fall of ringlets down past the shoulders (from in front, or from behind). */
function ringletsDown(ctx: Ctx, col: string, hy: number, ox: number, w: number, sides: readonly number[], back = false) {
  const p = new Path2D();
  p.moveTo(ox - 10, hy - 3);
  p.quadraticCurveTo(ox - w - 2, hy + 12, ox - w + 1.5, hy + 22.5);
  p.lineTo(ox + w - 1.5, hy + 22.5);
  p.quadraticCurveTo(ox + w + 2, hy + 12, ox + 10, hy - 3);
  p.closePath();
  paint(ctx, p, col, 0.3);
  if (back) {
    // Seen from behind, the curls tumble all the way down, not just at the edges.
    ctx.save();
    ctx.clip(p);
    for (let row = 0; row < 4; row++) for (let x = -w + 3 + (row % 2) * 2.4; x < w - 1; x += 4.8) ringlet(ctx, col, ox + x, hy + 4 + row * 4.6, 2.7);
    ctx.restore();
  }
  for (const s of sides) for (let i = 0; i < 7; i++) ringlet(ctx, col, ox + s * (w - 1 + (i % 2) * 1.4), hy + 1.2 + i * 3.6, 2.9);
  for (let x = -w + 3.2; x <= w - 3; x += 3.3) ringlet(ctx, col, ox + x, hy + 23 + (Math.round(x) % 2 === 0 ? 0.9 : 0), 2.7);
}

/** Shoulder length: straight hair falling to just above the shoulders, cut in a soft straight line. */
function shoulderShape(hy: number, ox: number, narrow: boolean): Path2D {
  const w = narrow ? 10.2 : 11.8;
  const p = new Path2D();
  p.moveTo(ox - 10.2, hy - 3);
  p.quadraticCurveTo(ox - w - 1.2, hy + 6, ox - w, hy + 15);
  p.quadraticCurveTo(ox, hy + 16.6, ox + w, hy + 15);
  p.quadraticCurveTo(ox + w + 1.2, hy + 6, ox + 10.2, hy - 3);
  p.closePath();
  return p;
}

/** Pigtails: a bunch tied at the side (`s` the way it falls), soft and a little wavy, with a hair tie. */
function bunch(ctx: Ctx, col: string, x: number, y: number, s: number) {
  paint(ctx, taper(x, y, x + s * 5, y + 5.4, x + s * 2.8, y + 14.5, 3.3, 1), col, 0.32);
  line(ctx, curve(x + s * 0.8, y + 2.2, x + s * 3, y + 12, s * 1.3), shade(col, -0.3), 0.6, 0.5);
  ctx.fillStyle = P.roseDeep;
  ctx.beginPath();
  ctx.ellipse(x, y, 1.7, 1.3, s * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft cap of hair parted in the middle and swept back from her face. */
function partedCap(ctx: Ctx, col: string, hy: number) {
  const cap = new Path2D();
  cap.moveTo(-10.4, hy + 2);
  cap.quadraticCurveTo(-11, hy - 12, 0, hy - 11.6);
  cap.quadraticCurveTo(11, hy - 12, 10.4, hy + 2);
  cap.quadraticCurveTo(9.6, hy - 6.4, 0.9, hy - 8.6);
  cap.lineTo(-0.9, hy - 8.6);
  cap.quadraticCurveTo(-9.6, hy - 6.4, -10.4, hy + 2);
  cap.closePath();
  paint(ctx, cap, col, 0.35);
  line(ctx, curve(0, hy - 11.4, 0, hy - 8.4, 0), shade(col, -0.35), 0.8, 0.7);
}

/** A low bun at the nape, with a little twist. */
function lowBun(ctx: Ctx, col: string, x: number, y: number, rx: number, ry: number) {
  paint(ctx, ellipse(x, y, rx, ry), col, 0.32);
  line(ctx, curve(x - rx * 0.6, y - ry * 0.2, x + rx * 0.5, y + ry * 0.35, ry * 0.6), shade(col, -0.3), 0.7, 0.55);
  line(ctx, curve(x - rx * 0.3, y - ry * 0.65, x + rx * 0.65, y - ry * 0.1, ry * 0.4), shade(col, -0.3), 0.6, 0.45);
}

function hairBehind(ctx: Ctx, style: number, col: string, hy: number, side: boolean) {
  // (Short styles have nothing hanging behind.)
  if (isShortStyle(style)) return;
  if (style === 1 || style === 15) {
    // Long hair falling behind the shoulders (half up: with the top gathered in a little knot at the crown).
    longBehind(ctx, col, hy, side);
    if (style === 15 && !side) paint(ctx, ellipse(1.5, hy - 12.2, 3.8, 2.8), col, 0.35);
  } else if (style === 3) {
    // Braid falls along the back of the shoulder, never across the throat.
    for (let i = 0; i < 4; i++) paint(ctx, ellipse(side ? 10 + i * 0.45 : 10 + i * 0.55, hy + 9 + i * 4.2, 2.8, 2.6), col, 0.35);
  } else if (style === 6) {
    for (const sx of side ? [10] : [-10, 10]) plait(ctx, col, sx, hy + 6, 4, sx < 0 ? -0.25 : 0.25);
  } else if (style === 17) {
    if (side) bunch(ctx, col, 8, hy + 1.5, 1);
    else for (const d of [-1, 1]) bunch(ctx, col, d * 9.6, hy + 2.4, d);
  } else if (style === 16) {
    ringletsDown(ctx, col, hy, side ? 1.5 : 0, side ? 10.4 : 12.4, side ? [1] : [-1, 1]);
  } else if (style === 18 && !side) {
    // The low bun shows just a little, behind her ears.
    paint(ctx, ellipse(0, hy + 3.6, 11, 4.2), col, 0.3);
  } else if (style === 19) {
    paint(ctx, shoulderShape(hy, side ? 1.5 : 0, side), col, 0.3);
  } else if (style === 4) {
    // A cloud of curls.
    if (side) {
      curls(ctx, col, 2.5, hy - 1, 11.5, 12, Math.PI * 1.22, Math.PI * 2.62, 4.9, 11);
      paint(ctx, ellipse(10, hy + 9, 4.4, 4.2), col, 0.3, 0.28);
    } else {
      curls(ctx, col, 0, hy - 1, 12, 12.4, Math.PI * 0.8, Math.PI * 2.2, 4.9, 13);
      for (const s of [-1, 1]) {
        paint(ctx, ellipse(s * 11.4, hy + 8, 4.6, 4.4), col, 0.3, 0.28);
        paint(ctx, ellipse(s * 10.2, hy + 12.4, 4, 3.8), col, 0.3, 0.28);
      }
    }
  } else if (style === 7) {
    paint(ctx, wavesShape(hy, side ? 1.5 : 0, side), col, 0.3);
  } else if (style === 8) {
    // A high ponytail, swinging behind.
    if (side) paint(ctx, taper(6.5, hy - 9, 17, hy - 6, 13, hy + 13, 3.8, 1.2), col, 0.32);
    else paint(ctx, taper(5, hy - 10, 15.5, hy - 3, 11.5, hy + 12, 3.2, 1.1), col, 0.32);
  }
}

function hairFront(ctx: Ctx, style: number, col: string, hy: number, side: boolean) {
  if (isShortStyle(style)) return shortFront(ctx, style, col, hy, side);
  if (style === 4) {
    // Curls all along the hairline instead of a swept fringe.
    paint(ctx, ellipse(side ? 1 : 0, hy - 6.5, 9.4, 5.6), col, 0.3, 0.2);
    if (side) curls(ctx, col, 1, hy - 4, 9, 8, Math.PI * 1.08, Math.PI * 2.1, 3.4, 8);
    else curls(ctx, col, 0, hy - 3.6, 9.3, 8.2, Math.PI * 0.98, Math.PI * 2.02, 3.4, 9);
    return;
  }
  if (!side && (style === 17 || style === 18 || style === 19)) partedCap(ctx, col, hy);
  else {
    // A soft cap of hair with a fringe swept to one side.
    const cap = new Path2D();
    cap.moveTo(-10.4, hy + 2);
    cap.quadraticCurveTo(-11, hy - 12, 0, hy - 11.6);
    cap.quadraticCurveTo(11, hy - 12, 10.4, hy + 2);
    if (side) {
      cap.quadraticCurveTo(7, hy - 6, -2, hy - 5);
      cap.quadraticCurveTo(-7, hy - 4, -10.4, hy + 2);
    } else {
      cap.quadraticCurveTo(8, hy - 7, 1, hy - 6);
      cap.quadraticCurveTo(-6, hy - 3.5, -10.4, hy + 2);
    }
    cap.closePath();
    paint(ctx, cap, col, 0.35);
  }
  if (style === 0) {
    paint(ctx, ellipse(side ? 5 : 0, hy - 13, 5.5, 5), col, 0.35);
  } else if (style === 2) {
    // Bob: hair down to the jaw.
    for (const sx of side ? [8] : [-9.5, 9.5]) {
      const p = new Path2D();
      p.moveTo(sx - 2.5, hy - 2);
      p.quadraticCurveTo(sx - 3, hy + 8, sx, hy + 9);
      p.quadraticCurveTo(sx + 2.5, hy + 5, sx + 2.5, hy - 2);
      p.closePath();
      paint(ctx, p, col, 0.3);
    }
  } else if (style === 3) {
    // The braid is drawn behind the shoulder.
  } else if ((style === 1 || style === 15) && !side) {
    for (const sx of [-10, 10]) line(ctx, curve(sx, hy, sx * 1.05, hy + 14, sx * 0.1), col, 4, 1);
  } else if (style === 15) {
    // Half up, from the side: the little knot at the back of the crown, with a ribbon.
    paint(ctx, ellipse(8, hy - 8.4, 3.4, 3), col, 0.35);
    bow(ctx, P.roseDeep, 7.6, hy - 6.4, 1.1);
  } else if (style === 16) {
    // Ringlets framing her face.
    for (const s of side ? [1] : [-1, 1]) for (let i = 0; i < 4; i++) ringlet(ctx, col, (side ? 8.4 : s * 10.3) + (i % 2) * s * 0.8, hy + 1 + i * 3.9, 2.5);
  } else if (style === 17) {
    if (side) bunch(ctx, col, 8, hy + 1.5, 1);
    else for (const s of [-1, 1]) bunch(ctx, col, s * 9.6, hy + 2.4, s);
  } else if (style === 18) {
    // A few soft wisps at her temples (and, from the side, the bun at the nape with a pin through it).
    if (side) {
      lowBun(ctx, col, 9.4, hy + 4.4, 4.4, 4.1);
      line(ctx, curve(6.4, hy + 1.6, 12.6, hy + 2.6, 0.4), P.goldDeep, 0.8, 1);
    } else for (const s of [-1, 1]) line(ctx, curve(s * 9.4, hy - 2, s * 9.9, hy + 4.5, s * 0.6), col, 1.1, 0.9);
  } else if (style === 19) {
    // Curtain bangs from the parting, and the hair falling to her shoulders either side of her face.
    if (!side)
      for (const s of [-1, 1]) {
        const b = new Path2D();
        b.moveTo(s * 0.5, hy - 9);
        b.quadraticCurveTo(s * 7.2, hy - 7.6, s * 8.8, hy - 0.8);
        b.quadraticCurveTo(s * 10.2, hy - 6.2, s * 6.4, hy - 10.4);
        b.closePath();
        paint(ctx, b, col, 0.35, 0.25);
      }
    for (const s of side ? [1] : [-1, 1]) {
      const x = side ? 8.2 : s * 9.6;
      const p = new Path2D();
      p.moveTo(x - s * 2.4, hy - 3);
      p.quadraticCurveTo(x - s * 3.2, hy + 8, x - s * 1.2, hy + 14.6);
      p.quadraticCurveTo(x + s * 1.6, hy + 15.6, x + s * 3.4, hy + 14);
      p.quadraticCurveTo(x + s * 3, hy + 5, x + s * 2.2, hy - 3);
      p.closePath();
      paint(ctx, p, col, 0.3);
    }
  } else if (style === 5) {
    // Pixie: short, with a little tuft and neat sides.
    paint(ctx, ellipse(side ? 1.5 : -2.5, hy - 11.2, 4.6, 2.6), col, 0.35);
    for (const sx of side ? [2.5] : [-9.6, 9.6]) paint(ctx, ellipse(sx, hy + 1.5, 1.7, 3.3), col, 0.3);
  } else if (style === 6) {
    // The two plaits are drawn behind the shoulders.
  } else if (style === 7 && !side) {
    for (const s of [-1, 1]) {
      const p = new Path2D();
      p.moveTo(s * 10.4, hy - 1);
      p.bezierCurveTo(s * 13, hy + 4, s * 9.4, hy + 9, s * 11.4, hy + 15);
      line(ctx, p, col, 3.2, 1);
    }
  } else if (style === 8) {
    // Gathered up at the crown, with a hair tie.
    paint(ctx, ellipse(side ? 5.5 : 0, hy - 12, side ? 3.6 : 4.4, 2.6), col, 0.35);
    ctx.fillStyle = P.roseDeep;
    ctx.beginPath();
    ctx.ellipse(side ? 7.2 : 4.2, hy - 10.6, 1.5, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function hairBack(ctx: Ctx, style: number, col: string, hy: number) {
  if (isShortStyle(style)) return shortBack(ctx, style, col, hy);
  if (style === 4) {
    paint(ctx, ellipse(0, hy, 12.6, 13.2), col, 0.3, 0.2);
    curls(ctx, col, 0, hy, 12.2, 12.8, 0, Math.PI * 2, 4.6, 15);
    for (const [cx, cy] of [
      [-8, 12.5],
      [0, 14],
      [8, 12.5],
    ] as const)
      paint(ctx, ellipse(cx, hy + cy, 4.4, 4), col, 0.3, 0.28);
    return;
  }
  const back = ellipse(0, hy - 1, 10.4, 11);
  paint(ctx, back, col, 0.3);
  line(ctx, curve(-4, hy - 8, -3, hy + 6, 1), shade(col, -0.3), 0.8, 0.5);
  line(ctx, curve(4, hy - 8, 3, hy + 6, -1), shade(col, -0.3), 0.8, 0.5);
  if (style === 0) paint(ctx, ellipse(0, hy - 9, 5.8, 5.4), col, 0.35);
  if (style === 1 || style === 15) {
    const p = new Path2D();
    p.moveTo(-9, hy + 2);
    p.quadraticCurveTo(-11, hy + 18, -7, hy + 25);
    p.lineTo(7, hy + 25);
    p.quadraticCurveTo(11, hy + 18, 9, hy + 2);
    p.closePath();
    paint(ctx, p, col, 0.3);
  }
  if (style === 3) for (let i = 0; i < 5; i++) paint(ctx, ellipse(0, hy + 9 + i * 4, 2.8, 2.6), col, 0.35);
  if (style === 6) for (const sx of [-5.5, 5.5]) plait(ctx, col, sx, hy + 7, 4, sx < 0 ? -0.2 : 0.2);
  if (style === 7) paint(ctx, wavesShape(hy, 0, false), col, 0.3);
  if (style === 15) {
    // The top half gathered in a little knot, with a ribbon.
    paint(ctx, ellipse(0, hy - 5.6, 4, 3.2), col, 0.35);
    bow(ctx, P.roseDeep, 0, hy - 3, 1.3);
  }
  if (style === 16) ringletsDown(ctx, col, hy, 0, 12.2, [-1, 1], true);
  if (style === 17) for (const s of [-1, 1]) bunch(ctx, col, s * 8.6, hy + 2.4, s);
  if (style === 18) lowBun(ctx, col, 0, hy + 4.8, 5.8, 4.8);
  if (style === 19) paint(ctx, shoulderShape(hy, 0, false), col, 0.3);
  if (style === 8) {
    paint(ctx, taper(0, hy - 8, 2.5, hy + 3, 0, hy + 16, 3.8, 1.2), col, 0.32);
    ctx.fillStyle = P.roseDeep;
    ctx.beginPath();
    ctx.ellipse(0, hy - 7.5, 2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The shape of a short cut on top of the head, from the front: its hairline at `line` (how far down the forehead). */
function shortCap(hy: number, line: number, lift: number, swoop: number): Path2D {
  const p = new Path2D();
  p.moveTo(-10, hy - 0.5);
  p.quadraticCurveTo(-10.8, hy - 11.6 - lift, 0, hy - 11.4 - lift);
  p.quadraticCurveTo(10.8, hy - 11.6 - lift, 10, hy - 0.5);
  p.quadraticCurveTo(9.4, hy - line + 1.4, 6.6, hy - line);
  p.quadraticCurveTo(swoop, hy - line - 2.4, -5, hy - line + 0.6);
  p.quadraticCurveTo(-9, hy - line + 1.8, -10, hy - 0.5);
  p.closePath();
  return p;
}

/** The shape of a short cut seen from the side (facing left): over the top and down to the nape. */
function shortSide(hy: number, line: number, lift: number): Path2D {
  const p = new Path2D();
  p.moveTo(-9.4, hy - line + 1.6);
  p.quadraticCurveTo(-10, hy - 12 - lift, 0.5, hy - 11.6 - lift);
  p.quadraticCurveTo(10.4, hy - 11 - lift * 0.5, 9.9, hy - 1);
  p.quadraticCurveTo(9.4, hy + 3.2, 6.8, hy + 3);
  p.quadraticCurveTo(5.2, hy + 0.4, 3.8, hy - 1.8);
  p.quadraticCurveTo(2.6, hy + 1.2, 1.3, hy + 1);
  p.quadraticCurveTo(0.6, hy - line + 0.6, -3.6, hy - line);
  p.quadraticCurveTo(-7.4, hy - line - 0.4, -9.4, hy - line + 1.6);
  p.closePath();
  return p;
}

/** Short styles, seen from the front or the side: close to the head, with neat sideburns. */
function shortFront(ctx: Ctx, style: number, col: string, hy: number, side: boolean) {
  const dark = shade(col, -0.3);
  if (style === 14) {
    // Bald, with a little left around the sides.
    if (side) {
      // A band round the back of the head, from behind the ear.
      const p = new Path2D();
      p.moveTo(3.8, hy - 1.2);
      p.quadraticCurveTo(7.8, hy - 3.4, 9.8, hy - 0.2);
      p.quadraticCurveTo(9.8, hy + 3.8, 6.9, hy + 4.4);
      p.quadraticCurveTo(7.4, hy + 1.2, 3.8, hy - 1.2);
      p.closePath();
      paint(ctx, p, col, 0.3);
    } else
      for (const s of [-1, 1]) {
        // A thin crescent at each side, just above the ears.
        const p = new Path2D();
        p.moveTo(s * 9.5, hy - 3.4);
        p.quadraticCurveTo(s * 10.4, hy + 0.4, s * 9.3, hy + 3.8);
        p.quadraticCurveTo(s * 8, hy + 1, s * 8.4, hy - 3.2);
        p.closePath();
        paint(ctx, p, col, 0.3);
      }
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.ellipse(side ? -2 : -3, hy - 7.2, 3.2, 1.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (style === 13) {
    // Buzz cut: just a shadow of hair, hugging the head.
    ctx.save();
    ctx.globalAlpha = 0.72;
    paint(ctx, side ? shortSide(hy, 5.6, -0.6) : shortCap(hy, 5.4, -0.9, 0), col, 0.2, 0.25);
    ctx.restore();
    return;
  }
  const lift = style === 12 ? 1.4 : style === 11 ? 1.1 : style === 10 ? 0.2 : 0.7;
  const at = style === 10 ? 5.2 : style === 11 ? 6.4 : 6;
  const cap = side ? shortSide(hy, at, lift) : shortCap(hy, at, lift, style === 11 ? 4 : 1);
  if (side) {
    paint(ctx, cap, col, 0.35);
    line(ctx, curve(-5, hy - 9.5, 6, hy - 9, 1), dark, 0.7, 0.45);
  } else {
    paint(ctx, cap, col, 0.35);
    // Neat sideburns, short.
    ctx.fillStyle = col;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 8.9, hy + 0.4, 0.75, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (style === 9) {
    // Short back and sides: a little lift at the front.
    paint(ctx, ellipse(side ? -3.4 : -2.2, hy - 10.9, 4.6, 1.9), col, 0.35, 0.15);
  } else if (style === 10) {
    // A crop: short and textured, cut straight across (the texture kept within the hair).
    ctx.save();
    ctx.clip(cap);
    for (let i = -4; i <= 4; i++) line(ctx, curve((side ? -1 : 0) + i * 1.9, hy - 11.4, (side ? -1.8 : 0) + i * 1.9 - 0.6, hy - 5.6, 0), dark, 0.55, 0.45);
    ctx.restore();
  } else if (style === 11) {
    // A side part, and the hair swept over from it (a little fuller on that side).
    const sweep = new Path2D();
    if (side) {
      sweep.moveTo(-9.2, hy - 5.4);
      sweep.quadraticCurveTo(-9.6, hy - 13.6, 0, hy - 13.2);
      sweep.quadraticCurveTo(4, hy - 12.8, 5.2, hy - 10.6);
      sweep.quadraticCurveTo(-2, hy - 10.4, -9.2, hy - 5.4);
    } else {
      sweep.moveTo(-4.6, hy - 12);
      sweep.quadraticCurveTo(4.4, hy - 14.2, 9.8, hy - 8.4);
      sweep.quadraticCurveTo(9.4, hy - 6, 6.6, hy - 6.4);
      sweep.quadraticCurveTo(1, hy - 9.4, -4.6, hy - 9);
    }
    sweep.closePath();
    paint(ctx, sweep, col, 0.38, 0.25);
    if (!side) line(ctx, curve(-4.6, hy - 11.8, -4.8, hy - 7.4, 0), shade(col, -0.45), 0.9, 0.9);
    line(ctx, curve(-3, hy - 10.8, 7.4, hy - 8.2, -1.2), dark, 0.6, 0.45);
  } else if (style === 12) {
    // Tousled: tufts every which way, and a few falling over the forehead.
    const tufts = side ? [[-6, -11.6, -8, -13.6], [-1.5, -12.6, -2.2, -14.8], [3.4, -12.2, 4.8, -14.2]] : [[-6, -11.2, -7.8, -13.4], [-2, -12.6, -2.8, -15], [2, -12.6, 2.6, -15], [6, -11.2, 7.8, -13.4]];
    for (const [x0, y0, x1, y1] of tufts) paint(ctx, taper(x0!, hy + y0!, (x0! + x1!) / 2, hy + (y0! + y1!) / 2 - 0.4, x1!, hy + y1!, 2.6, 0.7), col, 0.32, 0.25);
    for (const [x0, x1] of side ? [[-8, -9.4], [-5, -5.6]] : [[-4, -5.4], [0, -0.4], [3.6, 4.6]]) paint(ctx, taper(x0!, hy - 7.8, x0! + (x1! - x0!) / 2, hy - 5.8, x1!, hy - 3.8, 1.6, 0.3), col, 0.3);
  }
}

/** Short styles from behind: a neat line at the nape (or, bald, just a band round the back). */
function shortBack(ctx: Ctx, style: number, col: string, hy: number) {
  if (style === 14) {
    const band = new Path2D();
    band.moveTo(-9.8, hy - 0.4);
    band.quadraticCurveTo(0, hy - 2.8, 9.8, hy - 0.4);
    band.quadraticCurveTo(9.2, hy + 5.6, 0, hy + 6.2);
    band.quadraticCurveTo(-9.2, hy + 5.6, -9.8, hy - 0.4);
    band.closePath();
    paint(ctx, band, col, 0.3);
    return;
  }
  const lift = style === 12 ? 1.4 : style === 13 ? -0.8 : 0.7;
  const p = new Path2D();
  p.moveTo(-10.3, hy + 2);
  p.quadraticCurveTo(-10.9, hy - 11.8 - lift, 0, hy - 11.6 - lift);
  p.quadraticCurveTo(10.9, hy - 11.8 - lift, 10.3, hy + 2);
  p.quadraticCurveTo(6, hy + 6.8, 0, hy + 6.6);
  p.quadraticCurveTo(-6, hy + 6.8, -10.3, hy + 2);
  p.closePath();
  ctx.save();
  if (style === 13) ctx.globalAlpha = 0.72;
  paint(ctx, p, col, 0.3);
  ctx.restore();
  if (style === 13) return;
  line(ctx, curve(-5, hy - 7, -4, hy + 4, 0.8), shade(col, -0.3), 0.6, 0.4);
  line(ctx, curve(4, hy - 8, 3.4, hy + 4, -0.8), shade(col, -0.3), 0.6, 0.4);
  if (style === 12) for (const [x0, x1] of [[-5, -6.8], [-1, -1.4], [3.5, 5]]) paint(ctx, taper(x0!, hy - 11, (x0! + x1!) / 2, hy - 12.8, x1!, hy - 14, 2.6, 0.7), col, 0.32, 0.25);
}

// ---------------------------------------------------------------------------
// Beards

/** A beard (stubble, short, full) or a mustache, in a shade darker than the hair, with the mouth left clear. */
function beard(ctx: Ctx, kind: number, hair: string, hy: number, side: boolean) {
  const col = shade(hair, -0.14);
  const mustache = (wide: number) => {
    if (side) {
      paint(ctx, ellipse(-7.5, hy + 4.4, 1.8 * wide, 1.05), col, 0.25, 0.3);
      return;
    }
    const m = new Path2D();
    m.moveTo(-3.3 * wide, hy + 5.3);
    m.quadraticCurveTo(-2.2, hy + 3.2, 0, hy + 3.9);
    m.quadraticCurveTo(2.2, hy + 3.2, 3.3 * wide, hy + 5.3);
    m.quadraticCurveTo(1.6, hy + 4.6, 0, hy + 5.1);
    m.quadraticCurveTo(-1.6, hy + 4.6, -3.3 * wide, hy + 5.3);
    m.closePath();
    paint(ctx, m, col, 0.25, 0.3);
  };
  if (kind === 4) {
    mustache(1.15);
    return;
  }
  // Along the jaw, round the chin, up to the ears (the mouth left clear).
  const full = kind === 3;
  const chin = full ? 13.6 : 11;
  const p = new Path2D();
  if (side) {
    p.moveTo(3.2, hy - 1);
    p.quadraticCurveTo(3, hy + chin - 1.4, -4.4, hy + chin);
    p.quadraticCurveTo(-9.4, hy + chin - 1, -9.8, hy + 5.8);
    p.quadraticCurveTo(-7, hy + 7.2, -4.2, hy + 6.4);
    p.quadraticCurveTo(-0.4, hy + 4.6, 1, hy + 0.4);
    p.closePath();
  } else {
    p.moveTo(-9.6, hy - 0.5);
    p.quadraticCurveTo(-9.8, hy + chin - 2, 0, hy + chin);
    p.quadraticCurveTo(9.8, hy + chin - 2, 9.6, hy - 0.5);
    p.quadraticCurveTo(7.4, hy + 5.4, 3.4, hy + 6.4);
    p.quadraticCurveTo(0, hy + (full ? 8 : 8.6), -3.4, hy + 6.4);
    p.quadraticCurveTo(-7.4, hy + 5.4, -9.6, hy - 0.5);
    p.closePath();
  }
  if (kind === 1) {
    // Stubble: just a shadow on the face (kept within it).
    ctx.save();
    ctx.clip(ellipse(side ? -0.5 : 0, hy, 9.6, 10.2));
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = col;
    ctx.fill(p);
    ctx.restore();
    if (!side) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, hy + 4.4, 3.2, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  paint(ctx, p, col, 0.28, 0.35);
  // A little texture.
  for (let i = 0; i < (full ? 7 : 5); i++) {
    const x = side ? -6 + i * 1.6 : -6 + i * (12 / (full ? 6 : 4));
    line(ctx, curve(x, hy + 7.4, x + (side ? -0.4 : 0.2), hy + chin - 1.6, 0), shade(col, -0.25), 0.5, 0.4);
  }
  mustache(full ? 1.1 : 1);
  if (!side) line(ctx, curve(-1.4, hy + 5.9, 1.4, hy + 5.9, 0.9), "#9c5f52", 0.9, 0.85);
}

// ---------------------------------------------------------------------------
// Hats, crowns and glasses

function headwear(ctx: Ctx, kind: number, hy: number, side: boolean, back: boolean) {
  if (kind === 1) strawHat(ctx, hy, side, back);
  else if (kind === 2) flowerCrown(ctx, hy, side);
  else if (kind === 3) headscarf(ctx, hy, side, back);
  else if (kind === 4) woollyHat(ctx, hy, side);
  else if (kind === 5) ribbon(ctx, hy, side, back);
  else if (kind === 6) hairFlowers(ctx, hy, side, back);
  else if (kind === 7) beret(ctx, hy, side, back);
  else if (kind === 8) floppyHat(ctx, hy, side, back);
}

/** A little five-petalled flower (for flowers tucked in her hair). */
function blossom(ctx: Ctx, x: number, y: number, col: string, r: number, turn = 0) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + turn;
    ctx.moveTo(x + Math.cos(a) * r * 0.62 + r * 0.56, y + Math.sin(a) * r * 0.62);
    ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.56, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = P.goldDeep;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

/** A little spray of flowers and leaves tucked in above one ear. */
function hairFlowers(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const x = back ? -7.2 : side ? 3.4 : 7.4;
  const y = hy - (side ? 6.8 : 7.2);
  const s = back ? -1 : 1;
  ctx.fillStyle = P.leaf;
  for (const [lx, ly, a] of [
    [x + s * 3.6, y + 0.8, 0.5],
    [x - s * 3, y + 2.2, -0.6],
    [x + s * 1.2, y + 3.4, 1.2],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, 2.2, 1, s * a, 0, Math.PI * 2);
    ctx.fill();
  }
  blossom(ctx, x + s * 2.4, y + 1.9, P.white, 1.7, 0.4);
  blossom(ctx, x - s * 1.6, y + 0.6, P.butter, 1.8, 1.1);
  blossom(ctx, x, y - 0.4, P.rose, 2.3);
}

/** A soft wool beret, worn tilted, with a little stalk on top. */
function beret(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const col = "#a9535c";
  const tilt = side ? 0.1 : back ? 0.14 : -0.14;
  ctx.save();
  ctx.translate(side ? 1 : back ? -1.4 : 1.4, hy - 8.6);
  ctx.rotate(tilt);
  // The band that sits on her head, then the soft crown spilling over it.
  const band = new Path2D();
  band.roundRect(side ? -9.6 : -10.2, 0.4, side ? 19.2 : 20.4, 3.4, 1.7);
  paint(ctx, band, shade(col, -0.1), 0.25);
  const crown = new Path2D();
  crown.moveTo(side ? -10 : -10.6, 1.4);
  crown.quadraticCurveTo(side ? -15 : -15.6, -3.4, side ? -8 : -7.6, -6.4);
  crown.quadraticCurveTo(0, -9.2, side ? 9.4 : 8.6, -5.2);
  crown.quadraticCurveTo(side ? 13.4 : 14.2, -1.4, side ? 9.6 : 10.6, 1.4);
  crown.quadraticCurveTo(0, 0.2, side ? -10 : -10.6, 1.4);
  crown.closePath();
  paint(ctx, crown, col, 0.42);
  line(ctx, curve(side ? -8.8 : -9.4, -1.2, side ? 8 : 9, -1.6, -1.6), shade(col, 0.18), 0.7, 0.5);
  line(ctx, curve(0, -8.4, 0.6, -10.4, 0.3), shade(col, -0.25), 1.4, 1);
  ctx.restore();
}

/** A floppy linen sun hat: a wide brim that dips at the edges, and a black ribbon with its tails at the back. */
function floppyHat(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const col = "#efe4cc";
  const w = side ? 17.5 : 20.5;
  const by = hy - 7.4;
  const ox = side ? -1 : 0;
  const brim = new Path2D();
  brim.moveTo(ox - w, by + 3.4);
  brim.quadraticCurveTo(ox - w * 0.62, by - 6.4, ox, by - 6);
  brim.quadraticCurveTo(ox + w * 0.62, by - 6.4, ox + w, by + 3.4);
  brim.quadraticCurveTo(ox + w * 0.5, by + 5.4, ox, by + 4.2);
  brim.quadraticCurveTo(ox - w * 0.5, by + 5.4, ox - w, by + 3.4);
  brim.closePath();
  paint(ctx, brim, col, 0.4);
  line(ctx, curve(ox - w + 2, by + 3.2, ox + w - 2, by + 3.2, back ? -3.2 : 3.2), shade(col, -0.14), 0.8, 0.6);
  const crown = new Path2D();
  crown.moveTo(-7.4, by - 1.6);
  crown.quadraticCurveTo(-8, by - 11.6, 0, by - 11.4);
  crown.quadraticCurveTo(8, by - 11.6, 7.4, by - 1.6);
  crown.closePath();
  paint(ctx, crown, col, 0.4);
  const ribbon = "#4a403b";
  line(ctx, curve(-7.5, by - 3.6, 7.5, by - 3.6, back ? -0.7 : 0.7), ribbon, 2.6, 1);
  if (back || side) {
    const kx = side ? 6.6 : 0;
    paint(ctx, taper(kx, by - 3, kx + 1.2, by + 2, kx - 0.6, by + 6.6, 1.1, 0.6), ribbon, 0.2);
    paint(ctx, taper(kx, by - 3, kx + 2.8, by + 1.4, kx + 3, by + 6, 1.1, 0.6), ribbon, 0.2);
  }
}

function strawHat(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const straw = "#e4c98d";
  paint(ctx, ellipse(side ? -1 : 0, hy - 8, side ? 14 : 16, 4.6), straw, 0.4);
  const crown = new Path2D();
  crown.moveTo(-7, hy - 8);
  crown.quadraticCurveTo(-7.5, hy - 17, 0, hy - 17);
  crown.quadraticCurveTo(7.5, hy - 17, 7, hy - 8);
  crown.closePath();
  paint(ctx, crown, straw, 0.4);
  line(ctx, curve(-7, hy - 10, 7, hy - 10, back ? -0.6 : 0.6), "#c98a8f", 2.4, 0.95);
  if (!back && !side) {
    ctx.fillStyle = P.blush;
    ctx.beginPath();
    ctx.arc(5, hy - 11, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

const CROWN_FLOWERS = [P.rose, P.butter, P.white, P.lavender, P.coral, P.forget, P.blush];

function flowerCrown(ctx: Ctx, hy: number, side: boolean) {
  const n = side ? 5 : 7;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.06 + (0.88 * i) / (n - 1));
    pts.push([Math.cos(a) * (side ? 8.4 : 10.4) + (side ? 1 : 0), hy - 5 + Math.sin(a) * 7.4]);
  }
  // Leaves between the flowers.
  ctx.fillStyle = P.leaf;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    ctx.beginPath();
    ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2 - 0.4, 2, 1, Math.atan2(y1 - y0, x1 - x0), 0, Math.PI * 2);
    ctx.fill();
  }
  pts.forEach(([x, y], i) => {
    ctx.fillStyle = CROWN_FLOWERS[i % CROWN_FLOWERS.length]!;
    for (let k = 0; k < 5; k++) {
      const pa = (k / 5) * Math.PI * 2 + i;
      ctx.beginPath();
      ctx.arc(x + Math.cos(pa) * 1.35, y + Math.sin(pa) * 1.35, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = P.goldDeep;
    ctx.beginPath();
    ctx.arc(x, y, 0.75, 0, Math.PI * 2);
    ctx.fill();
  });
}

function headscarf(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const col = "#c97f86";
  const scarf = new Path2D();
  scarf.moveTo(-10.9, hy - 1);
  scarf.quadraticCurveTo(-11.6, hy - 14.6, 0, hy - 14.2);
  scarf.quadraticCurveTo(11.6, hy - 14.6, 10.9, hy - 1);
  if (back) {
    scarf.quadraticCurveTo(5, hy + 5, 0, hy + 6.5);
    scarf.quadraticCurveTo(-5, hy + 5, -10.9, hy - 1);
  } else {
    scarf.quadraticCurveTo(side ? 3 : 6, hy - 8.6, side ? -1 : 0, hy - 8);
    scarf.quadraticCurveTo(-6, hy - 8.6, -10.9, hy - 1);
  }
  scarf.closePath();
  paint(ctx, scarf, col, 0.35);
  // White polka dots.
  ctx.save();
  ctx.clip(scarf);
  ctx.fillStyle = "rgba(255,250,240,0.85)";
  for (let row = 0, yy = hy - 14; yy < hy + 7; row++, yy += 3.3)
    for (let xx = -11 + (row % 2) * 1.65; xx < 11; xx += 3.3) {
      ctx.beginPath();
      ctx.arc(xx, yy, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.restore();
  // The knot at the back, and its two tails.
  if (back || side) {
    const kx = side ? 9.6 : 0;
    const ky = back ? hy + 5.5 : hy - 1;
    paint(ctx, taper(kx, ky, kx + (side ? 4 : -3), ky + 3, kx + (side ? 3 : -5), ky + 8, 1.5, 0.6), col, 0.3);
    paint(ctx, taper(kx, ky, kx + (side ? 6 : 3), ky + 2, kx + (side ? 7 : 5), ky + 7, 1.4, 0.6), col, 0.3);
    paint(ctx, ellipse(kx, ky, 1.9, 1.6), shade(col, -0.08), 0.3);
  }
}

function woollyHat(ctx: Ctx, hy: number, side: boolean) {
  const wool = "#efe3c8";
  const dome = new Path2D();
  dome.moveTo(-10.7, hy - 4);
  dome.quadraticCurveTo(-11.3, hy - 17.8, 0, hy - 17.8);
  dome.quadraticCurveTo(11.3, hy - 17.8, 10.7, hy - 4);
  dome.closePath();
  paint(ctx, dome, wool, 0.35);
  for (let i = -2; i <= 2; i++) line(ctx, curve(i * 3.6, hy - 6.5, i * 2, hy - 16, i * 0.4), shade(wool, -0.14), 0.7, 0.7);
  const band = new Path2D();
  band.roundRect(-11.3, hy - 7.2, 22.6, 4.8, 2);
  paint(ctx, band, shade(wool, -0.05), 0.3);
  for (let i = -10; i <= 10; i += 2) line(ctx, curve(i, hy - 6.8, i, hy - 2.8, 0), shade(wool, -0.2), 0.6, 0.6);
  paint(ctx, ellipse(side ? 1 : 0, hy - 18.6, 3.9, 3.7), P.rose, 0.35);
}

/** The colors of the scarf and hat she knitted herself and has on (from the bottom stripe up, or end to end). */
function knitColors(knit: Look["knit"]): { hat: readonly string[] | null; scarf: readonly string[] | null } {
  return { hat: knit?.hat?.length ? knit.hat : null, scarf: knit?.scarf?.length ? knit.scarf : null };
}

/** A shape filled with knitted stripes (`across`: side by side; otherwise one above another, the first at the bottom). */
function knitStripes(ctx: Ctx, p: Path2D, cols: readonly string[], box: readonly [number, number, number, number], across: boolean) {
  const [x, y, w, h] = box;
  ctx.save();
  ctx.clip(p);
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    if (across) ctx.fillRect(x + (i * w) / cols.length - 0.1, y, w / cols.length + 0.2, h);
    else ctx.fillRect(x, y + h - ((i + 1) * h) / cols.length - 0.1, w, h / cols.length + 0.2);
  });
  const g = ctx.createLinearGradient(-10, -60, 10, 0);
  g.addColorStop(0, "rgba(255,255,255,0.18)");
  g.addColorStop(0.6, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(60,40,30,0.15)");
  ctx.fillStyle = g;
  ctx.fillRect(-20, -70, 40, 72);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = shade(cols[0] ?? "#efe6d2", -0.35);
  ctx.lineWidth = 0.9;
  ctx.stroke(p);
  ctx.restore();
}

/** A hat she knitted herself: striped as she made it, with a ribbed band and a bobble of the last color. */
function knitHat(ctx: Ctx, cols: readonly string[], hy: number, side: boolean) {
  const dome = new Path2D();
  dome.moveTo(-10.7, hy - 4);
  dome.quadraticCurveTo(-11.3, hy - 17.8, 0, hy - 17.8);
  dome.quadraticCurveTo(11.3, hy - 17.8, 10.7, hy - 4);
  dome.closePath();
  knitStripes(ctx, dome, cols, [-12, hy - 18, 24, 14], false);
  for (let i = -2; i <= 2; i++) line(ctx, curve(i * 3.6, hy - 6.5, i * 2, hy - 16, i * 0.4), "rgba(60,40,30,0.2)", 0.7, 0.7);
  const band = new Path2D();
  band.roundRect(-11.3, hy - 7.2, 22.6, 4.8, 2);
  paint(ctx, band, shade(cols[0] ?? "#efe6d2", -0.05), 0.3);
  for (let i = -10; i <= 10; i += 2) line(ctx, curve(i, hy - 6.8, i, hy - 2.8, 0), "rgba(60,40,30,0.25)", 0.6, 0.6);
  paint(ctx, ellipse(side ? 1 : 0, hy - 18.6, 3.9, 3.7), cols[cols.length - 1] ?? "#efe6d2", 0.35);
}

/** A scarf she knitted herself, wrapped once around her neck, its end hanging down in front with a fringe. */
function knitScarf(ctx: Ctx, cols: readonly string[], top: number, side: boolean, back: boolean) {
  const x = side ? -7 : -8.6;
  const w = side ? 14 : 17.2;
  const wrap = new Path2D();
  wrap.roundRect(x, top - 2.4, w, 5.2, 2.6);
  knitStripes(ctx, wrap, cols, [x, top - 2.4, w, 5.2], true);
  line(ctx, curve(x + 1.2, top + 0.4, x + w - 1.2, top + 0.4, -0.6), "rgba(60,40,30,0.22)", 0.6, 1);
  if (back) return;
  const tw = 4.6;
  const len = 15;
  const tx = (side ? -3.5 : 3.6) - tw / 2;
  const tail = new Path2D();
  tail.roundRect(tx, top + 1.5, tw, len, 1.2);
  knitStripes(ctx, tail, [...cols].reverse(), [tx, top + 1.5, tw, len], false);
  const fringe = cols[cols.length - 1] ?? "#efe6d2";
  for (let i = 0; i < 4; i++) {
    const fx = tx + 0.7 + i * 1.07;
    line(ctx, curve(fx, top + 1.5 + len - 0.4, fx + 0.2, top + 1.5 + len + 2.6, 0), shade(fringe, -0.1), 0.7, 0.9);
  }
}

function ribbon(ctx: Ctx, hy: number, side: boolean, back: boolean) {
  const col = "#c98a8f";
  // An Alice band over the top of the head.
  const band = new Path2D();
  band.moveTo(side ? -7 : -10.2, hy - 2);
  band.quadraticCurveTo(side ? 1 : 0, hy - 21, side ? 9 : 10.2, hy - 2);
  line(ctx, band, shade(col, -0.25), 3, 0.5);
  line(ctx, band, col, 2.2, 1);
  // A bow at one side (at the back, seen from behind).
  const bx = back ? 0 : side ? 5.5 : 7;
  const by = back ? hy - 8 : hy - 10.5;
  for (const s of [-1, 1]) paint(ctx, taper(bx, by, bx + s * 2.4, by - 2.6, bx + s * 4.6, by + 0.4, 1.1, 1.6), col, 0.3);
  paint(ctx, ellipse(bx, by, 1.3, 1.2), shade(col, -0.1), 0.3);
}

function glasses(ctx: Ctx, hy: number, side: boolean, kind = 1) {
  ctx.save();
  ctx.strokeStyle = "#5b4637";
  ctx.lineWidth = 0.85;
  if (side) {
    ctx.beginPath();
    ctx.arc(-5.3, hy + 1, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.8, hy + 0.6);
    ctx.lineTo(4.5, hy - 0.4);
    ctx.stroke();
  } else {
    for (const ex of [-3.6, 3.6]) {
      ctx.beginPath();
      ctx.arc(ex, hy + 1, 2.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-1, hy + 0.7);
    ctx.quadraticCurveTo(0, hy, 1, hy + 0.7);
    ctx.stroke();
  }
  // A little glint on the lenses.
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 0.6;
  for (const ex of side ? [-5.3] : [-3.6, 3.6]) {
    ctx.beginPath();
    ctx.arc(ex, hy + 1, 1.7, Math.PI * 1.1, Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small watering can (also used for the toolbar). Tilt 0..1 pours. */
export function drawCan(ctx: Ctx, x: number, y: number, dir: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(tilt * 0.55);
  const body = new Path2D();
  body.roundRect(-6, -7, 12, 10, 2.5);
  paint(ctx, body, "#9fb8c9", 0.5);
  line(ctx, curve(5, -2, 13, -9, 0), "#86a2b6", 2, 1);
  paint(ctx, ellipse(13.5, -9.5, 2.2, 1.6), "#86a2b6", 0.3);
  line(ctx, curve(-6, -5, -6, -11, -5), "#86a2b6", 1.4, 1);
  ctx.restore();
}

// (Throne Bound: the hand this is all drawn in, for the game's own clothes.)
export { paint as paintCloth, taper, legs as paintLegs, straightTop, collar, buttons, torso, limb, skirtShape };
