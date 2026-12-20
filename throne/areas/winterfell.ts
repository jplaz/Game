/*
 * Winterfell, and the wood beyond its south gate: the yard under snow (the Great Keep, the Great
 * Hall, Maester Luwin's turret, the guest tower where you sleep, the forge, the kennels, the
 * training ground), the halls inside, the godswood with its heart tree and hot pool, and the
 * Wolfswood along the road south. The ground is Bloom's, painted with its moorland's grey flags
 * and heather under snow; everything standing on it is ours (art/castle.ts, art/props.ts).
 */
import { terrainBuilder, tiles, type Terrain } from "../../bloom/content/areas/types";
import type { Look } from "../../bloom/art/character";
import { GARB, HELM, bearing, type Colors } from "../art/garb";
import {
  ANVIL,
  FORGE,
  FORGE_FIRE,
  FORGE_FLUE,
  GATEHOUSE,
  GLASS_GARDEN,
  GREAT_HALL,
  GREAT_KEEP,
  HALL_CHIMNEY,
  MAESTER_TURRET,
  STARK,
  WEIRWOOD,
  archGate,
  curtainWall,
  roundTower,
  wallTop,
} from "../art/castle";
import {
  BOOKSHELF,
  BRAZIER,
  BRAZIER_FIRE,
  BUTT,
  CAIRN,
  CART,
  CHAMBER_BED,
  CHANDELIER,
  CHEST,
  DESK,
  DUMMY,
  HAY,
  HEARTH_FIRE,
  HIGH_SEAT,
  KENNEL,
  RAVEN_CAGE,
  SACKS,
  SCONCE,
  SCONCE_FIRE,
  SIGNPOST,
  STONE_BENCH,
  STOOL,
  WEAPON_RACK,
  WELL,
  WOODPILE,
  bannerPole,
  barrels,
  bench,
  castleWindow,
  crates,
  dais,
  feastTable,
  greatHearth,
  pelt,
  wallBanner,
} from "../art/props";
import type { Person, Piece, Place, Tree } from "../place";
import { thicken } from "./kit";
import type { SpriteDef } from "../../bloom/engine/sprites";
import type { Save } from "../save";

const T = 44;

// ---------------------------------------------------------------------------------------------
// The houses' colors

export const TULLY: Colors = { field: "#3d5f8f", charge: "#cfd8e0", sigil: "fish" };
export const GREYJOY: Colors = { field: "#24262a", charge: "#d6b45a", sigil: "kraken" };
export const BOLTON: Colors = { field: "#d9c9c0", charge: "#8f2a22", sigil: "flayed" };

// ---------------------------------------------------------------------------------------------
// Who's who (as they look)

const stark = (l: Look) => bearing(l, STARK);
export const LOOKS = {
  eddard: stark({ skin: 0, hair: 1, style: 11, beard: 3, build: 1, outfit: GARB.doublet, tint: "#545860", cloak: "#5f636a", fur: true, hat: 0, dress: 0 }),
  luwin: { skin: 1, hair: 5, style: 14, beard: 2, build: 1, outfit: GARB.maester, hat: 0, dress: 0 } as Look,
  rodrik: stark({ skin: 1, hair: 5, style: 13, beard: 4, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#6a6e74" }),
  jory: stark({ skin: 2, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#5f636a" }),
  theon: bearing({ skin: 1, hair: 3, style: 12, beard: 1, build: 1, outfit: GARB.leathers, tint: "#3a3c40", hat: 0, dress: 0 }, GREYJOY),
  robb: stark({ skin: 0, hair: 0, style: 12, beard: 1, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#5c6067", fur: true }),
  hallis: stark({ skin: 2, hair: 1, style: 13, build: 1, outfit: GARB.leathers, tint: "#6b6f5c", hat: HELM.coif, dress: 0, cloak: "#5f6266", beard: 2 }),
  torrhen: stark({ skin: 3, hair: 3, style: 13, build: 1, outfit: GARB.leathers, tint: "#64685a", hat: HELM.halfhelm, dress: 0, cloak: "#5a5d61", beard: 3 }),
  mikken: { skin: 4, hair: 3, style: 14, beard: 3, build: 1, outfit: GARB.smith, tint: "#9a8466", hat: 0, dress: 0 } as Look,
  farlen: { skin: 1, hair: 0, style: 13, beard: 2, build: 1, outfit: GARB.leathers, tint: "#7a5638", hat: 0, dress: 0 } as Look,
  hodd: { skin: 2, hair: 5, style: 9, beard: 3, build: 1, outfit: GARB.tunic, tint: "#7d6a55", hat: HELM.furhat, dress: 0, cloak: "#6e5a45" } as Look,
  crow: { skin: 3, hair: 3, style: 13, beard: 1, build: 1, outfit: GARB.blacks, hat: 0, dress: 0, cloak: "#232124" } as Look,
  nan: { skin: 0, hair: 5, style: 0, outfit: GARB.gown, tint: "#5f574d", hat: 0, dress: 0, knit: { scarf: ["#8a6a4a", "#b9a27a", "#8a6a4a"] } } as Look,
  septa: { skin: 1, hair: 5, style: 0, outfit: GARB.septa, hat: HELM.wimple, dress: 0 } as Look,
  poole: { skin: 0, hair: 1, style: 14, beard: 0, build: 1, outfit: GARB.doublet, tint: "#6b5a45", hat: 0, dress: 0 } as Look,
  guest: { skin: 1, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.tunic, tint: "#6c6c70", hat: HELM.hood, dress: 0, cloak: "#77777b" } as Look,
  washer: { skin: 2, hair: 1, style: 0, outfit: GARB.gown, tint: "#8a7a66", hat: 3, dress: 0 } as Look,
  groom: { skin: 1, hair: 2, style: 12, build: 1, outfit: GARB.tunic, tint: "#7f6b52", hat: 0, dress: 0 } as Look,
  cook: { skin: 3, hair: 3, style: 0, outfit: GARB.gown, tint: "#b9a888", hat: 3, dress: 0 } as Look,
  hunter: { skin: 2, hair: 4, style: 13, beard: 3, build: 1, outfit: GARB.leathers, tint: "#6e5a3f", hat: HELM.furhat, dress: 0, cloak: "#6b5843" } as Look,
  bandit: { skin: 2, hair: 3, style: 12, beard: 3, build: 1, outfit: GARB.rags, hat: HELM.hood, dress: 0 } as Look,
  bandit2: { skin: 4, hair: 1, style: 13, beard: 1, build: 1, outfit: GARB.leathers, tint: "#5a4c40", hat: 0, dress: 0, cloak: "#4d443c" } as Look,
  outrider: stark({ skin: 1, hair: 2, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#5f636a" }),
};

/** Diners in the Great Hall: northmen at their bread and broth. */
const DINERS: Look[] = [
  { skin: 1, hair: 3, style: 13, beard: 3, build: 1, outfit: GARB.leathers, tint: "#6b5b48", hat: 0, dress: 0 },
  { skin: 0, hair: 2, style: 1, outfit: GARB.gown, tint: "#7a6a8a", hat: 0, dress: 0 },
  { skin: 2, hair: 5, style: 14, beard: 3, build: 1, outfit: GARB.tunic, tint: "#6e7d64", hat: 0, dress: 0 },
  { skin: 3, hair: 1, style: 7, outfit: GARB.gown, tint: "#8f6a52", hat: 0, dress: 0 },
  { skin: 1, hair: 0, style: 12, beard: 1, build: 1, outfit: GARB.furs, hat: 0, dress: 0 },
  { skin: 4, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.tunic, tint: "#5a6270", hat: 0, dress: 0 },
];

// ---------------------------------------------------------------------------------------------
// Helpers

/** Something standing at a tile (its foot just below the middle of the tile). */
function put(id: string, sprite: SpriteDef, tx: number, ty: number, o: Partial<Piece> & { block?: readonly (readonly [number, number])[] } = {}): Piece {
  const { block, ...rest } = o;
  return { id, sprite, x: (tx + 0.5) * T, y: (ty + 0.85) * T, tiles: block ?? [[tx, ty]], ...rest };
}
/** At an exact spot in the world (big buildings: their footprint is in the ground). */
function stand(id: string, sprite: SpriteDef, x: number, y: number, o: Partial<Piece> = {}): Piece {
  return { id, sprite, x, y, tiles: [], ...o };
}
const brazier = (id: string, tx: number, ty: number): Piece => put(id, BRAZIER, tx, ty, { fire: { dx: BRAZIER_FIRE.dx, dy: BRAZIER_FIRE.dy, w: 18, h: 24 }, look: "An iron brazier, banked high with coals. The snow melts in a ring around it." });
const sconce = (id: string, tx: number, ty: number, dy = 0): Piece => ({ id, sprite: SCONCE, x: (tx + 0.5) * T, y: ty * T + dy, tiles: [], wall: true, fire: { dx: SCONCE_FIRE.dx, dy: SCONCE_FIRE.dy, w: 9, h: 14 } });

/** An inside room: stone walls all round (three rows high at the back), a door in the bottom wall. */
function room(cols: number, rows: number, door: readonly number[]): { b: ReturnType<typeof terrainBuilder>; done: () => Terrain[] } {
  const b = terrainBuilder(cols, rows, "x");
  b.rect(0, 0, cols, 3, "W");
  b.rect(0, 0, 1, rows, "W");
  b.rect(cols - 1, 0, 1, rows, "W");
  b.rect(0, rows - 1, cols, 1, "W");
  for (const x of door) b.set(x, rows - 1, "g");
  return { b, done: () => b.t };
}

// ---------------------------------------------------------------------------------------------
// The yard

const YC = 40;
const YR = 31;

/** The yard's trodden earth, laid as smooth patches (fat trails with rounded ends). */
const YARD_EARTH = [
  { pts: [[5.6, 19.5], [8.4, 19.5]] as const, width: 7 },
  { pts: [[5.3, 25.9], [9.7, 25.9]] as const, width: 3.8 },
  { pts: [[31, 24.7], [34, 24.7]] as const, width: 5.6 },
];
function yardGround(): Terrain[] {
  const b = terrainBuilder(YC, YR, ".");
  const { rect: r } = b;
  // Flagstones: the great court, and the ways to every door.
  r(3, 13, 34, 2, "p");
  r(14, 12, 12, 17, "p");
  r(12, 6, 3, 7, "p");
  r(27, 11, 3, 2, "p");
  r(32, 12, 3, 1, "p");
  r(19, 28, 2, 3, "p");
  // Trodden earth: the training ground, the archers' lane, before the forge.
  for (const t of YARD_EARTH) b.stroke(t.pts, t.width, "d");
  // Heather under snow along the walls.
  r(1, 4, 1, 9, "m");
  r(35, 5, 4, 7, "m");
  // Behind the north wall, and the walls all round.
  r(0, 0, YC, 4, "C");
  r(0, 0, 1, YR, "C");
  r(YC - 1, 0, 1, YR, "C");
  r(0, YR - 2, YC, 2, "C");
  // The gate's passage, out to the south.
  r(19, YR - 2, 2, 2, "p");
  // What stands in the yard (their footprints).
  r(15, 4, 10, 8, "C"); // the Great Keep
  r(2, 4, 10, 9, "C"); // the Great Hall
  r(12, 4, 3, 2, "C"); // the godswood gate
  r(26, 4, 4, 7, "C"); // the guest tower
  r(30, 4, 5, 8, "C"); // Maester Luwin's turret
  r(15, 28, 4, 1, "C"); // the gate towers
  r(21, 28, 4, 1, "C");
  r(30, 25, 6, 2, "C"); // the forge
  r(30, 18, 6, 2, "C"); // the glass garden
  return b.t;
}

const yardPieces: Piece[] = [
  // The walls.
  stand("wall-n-w", curtainWall(15, 1, 150), 7.5 * T, 4 * T),
  stand("wall-n-m", curtainWall(11, 3, 150), 20 * T, 4 * T),
  stand("wall-n-e", curtainWall(14, 2, 150), 33 * T, 4 * T),
  stand("wall-w", wallTop(27, 1), 0.5 * T, 31 * T),
  stand("wall-e", wallTop(27, 2), 39.5 * T, 31 * T),
  stand("wall-s-w", curtainWall(15, 4, 66), 7.5 * T, 31 * T),
  stand("wall-s-e", curtainWall(15, 5, 66), 32.5 * T, 31 * T),
  stand("tower-sw", roundTower("crenel", 6, 150), 17 * T, 31 * T - 6),
  stand("tower-se", roundTower("crenel", 7, 150), 23 * T, 31 * T - 6),
  // The great buildings.
  stand("keep", GREAT_KEEP, 20 * T, 12 * T, { name: "the Great Keep", enter: "to-keep", lights: [{ dx: -120, dy: -230, r: 60, strength: 0.5 }, { dx: 120, dy: -230, r: 60, strength: 0.5 }] }),
  stand("hall", GREAT_HALL, 7 * T, 13 * T, { name: "the Great Hall", enter: "to-hall", smoke: { dx: HALL_CHIMNEY.dx, dy: HALL_CHIMNEY.dy }, lights: [{ dx: -150, dy: -150, r: 70, strength: 0.6 }, { dx: 150, dy: -150, r: 70, strength: 0.6 }] }),
  stand("guest-tower", roundTower("cone", 4, 300, true), 28 * T, 11 * T, { name: "the guest tower", enter: "to-chamber" }),
  stand("turret", MAESTER_TURRET, 33 * T, 12 * T, { name: "Maester Luwin's turret", enter: "to-turret", lights: [{ dx: 0, dy: -260, r: 60, strength: 0.6 }] }),
  stand("godswood-gate", archGate(2, 132), 13.5 * T, 6 * T, { name: "the godswood gate", enter: "to-godswood" }),
  stand("forge", FORGE, 33 * T, 27 * T, { name: "the forge", tiles: tiles(30, 25, 6, 2), fire: { dx: FORGE_FIRE.dx, dy: FORGE_FIRE.dy, w: 46, h: 30 }, smoke: { dx: FORGE_FLUE.dx, dy: FORGE_FLUE.dy }, look: "Mikken's forge. The heat of it reaches you from ten paces off." }),
  stand("glass", GLASS_GARDEN, 33 * T, 20 * T, { name: "the glass garden", tiles: tiles(30, 18, 6, 2), lights: [{ dx: 0, dy: -70, r: 150, color: [255, 236, 190], strength: 0.55 }], look: "The glass gardens, warm from the hot springs under the castle. Somebody is growing lemons in the North, and they are terrible lemons, and nobody minds." }),
  // The yard's things.
  put("anvil", ANVIL, 30, 27, { look: "Mikken's anvil, still warm." }),
  put("well", WELL, 19, 20, { block: [[19, 20], [20, 20]], look: "The yard well. The water comes up warm: the same hot springs that heat the walls run under it." }),
  brazier("brz-1", 15, 15),
  brazier("brz-2", 24, 15),
  brazier("brz-3", 15, 25),
  brazier("brz-4", 24, 25),
  put("banner-1", bannerPole(STARK, 1), 17, 12, { look: "The direwolf of Stark, grey on white, snapping in the wind." }),
  put("banner-2", bannerPole(STARK, 2), 22, 12, { look: "The direwolf of Stark, grey on white, snapping in the wind." }),
  put("rack", WEAPON_RACK, 3, 16, { block: [[3, 16], [4, 16]], look: "Blunted practice swords, shields with the paint knocked off, and one good spear somebody will be shouted at for leaving here." }),
  put("dummy-1", DUMMY, 6, 18, { look: "A practice dummy, stuffed with straw and old grudges." }),
  put("dummy-2", DUMMY, 9, 18, { look: "This one has been hit so often it has started to lean." }),
  put("butt-1", BUTT, 3, 25, { look: "An archery butt. Most of the arrows are in it. Most." }),
  put("butt-2", BUTT, 3, 27),
  put("kennel", KENNEL, 9, 27, { block: [[8, 27], [9, 27], [10, 27]], look: "The kennels. Thirty hounds, and every one of them is sure you have food." }),
  put("hay", HAY, 12, 27),
  put("cart", CART, 26, 23, { block: [[26, 23], [27, 23]], look: "Hodd the drover's cart, loaded with turnips and complaints." }),
  put("sacks", SACKS, 28, 23),
  put("crates", crates(1), 12, 25),
  put("barrels", barrels(3, 1), 26, 26, { block: [[26, 26], [27, 26]] }),
  put("barrels-2", barrels(2, 2), 36, 22),
  put("woodpile", WOODPILE, 37, 25, { block: [[36, 25], [37, 25]] }),
  put("bench-1", STONE_BENCH, 10, 14, { look: "A stone bench, worn smooth by a thousand years of northmen waiting." }),
  put("sign-crypts", SIGNPOST, 13, 11, { look: "Steps go down into the dark below the Great Keep: the crypts of Winterfell, where the Kings of Winter sit in stone with iron swords across their knees. Somebody has been taking the swords." }),
];

const yardPeople: Person[] = [
  { id: "hallis", name: "Hallis Mollen", look: LOOKS.hallis, at: [18, 13], facing: 0, arm: "spear", shield: true, colors: STARK, talk: "hallis" },
  { id: "torrhen", name: "Torrhen", look: LOOKS.torrhen, at: [21, 13], facing: 0, arm: "spear", shield: true, colors: STARK, talk: "torrhen" },
  { id: "rodrik", name: "Ser Rodrik Cassel", look: LOOKS.rodrik, at: [7, 20], facing: 1, arm: "sword", shield: true, colors: STARK, talk: "rodrik" },
  { id: "robb", name: "Robb Stark", look: LOOKS.robb, at: [11, 21], facing: 2, arm: "sword", colors: STARK, talk: "robb" },
  { id: "theon", name: "Theon Greyjoy", look: LOOKS.theon, at: [9, 25], facing: 2, arm: "bow", colors: GREYJOY, talk: "theon" },
  { id: "jory", name: "Jory Cassel", look: LOOKS.jory, at: [19, 27], facing: 0, arm: "sword", shield: true, colors: STARK, talk: "jory" },
  { id: "mikken", name: "Mikken", look: LOOKS.mikken, at: [31, 27], facing: 2, arm: "hammer", talk: "mikken" },
  { id: "farlen", name: "Farlen", look: LOOKS.farlen, at: [11, 28], facing: 1, talk: "farlen" },
  { id: "hodd", name: "Hodd the Drover", look: LOOKS.hodd, at: [28, 24], facing: 2, says: ["Winter is coming, they say. It has been coming my whole life, and this year I believe them.", "Turnips. Forty sacks of turnips, and the castle wants forty more. Nobody in the North has ever been tired of a turnip."] },
  { id: "crow", name: "A black brother", look: LOOKS.crow, at: [26, 27], facing: 2, talk: "crow" },
  {
    id: "washer",
    name: "Washerwoman",
    look: LOOKS.washer,
    at: [17, 21],
    route: [
      [18, 20],
      [9, 15],
      [17, 22],
      [24, 17],
    ],
    says: ["Mind the water. It's warm, but it won't stay warm on you.", "Lord Eddard's sheets, the steward's sheets, the guards' sheets. Nobody ever brings a sheet back to me clean."],
  },
  {
    id: "groom",
    name: "Stable boy",
    look: LOOKS.groom,
    at: [25, 20],
    route: [
      [25, 20],
      [34, 14],
      [22, 26],
    ],
    says: ["A raven came this morning. Maester Luwin went past me like his robe was on fire.", "They say there's a wolf in the broken tower out in the Wolfswood. A big one."],
  },
];

export const yard: Place = {
  id: "yard",
  name: "The Yard",
  region: "Winterfell",
  theme: "moor",
  wintry: true,
  salt: 7,
  cols: YC,
  rows: YR,
  terrain: yardGround(),
  waters: [],
  trails: YARD_EARTH,
  outside: "moor",
  ambience: { mood: "cold", snow: 0.5 },
  sounds: { wind: 0.5, fire: 0.25 },
  arrivals: {
    fromChamber: { tx: 28, ty: 12, facing: 0 },
    fromKeep: { tx: 19, ty: 13, facing: 0 },
    fromHall: { tx: 7, ty: 14, facing: 0 },
    fromTurret: { tx: 33, ty: 13, facing: 0 },
    fromGodswood: { tx: 13, ty: 7, facing: 0 },
    fromSouth: { tx: 20, ty: 26, facing: 1 },
  },
  exits: [
    { id: "to-chamber", to: "chamber", tiles: [[28, 11]], name: "the guest tower", arrive: "door", door: true },
    { id: "to-keep", to: "keep", tiles: [[19, 12], [20, 12]], name: "the Great Keep", arrive: "door", door: true },
    { id: "to-hall", to: "hall", tiles: [[6, 13], [7, 13]], name: "the Great Hall", arrive: "door", door: true },
    { id: "to-turret", to: "turret", tiles: [[33, 12]], name: "Maester Luwin's turret", arrive: "door", door: true },
    { id: "to-godswood", to: "godswood", tiles: [[13, 6]], name: "the godswood", arrive: "gate" },
    { id: "to-south", to: "wolfswood", tiles: [[19, 30], [20, 30], [19, 29], [20, 29]], name: "the south gate", arrive: "gate" },
  ],
  pieces: yardPieces,
  people: yardPeople,
  beasts: [
    { id: "greywind", kind: "direwolf", at: [12, 22], name: "Grey Wind", coat: "grey" },
    { id: "raven-1", kind: "raven", at: [35, 13], roam: 2, name: "A raven" },
  ],
};

// ---------------------------------------------------------------------------------------------
// Your chamber, up in the guest tower

const chamberRoom = room(12, 14, [5, 6]);
export const chamber: Place = {
  id: "chamber",
  name: "Your Chamber",
  region: "The guest tower, Winterfell",
  theme: "inside",
  salt: 11,
  cols: 12,
  rows: 14,
  terrain: chamberRoom.done(),
  waters: [],
  interior: { floor: "darkboards", wall: "stone" },
  outside: "indoors",
  ambience: { mood: "chamber" },
  sounds: { fire: 0.6, wind: 0.2 },
  arrivals: {
    start: { tx: 4, ty: 5, facing: 3 },
    door: { tx: 5, ty: 12, facing: 1 },
  },
  exits: [{ id: "chamber-out", to: "yard", tiles: [[5, 13], [6, 13]], name: "the stair down", arrive: "fromChamber" }],
  pieces: [
    put("bed", CHAMBER_BED, 1.5, 3.1, { block: [[1, 3], [2, 3]], look: "Your bed, with three furs on it, and still not quite warm enough." }),
    put("chest", CHEST, 1.5, 4.6, { block: [[1, 4], [2, 4]], look: "Everything you own, which fits in one chest with room to spare." }),
    { id: "hearth", sprite: greatHearth(120), x: 8.5 * T, y: 3 * T + 2, tiles: [[7, 3], [8, 3], [9, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 40, h: 30 }, look: "The fire's been built up high. Old Nan always says a cold room makes for bad dreams." },
    { id: "books", sprite: BOOKSHELF, x: 4.6 * T, y: 3 * T + 2, tiles: [[4, 3], [5, 3]], look: "Shelves of Maester Luwin's cast-off books. Most of them are about ravens." },
    { id: "window", sprite: castleWindow(1), x: 10.5 * T, y: 3 * T - 6, tiles: [], wall: true, look: "Snow on the sill. Below, the yard is grey and busy, and somebody is already shouting at somebody." },
    { id: "stool", sprite: STOOL, x: 7.5 * T, y: 4.5 * T - 1, tiles: [[7, 4]] },
    { id: "rug", sprite: pelt(3, "#857767"), x: 6 * T, y: 6.6 * T, tiles: [], flat: true },
    { id: "rug-2", sprite: pelt(9, "#6f6458"), x: 6.5 * T, y: 10.4 * T, tiles: [], flat: true },
    put("writing", DESK, 2.5, 8.6, { block: [[2, 8], [3, 8]], lights: [{ dx: 10, dy: -34, r: 120, strength: 0.55, glow: 0.4 }], look: "A writing desk with a stub of candle, a pot of ink gone thick with cold, and a letter you have started three times." }),
    put("writing-stool", STOOL, 2.5, 9.7),
    put("rack", WEAPON_RACK, 9.5, 9, { block: [[9, 9], [10, 9]], look: "A practice sword, a bow with no string, and a space where a real blade should hang." }),
    put("trunk", CHEST, 9.8, 11.2, { look: "Your riding things: boots, a cloak, a saddlebag that still smells of the road." }),
    sconce("sconce", 3, 2, 40),
  ],
  people: [{ id: "nan", name: "Old Nan", look: LOOKS.nan, at: [7, 4], facing: 0, pose: "sit", perch: { lap: 18, ground: 0 }, talk: "nan" }],
};

// ---------------------------------------------------------------------------------------------
// Maester Luwin's turret

const turretRoom = room(12, 14, [5, 6]);
export const turret: Place = {
  id: "turret",
  name: "Maester Luwin's Turret",
  region: "Winterfell",
  theme: "inside",
  salt: 13,
  cols: 12,
  rows: 14,
  terrain: turretRoom.done(),
  waters: [],
  interior: { floor: "flag", wall: "stone" },
  outside: "indoors",
  ambience: { mood: "chamber" },
  sounds: { fire: 0.5 },
  arrivals: {
    door: { tx: 5, ty: 12, facing: 1 },
    bed: { tx: 3, ty: 5, facing: 3 },
  },
  exits: [{ id: "turret-out", to: "yard", tiles: [[5, 13], [6, 13]], name: "the turret door", arrive: "fromTurret" }],
  pieces: [
    { id: "books-1", sprite: BOOKSHELF, x: 2 * T, y: 3 * T + 2, tiles: [[1, 3], [2, 3]], look: "The Citadel's histories, two hundred years of weather, and a book on the care of ravens with every page annotated." },
    { id: "books-2", sprite: BOOKSHELF, x: 4.4 * T, y: 3 * T + 2, tiles: [[4, 3], [5, 3]], look: "Star charts, herbals, and a slim book on dragons that somebody has hidden behind the others." },
    { id: "ravens", sprite: RAVEN_CAGE, x: 9.5 * T, y: 3 * T + 30, tiles: [[9, 3]], look: "Luwin's own ravens, black and clever, watching your hands for bread." },
    { id: "window", sprite: castleWindow(2), x: 7.5 * T, y: 3 * T - 6, tiles: [], wall: true },
    put("desk", DESK, 6.5, 5, { block: [[6, 5], [7, 5]], look: "Letters, wax, a scale for weighing herbs, and a raven's scroll pinned flat under a candlestick. THEY ARE COMING." }),
    put("bed", CHAMBER_BED, 1.5, 5.2, { block: [[1, 5], [2, 5]], look: "A narrow cot for the sick, and for the stubborn." }),
    put("chest", CHEST, 10, 6, { look: "Locked. Maester's business." }),
    { id: "rug", sprite: pelt(5, "#8f877c"), x: 6 * T, y: 8.4 * T, tiles: [], flat: true },
    put("herbs", SACKS, 2, 10, { block: [[2, 10]], look: "Sacks of dried herbs, labelled in Luwin's small hand: feverfew, poppy, tansy, and one marked DO NOT, underlined twice." }),
    put("stores", barrels(2, 4), 10, 10.4, { block: [[9, 10], [10, 10]], look: "Vinegar, lamp oil, and something for the ravens that you would rather not smell again." }),
    put("stool", STOOL, 7.5, 10.6),
    sconce("sconce-1", 3.2, 2, 40),
    sconce("sconce-2", 10.6, 2, 40),
  ],
  people: [{ id: "luwin", name: "Maester Luwin", look: LOOKS.luwin, at: [7, 6], facing: 0, talk: "luwin", when: (s) => Boolean(s.flags.heardTheRaven) }],
  beasts: [{ id: "raven-t", kind: "raven", at: [9, 4], name: "A raven" }],
};

// ---------------------------------------------------------------------------------------------
// The Great Hall

const hallRoom = room(24, 14, [11, 12]);
/** The two long tables: where each stands (its middle, in tiles), and who sits along its far side. */
const TABLES = [
  { x: 11.5, row: 7, sat: [7, 10, 14] },
  { x: 12.5, row: 10, sat: [8, 12, 16] },
] as const;
const DINER_NAMES = ["A northman", "A lady of the castle", "An old guardsman", "A cook's girl", "A wildling hostage", "A Karstark rider"];
const DINER_SAYS = [
  ["Pass the bread. No, the other bread.", "They say the Lord's going to send a rider south. Poor soul."],
  ["My father fought at the Trident, and he never let any of us forget it.", "Snow in summer. Never good."],
];
const hallDiners: Person[] = TABLES.flatMap((t, ti) =>
  t.sat.map((x, k) => {
    const n = ti * 3 + k;
    // Sitting on the bench behind the table, facing us: the table hides their knees.
    return { id: `diner-${n}`, name: DINER_NAMES[n]!, look: DINERS[n]!, at: [x, t.row - 0.2] as const, facing: 0 as const, pose: "sit" as const, perch: { lap: 21, ground: 0 }, says: DINER_SAYS[n % 2]! };
  }),
);
const hallTables: Piece[] = TABLES.flatMap((t, ti) => {
  const sitY = (t.row - 0.2 + 0.5) * T;
  return [
    { id: `bench-${ti}`, sprite: bench(9), x: t.x * T, y: sitY - 1, tiles: [] },
    { id: `table-${ti}`, sprite: feastTable(9, ti + 1, true), x: t.x * T, y: (t.row + 1) * T, tiles: tiles(Math.round(t.x - 4.5), t.row, 9, 1), look: ti ? "Bread, salt, broth, and a whole wheel of cheese that somebody has already started on with a dagger." : "Trenchers and horn cups. The bread is black and the broth is hot, and nobody in the North has ever asked for more." },
  ];
});

export const hall: Place = {
  id: "hall",
  name: "The Great Hall",
  region: "Winterfell",
  theme: "inside",
  salt: 17,
  cols: 24,
  rows: 14,
  terrain: hallRoom.done(),
  waters: [],
  interior: { floor: "rush", wall: "stone" },
  outside: "indoors",
  ambience: { mood: "hall" },
  sounds: { fire: 0.8 },
  arrivals: { door: { tx: 11, ty: 12, facing: 1 } },
  exits: [{ id: "hall-out", to: "yard", tiles: [[11, 13], [12, 13]], name: "the hall doors", arrive: "fromHall" }],
  pieces: [
    { id: "dais", sprite: dais(6), x: 12 * T, y: 4.3 * T, tiles: [], flat: true },
    { id: "seat", sprite: HIGH_SEAT, x: 12 * T, y: 3.9 * T, tiles: [[11, 3], [12, 3]], look: "The high seat of Winterfell, carved with direwolves, empty for now." },
    { id: "banner-l", sprite: wallBanner(STARK, 130), x: 8.6 * T, y: 3 * T - 4, tiles: [], wall: true },
    { id: "banner-r", sprite: wallBanner(STARK, 130), x: 15.4 * T, y: 3 * T - 4, tiles: [], wall: true },
    { id: "banner-t", sprite: wallBanner(TULLY, 110), x: 20.5 * T, y: 3 * T - 8, tiles: [], wall: true, look: "The trout of House Tully, blue and red, for Lady Catelyn, who is at Riverrun with her father." },
    { id: "hearth", sprite: greatHearth(170), x: 4 * T, y: 3 * T + 2, tiles: [[2, 3], [3, 3], [4, 3], [5, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 60, h: 40 }, look: "A hearth you could roast an ox in, and on feast days somebody does." },
    ...hallTables,
    { id: "chand-1", sprite: CHANDELIER, x: 8 * T, y: 6.2 * T, tiles: [], over: true, lights: [{ dx: 0, dy: -20, r: 170, strength: 0.7, glow: 0.6 }] },
    { id: "chand-2", sprite: CHANDELIER, x: 16 * T, y: 6.2 * T, tiles: [], over: true, lights: [{ dx: 0, dy: -20, r: 170, strength: 0.7, glow: 0.6 }] },
    sconce("sc-1", 7.2, 2, 44),
    sconce("sc-2", 16.8, 2, 44),
    sconce("sc-3", 22, 2, 44),
    { id: "window", sprite: castleWindow(3), x: 18.4 * T, y: 3 * T - 6, tiles: [], wall: true },
    { id: "rug-1", sprite: pelt(7, "#8a8378"), x: 4 * T, y: 5.4 * T, tiles: [], flat: true },
  ],
  people: [
    { id: "poole", name: "Vayon Poole", look: LOOKS.poole, at: [13, 5], facing: 0, talk: "poole" },
    { id: "guest", name: "A grey-cloaked guest", look: LOOKS.guest, at: [21, 10], facing: 2, talk: "guest" },
    { id: "cook", name: "A serving woman", look: LOOKS.cook, at: [6, 9], route: [[6, 9], [18, 9], [19, 6], [5, 6]], says: ["Hot broth, hot bread, cold ale. You'd think it was a feast day.", "Mind the dogs. They'll have your supper out of your hand."] },
    ...hallDiners,
  ],
  beasts: [],
};

// ---------------------------------------------------------------------------------------------
// The Great Keep: Lord Eddard's hall

const keepRoom = room(16, 12, [7, 8]);
export const keep: Place = {
  id: "keep",
  name: "The Great Keep",
  region: "Lord Eddard's hall, Winterfell",
  theme: "inside",
  salt: 19,
  cols: 16,
  rows: 12,
  terrain: keepRoom.done(),
  waters: [],
  interior: { floor: "flag", wall: "stone" },
  outside: "indoors",
  ambience: { mood: "hall" },
  sounds: { fire: 0.6, wind: 0.15 },
  arrivals: { door: { tx: 7, ty: 10, facing: 1 } },
  exits: [{ id: "keep-out", to: "yard", tiles: [[7, 11], [8, 11]], name: "the keep door", arrive: "fromKeep" }],
  pieces: [
    { id: "dais", sprite: dais(4), x: 8 * T, y: 4.3 * T, tiles: [], flat: true },
    { id: "seat", sprite: HIGH_SEAT, x: 8 * T, y: 3.9 * T, tiles: [[7, 3], [8, 3]], look: "The lord's seat, hard oak and harder judgments." },
    { id: "window", sprite: castleWindow(4), x: 2.2 * T, y: 3 * T - 6, tiles: [], wall: true },
    { id: "banner-l", sprite: wallBanner(STARK, 140), x: 4.4 * T, y: 3 * T - 2, tiles: [], wall: true },
    sconce("sc-1", 5.8, 2, 44),
    sconce("sc-2", 9.7, 2, 44),
    { id: "banner-r", sprite: wallBanner(STARK, 140), x: 11 * T, y: 3 * T - 2, tiles: [], wall: true },
    { id: "hearth", sprite: greatHearth(140), x: 13.3 * T, y: 3 * T + 2, tiles: [[12, 3], [13, 3], [14, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 50, h: 36 }, look: "Ice on the outside of the window, and a fire like a forge on the inside." },
    { id: "rug", sprite: pelt(9, "#9e968a"), x: 8 * T, y: 7 * T, tiles: [], flat: true },
  ],
  people: [{ id: "eddard", name: "Lord Eddard Stark", look: LOOKS.eddard, at: [8, 5], facing: 0, arm: "longsword", colors: STARK, talk: "eddard" }],
  beasts: [{ id: "ned-wolf", kind: "direwolf", at: [10, 5], name: "Lord Eddard's direwolf", coat: "white" }],
};

// ---------------------------------------------------------------------------------------------
// The godswood

const GC = 30;
const GR = 26;
const GODS_PATH: readonly (readonly [number, number])[] = [
  [15.5, 26.5],
  [15, 20],
  [15.5, 14.5],
];
function godswoodGround(): Terrain[] {
  const b = terrainBuilder(GC, GR, ".");
  const { rect: r, oval } = b;
  // The thick of the old wood all round.
  r(0, 0, GC, 3, "T");
  r(0, 0, 3, GR, "T");
  r(GC - 3, 0, 3, GR, "T");
  r(0, GR - 2, 12, 2, "T");
  r(18, GR - 2, 12, 2, "T");
  // A path in from the gate, and moss about the heart tree.
  b.stroke(GODS_PATH, 2, "d");
  oval(15, 11, 6, 4, "m");
  oval(21.5, 13.5, 3, 2.2, "w");
  return b.t;
}
const godswoodTrees: Tree[] = [
  [5, 5],
  [8, 4],
  [24, 5],
  [22, 3.5],
  [4, 10],
  [6, 15],
  [4, 20],
  [25, 10],
  [26, 17],
  [23, 20],
  [8, 21],
  [10, 6],
  [19, 5],
  [7, 11],
].map(([tx, ty], i) => ({ id: `pine-${i}`, kind: i % 4 === 1 ? "ancient" : "pine", tx: Math.floor(tx!), ty: Math.floor(ty!) }) as Tree);

export const godswood: Place = thicken({
  id: "godswood",
  name: "The Godswood",
  region: "Winterfell",
  theme: "woodland",
  wintry: true,
  salt: 23,
  cols: GC,
  rows: GR,
  terrain: godswoodGround(),
  waters: [{ kind: "pond", id: "hot-pool", cx: 21.5, cy: 13.5, rx: 3, ry: 2.2, seed: 5, reflect: "trees" }],
  trails: [{ pts: GODS_PATH, width: 2 }],
  outside: "woods",
  ambience: { mood: "shade", snow: 0.35, steam: [[21, 13], [20, 14], [22, 14]] },
  sounds: { wind: 0.35, water: 0.3, owl: 0.15 },
  arrivals: { gate: { tx: 15, ty: 23, facing: 1 } },
  exits: [{ id: "godswood-out", to: "yard", tiles: [[14, 25], [15, 25], [16, 25]], name: "the gate back to the yard", arrive: "fromGodswood" }],
  pieces: [
    put("weirwood", WEIRWOOD, 15, 10, { block: [[14, 10], [15, 10], [16, 10]], scene: "heart-tree" }),
    put("cairn", CAIRN, 11, 13, { when: (s) => s.beasts.some((b) => !b.alive), scene: "cairn" }),
  ],
  trees: godswoodTrees,
  people: [{ id: "septa", name: "Septa Mordane", look: LOOKS.septa, at: [12, 16], facing: 3, talk: "septa" }],
  beasts: [{ id: "raven-g", kind: "raven", at: [18, 9], roam: 2, name: "A raven" }],
}, { kinds: ["pine", "pine", "cloudpine", "ancient"], seed: 23, density: 0.2 });

// ---------------------------------------------------------------------------------------------
// The Wolfswood, south along the road

const WC = 32;
const WR = 60;
/** The road south, winding through the wood (tiles). */
const ROAD: readonly (readonly [number, number])[] = [
  [16, 5.5],
  [16, 12],
  [13, 20],
  [14, 28],
  [18, 36],
  [16, 44],
  [12, 52],
  [15, 60.5],
];
function wolfswoodGround(): Terrain[] {
  const b = terrainBuilder(WC, WR, ".");
  const { rect: r } = b;
  b.stroke(ROAD, 2.4, "d");
  // Winterfell's walls along the top.
  r(0, 0, WC, 6, "C");
  // The wood thick on either side.
  r(0, 6, 3, WR - 6, "T");
  r(WC - 3, 6, 3, WR - 6, "T");
  // Clearings: the broken tower's, and a hollow where the wolves lie up.
  b.oval(25, 22, 4, 3.2, "l");
  b.oval(8, 41, 4, 3, "l");
  return b.t;
}
const wolfswoodTrees: Tree[] = [];
{
  // Pines scattered either side of the road (kept off it, and out of the clearings).
  const spots: [number, number][] = [
    [5, 9], [8, 12], [4, 15], [9, 17], [6, 22], [4, 27], [9, 29], [6, 33], [4, 37], [9, 46], [5, 49], [8, 55], [4, 57],
    [22, 9], [26, 11], [23, 14], [28, 16], [21, 18], [27, 28], [23, 30], [26, 34], [24, 39], [28, 42], [22, 47], [26, 50], [24, 55], [28, 57],
    [12, 9], [20, 25], [10, 25], [21, 41], [19, 52], [10, 36], [10, 47],
  ];
  spots.forEach(([tx, ty], i) => wolfswoodTrees.push({ id: `wp-${i}`, kind: i % 5 === 2 ? "birch" : "pine", tx, ty }));
}
/** The wolves in the hollow, until you've seen them off. */
const wolvesAbout = (s: Save) => !s.flags["beat:wolf-1"] && !s.flags["beat:wolf-2"];

export const wolfswood: Place = thicken({
  id: "wolfswood",
  name: "The Wolfswood",
  region: "South of Winterfell",
  theme: "woodland",
  wintry: true,
  salt: 29,
  cols: WC,
  rows: WR,
  terrain: wolfswoodGround(),
  waters: [],
  trails: [{ pts: ROAD, width: 2.4 }],
  outside: "woods",
  ambience: { mood: "cold", snow: 0.7 },
  sounds: { wind: 0.7, owl: 0.2 },
  arrivals: { gate: { tx: 16, ty: 7, facing: 0 }, south: { tx: 15, ty: 57, facing: 1 } },
  exits: [
    { id: "wolfswood-gate", to: "yard", tiles: [[15, 6], [16, 6]], name: "Winterfell's south gate", arrive: "fromSouth" },
    { id: "wolfswood-south", to: "moat", tiles: [[14, 59], [15, 59], [16, 59]], name: "the road south", arrive: "north" },
  ],
  pieces: [
    stand("wf-wall-w", curtainWall(13, 8, 170), 6.5 * T, 6 * T),
    stand("wf-wall-e", curtainWall(13, 9, 170), 25.5 * T, 6 * T),
    stand("wf-gate", GATEHOUSE, 16 * T, 6 * T + 2, { name: "the south gate", enter: "wolfswood-gate" }),
    put("sign", SIGNPOST, 18, 9, { look: "THE WOLFSWOOD. South to Moat Cailin. Stay on the road after dark." }),
    stand("broken-tower", roundTower("broken", 3, 260), 26 * T, 21 * T, { name: "the broken tower", scene: "broken-tower", tiles: tiles(24, 19, 4, 2) }),
  ],
  trees: wolfswoodTrees,
  people: [
    { id: "hunter", name: "Harwin the hunter", look: LOOKS.hunter, at: [14, 15], facing: 0, arm: "bow", talk: "hunter" },
    { id: "bandit-1", name: "A bandit", look: LOOKS.bandit, at: [13, 30], facing: 1, arm: "axe", talk: "bandits", when: (s) => !s.flags.bandits },
    { id: "bandit-2", name: "A bandit", look: LOOKS.bandit2, at: [16, 31], facing: 1, arm: "spear", talk: "bandits", when: (s) => !s.flags.bandits },
    { id: "outrider", name: "A Stark outrider", look: LOOKS.outrider, at: [13, 49], facing: 1, arm: "sword", shield: true, colors: STARK, talk: "outrider" },
  ],
  beasts: [
    { id: "wolf-1", kind: "wolf", at: [8, 40], roam: 2, foe: "3", coat: "grey", when: wolvesAbout },
    { id: "wolf-2", kind: "wolf", at: [10, 42], roam: 2, foe: "4", coat: "black", when: wolvesAbout },
  ],
  triggers: [{ tiles: tiles(10, 28, 10, 1), scene: "bandits" }],
}, { kinds: ["pine", "pine", "pine", "cloudpine", "birch"], seed: 61, density: 0.16 });

export const WINTERFELL: Record<string, Place> = { yard, chamber, turret, hall, keep, godswood, wolfswood };
