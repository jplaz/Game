/*
 * The Crownlands: the kingsroad a day north of the city (the milestone, and the robbers' hole in
 * the bank behind it), and King's Landing itself: the Red Keep's outer ward with the Tower of the
 * Hand and the maesters' hall, the throne room and the Iron Throne, and the Grand Maester's warm
 * rooms, where the grey chain ends.
 */
import { terrainBuilder, type Terrain } from "../../bloom/content/areas/types";
import type { Look } from "../../bloom/art/character";
import { chair, table } from "../../bloom/art/furnish";
import { homeRug } from "../../bloom/art/rugs";
import { fountainSprite } from "../../bloom/art/structures";
import { GARB, HELM, bearing, type Colors } from "../art/garb";
import { BOOKSHELF, CHEST, DESK, HEARTH_FIRE, RAVEN_CAGE, SIGNPOST, barrels, castleWindow, crates, greatHearth, pelt } from "../art/props";
import { WAGON, caveMouth, hallFront, stoneTower } from "../art/realm";
import type { Person, Piece, Place, Tree } from "../place";
import { LANNISTER } from "./west";
import { T, banner, brazier, cave, court, lampAt, lordsHall, put, rock, roseBed, sconce, stand, tiles, thicken } from "./kit";

/** The crown's colors: Baratheon's stag on gold, quartered with Lannister's lion. */
export const ROYAL: Colors = { field: "#d8a92a", charge: "#231b14", sigil: "stag" };
const royal = (l: Look) => bearing(l, ROYAL);
const KINGSGUARD: Colors = { field: "#ecebe6", charge: "#c9c6bd", sigil: "none" };
const GOLD_CLOAK: Colors = { field: "#c9a23c", charge: "#3b3226", sigil: "none" };

export const CROWN_LOOKS = {
  cersei: bearing({ skin: 0, hair: 6, style: 19, outfit: GARB.gown, tint: "#8f2a2f", hat: HELM.crown, dress: 0, cloak: "#d6b45a" }, LANNISTER),
  pycelle: { skin: 1, hair: 5, style: 14, beard: 4, build: 1, outfit: GARB.maester, tint: "#5e5a55", hat: 0, dress: 0 } as Look,
  varys: { skin: 1, hair: 0, style: 14, beard: 0, build: 1, outfit: GARB.doublet, tint: "#6a5a7a", hat: 0, dress: 0, cloak: "#7d6a8a" } as Look,
  baelish: { skin: 1, hair: 3, style: 11, beard: 1, build: 1, outfit: GARB.doublet, tint: "#4a5a4a", hat: 0, dress: 0, cloak: "#3e4a3e" } as Look,
  hound: { skin: 2, hair: 3, style: 1, beard: 1, build: 1, outfit: GARB.plate, tint: "#54565a", hat: 0, dress: 0, cloak: "#3f3f42" } as Look,
  mountain: bearing({ skin: 2, hair: 3, style: 13, beard: 3, build: 1, outfit: GARB.plate, tint: "#4e5054", hat: HELM.halfhelm, dress: 0 }, { field: "#c8a43a", charge: "#1c1a16", sigil: "none" }),
  kingsguard: bearing({ skin: 1, hair: 2, style: 13, beard: 2, build: 1, outfit: GARB.plate, hat: HELM.halfhelm, dress: 0, cloak: "#efeee9" }, KINGSGUARD),
  meryn: bearing({ skin: 1, hair: 4, style: 13, beard: 1, build: 1, outfit: GARB.plate, hat: 0, dress: 0, cloak: "#efeee9" }, KINGSGUARD),
  goldcloak: bearing({ skin: 2, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#c9a23c" }, GOLD_CLOAK),
  herald: royal({ skin: 1, hair: 2, style: 11, beard: 0, build: 1, outfit: GARB.doublet, tint: "#d8a92a", hat: 0, dress: 0 }),
  agent: { skin: 1, hair: 1, style: 11, beard: 1, build: 1, outfit: GARB.doublet, tint: "#5d5f63", hat: 0, dress: 0, cloak: "#6f7174" } as Look,
  lady: { skin: 0, hair: 2, style: 15, outfit: GARB.gown, tint: "#7a5a8a", hat: 0, dress: 0 } as Look,
  lord: { skin: 3, hair: 1, style: 11, beard: 2, build: 1, outfit: GARB.doublet, tint: "#5a6a7a", hat: 0, dress: 0, cloak: "#4a5462" } as Look,
};

// ---------------------------------------------------------------------------------------------
// The kingsroad, a day north of the city

const KC = 24;
const KR = 28;
const KINGSROAD = [[12.5, -0.5], [11.6, 8], [13, 16], [12, 28.5]] as const;
const HOLE_PATH = [[11.8, 13], [8, 15.4], [5, 15.6]] as const;
const KTRAILS = [
  { pts: KINGSROAD, width: 2.6 },
  { pts: HOLE_PATH, width: 1.4 },
];
function kingsroadGround(): Terrain[] {
  const b = terrainBuilder(KC, KR, ".");
  // The Kingswood either side, and the bank the robbers' hole goes into.
  b.rect(0, 0, 6, 9, "T");
  b.rect(18, 0, 6, KR, "T");
  b.rect(0, 20, 6, 8, "T");
  b.rect(1, 9, 7, 6, "R");
  b.oval(15, 6, 2.5, 3, "l");
  b.oval(8, 23, 2, 3, "l");
  for (const t of KTRAILS) b.stroke(t.pts, t.width, "d");
  return b.t;
}
const kingsroadTrees: Tree[] = [
  [8, 3], [15, 2], [16, 11], [8, 19], [15, 21], [16, 25], [9, 26], [7, 6], [16, 16],
].map(([tx, ty], i) => ({ id: `kr-tree-${i}`, kind: (["oak", "beech", "oak", "maple"] as const)[i % 4]!, tx: tx!, ty: ty! }));
export const kingsroad: Place = thicken({
  id: "kingsroad",
  name: "The Kingsroad",
  region: "A day north of King's Landing",
  month: 9,
  theme: "woodland",
  salt: 89,
  cols: KC,
  rows: KR,
  terrain: kingsroadGround(),
  waters: [],
  trails: KTRAILS,
  outside: "woods",
  ambience: { mood: "dusk" },
  sounds: { wind: 0.3, owl: 0.3, birds: 0.1 },
  arrivals: { road: { tx: 12, ty: 25, facing: 1 }, fromHole: { tx: 4, ty: 16, facing: 0 } },
  exits: [
    { id: "to-hole", to: "robbers-hole", tiles: [[4, 15], [5, 15]], name: "the robbers' hole", arrive: "mouth", door: true },
    { id: "road", to: "@road", tiles: [[11, 0], [12, 0], [13, 0], [11, 27], [12, 27], [13, 27]], name: "the kingsroad", arrive: "road" },
  ],
  pieces: [
    stand("hole-mouth", caveMouth(9, "grey"), 4.5, 15, { name: "the robbers' hole", enter: "to-hole" }),
    put("milestone", SIGNPOST, 14, 13, { look: "A milestone: KING'S LANDING, ONE DAY. Somebody has chalked a link of chain on it, very neatly." }),
    put("kr-wagon", WAGON, 15, 18, { block: [[14, 18], [15, 18], [16, 18]], look: "A grey wagon, empty, its team gone. The tilt has been slashed open by somebody looking for something, and not finding it." }),
    rock("kr-rock-1", 9, 10, 4),
    rock("kr-rock-2", 16, 8, 8),
  ],
  trees: kingsroadTrees,
  people: [
    { id: "agent", name: "A man in good boots", look: CROWN_LOOKS.agent, at: [14, 11.6], facing: 0, talk: "agent", when: (s) => Boolean(s.flags.greyLetter) && !s.flags.offered },
    { id: "kr-goldcloak", name: "A gold cloak", look: CROWN_LOOKS.goldcloak, at: [11, 20], facing: 0, arm: "spear", colors: GOLD_CLOAK, says: ["The city's a day south. Keep to the road; the Kingswood has outlaws, and worse, it has knights.", "Grey wagons? Plenty, all summer. Paid their tolls in new silver. Who asks questions of silver?"] },
  ],
  beasts: [],
}, { kinds: ["oak", "beech", "alder", "maple", "redmaple"], seed: 71, density: 0.12 });

export const robbersHole: Place = cave({
  id: "robbers-hole",
  name: "The Robbers' Hole",
  region: "The kingsroad",
  salt: 97,
  // (Lit like a room, for once: lamps on every ledge.)
  mood: "chamber",
  out: { to: "kingsroad", arrive: "fromHole" },
  pieces: [
    put("rh-table", table("tb-rh-table", { shape: "square", wood: "#6a4f38", cloth: { col: "#7d7f83", kind: "plain" } }), 6, 7, { block: [[5, 7], [6, 7]], look: "Somebody has laid the robbers' hole like a room: a table with a grey cloth, two chairs, and a lamp." }),
    put("rh-chair-1", chair("tb-rh-chair-1", { style: "ladder", col: "#6a4f38", facing: "right" }), 4, 7),
    put("rh-chair-2", chair("tb-rh-chair-2", { style: "ladder", col: "#6a4f38", facing: "left" }), 8, 7),
    put("rh-barrels", barrels(2, 15), 10.5, 4, { block: [[10, 4], [11, 4]] }),
    put("rh-crates", crates(12), 2, 4),
    lampAt("rh-lamp-1", 6, 6.6, { tiles: [] }),
    lampAt("rh-lamp-2", 2.5, 12.2, { tiles: [] }),
    lampAt("rh-lamp-3", 10.5, 11.2, { tiles: [] }),
  ],
  people: [],
});

// ---------------------------------------------------------------------------------------------
// The Red Keep's outer ward

const KLC = 32;
const KLR = 30;
function redKeep() {
  const c = court({ id: "kl", colors: ROYAL, stone: "red", cols: KLC, rows: KLR, keepX: 16, keepName: "the throne room", keepEnter: "kl-in", seed: 9, corners: "crenel" });
  const { b } = c;
  // The maesters' hall along the west side, the Tower of the Hand to the east.
  b.rect(1, 4, 10, 9, "C");
  b.rect(24, 6, 4, 4, "C");
  // The ward's flagstones: the gate to the throne room, the walks to the hall and the tower.
  b.rect(15, 12, 2, 15, "p");
  b.rect(5, 13, 22, 2, "p");
  b.rect(5, 13, 2, 3, "p");
  // Beds and lawns: this is the south.
  b.rect(2, 17, 4, 1, "s");
  b.rect(26, 17, 4, 1, "s");
  b.oval(8, 21, 3.5, 2, "m");
  b.oval(24, 21, 3.5, 2, "m");
  return c;
}
const klCourt = redKeep();
const klPieces: Piece[] = [
  ...roseBed("kl-bed-a", 2, 17, 4, 1, "red"),
  ...roseBed("kl-bed-b", 26, 17, 4, 1, "gold"),
  ...klCourt.pieces,
  stand("maesters-hall", hallFront("red", 4), 6, 13, { name: "the maesters' hall", enter: "to-pycelle", lights: [{ dx: -120, dy: -150, r: 60, strength: 0.5 }, { dx: 120, dy: -150, r: 60, strength: 0.5 }] }),
  stand("hand-tower", stoneTower("red", "crenel", 11, 380), 26, 10, { name: "the Tower of the Hand", look: "The Tower of the Hand. Lord Tywin rules from the top of it, and the city feels it all the way down to the river." }),
  banner("kl-banner-1", ROYAL, 13, 12, "The crowned stag of Baratheon, quartered with the Lannister lion. The lion is bigger. Everybody has noticed."),
  banner("kl-banner-2", ROYAL, 18, 12, "The crowned stag and the lion, side by side, not quite looking at each other.", 2),
  put("kl-fountain", fountainSprite(true, "italian"), 16, 20, { block: tiles(15, 19, 2, 2), look: "A fountain of red marble, three dragons spouting water. Nobody has got round to replacing the dragons." }),
  brazier("kl-brz-1", 12, 15),
  brazier("kl-brz-2", 19, 15),
  put("kl-barrels", barrels(3, 17), 28, 24, { block: [[28, 24], [29, 24]] }),
  put("kl-crates", crates(14), 3, 24),
];
const klTrees: Tree[] = [
  { id: "kl-cypress-1", kind: "cypress", tx: 3, ty: 15 },
  { id: "kl-cypress-2", kind: "cypress", tx: 28, ty: 15 },
  { id: "kl-olive", kind: "olive", tx: 9, ty: 24 },
  { id: "kl-lemon", kind: "lemon", tx: 23, ty: 24 },
  { id: "kl-cypress-3", kind: "cypress", tx: 29, ty: 12 },
];
const klPeople: Person[] = [
  { id: "kl-gold-1", name: "A gold cloak", look: CROWN_LOOKS.goldcloak, at: [14, 13], facing: 0, arm: "spear", colors: GOLD_CLOAK, talk: "kl-gate" },
  { id: "kl-gold-2", name: "A gold cloak", look: CROWN_LOOKS.goldcloak, at: [17, 13], facing: 0, arm: "spear", colors: GOLD_CLOAK, talk: "kl-gate" },
  { id: "varys", name: "Lord Varys", look: CROWN_LOOKS.varys, at: [21, 19], facing: 2, talk: "varys" },
  { id: "baelish", name: "Lord Petyr Baelish", look: CROWN_LOOKS.baelish, at: [10, 18], facing: 3, talk: "baelish" },
  { id: "hound", name: "Sandor Clegane", look: CROWN_LOOKS.hound, at: [25, 13.6], facing: 2, arm: "longsword", talk: "hound" },
  { id: "meryn", name: "Ser Meryn Trant", look: CROWN_LOOKS.meryn, at: [8, 14.6], facing: 3, arm: "sword", shield: true, colors: KINGSGUARD, talk: "meryn" },
  { id: "kl-lady", name: "A lady of the court", look: CROWN_LOOKS.lady, at: [12, 22], route: [[12, 22], [20, 23], [16, 17]], says: ["A sigil-rider! How thrilling. Do you have any scandal? I collect scandal. I have nearly the full set.", "They say the Grand Maester never leaves his rooms. They say his rooms are the warmest in the Red Keep. They say a great many things about the Grand Maester, all of them dull."] },
  { id: "kl-lord", name: "A lord of the court", look: CROWN_LOOKS.lord, at: [24, 22], facing: 2, says: ["The queen receives petitioners on the first of the month. And executes them on the second.", "Nine sigils? Nobody has ever held nine. There's no ceremony for it. They'll have to invent one, and the queen hates inventing things she didn't think of first."] },
];
export const kingslanding: Place = {
  id: "kingslanding",
  name: "The Red Keep",
  region: "King's Landing",
  theme: "italian",
  summery: true,
  salt: 101,
  cols: KLC,
  rows: KLR,
  terrain: klCourt.b.t,
  waters: [],
  outside: "hills",
  ambience: { mood: "day" },
  sounds: { birds: 0.3, water: 0.25 },
  arrivals: {
    gate: { tx: 16, ty: 26, facing: 1 },
    fromHall: { tx: 15, ty: 13, facing: 0 },
    fromMaesters: { tx: 5, ty: 14, facing: 0 },
  },
  exits: [
    { id: "kl-in", to: "throne-room", tiles: [[15, 12], [16, 12]], name: "the throne room", arrive: "door", door: true },
    { id: "to-pycelle", to: "pycelle", tiles: [[5, 13], [6, 13]], name: "the maesters' hall", arrive: "door", door: true },
    { id: "road", to: "@road", tiles: [[15, 28], [16, 28], [15, 29], [16, 29]], name: "the city", arrive: "road" },
  ],
  pieces: klPieces,
  trees: klTrees,
  people: klPeople,
  beasts: [{ id: "kl-raven", kind: "raven", at: [7, 12.8], roam: 2, name: "A raven" }],
};

// ---------------------------------------------------------------------------------------------
// The throne room

export const throneRoom: Place = lordsHall({
  id: "throne-room",
  name: "The Throne Room",
  region: "The Red Keep",
  salt: 103,
  out: { to: "kingslanding", arrive: "fromHall" },
  colors: ROYAL,
  floor: "chequer",
  wall: "stone",
  seat: "throne",
  rug: "persian",
  aisle: "both",
  window: 9,
  looks: { seat: "The Iron Throne: a thousand swords, fused in dragonfire, every edge still sharp. It was never meant to be comfortable. It was meant to be sat on carefully.", banner: "The crowned stag and the lion." },
  people: [
    { id: "cersei", name: "Queen Cersei Lannister", look: CROWN_LOOKS.cersei, at: [6.5, 7.2], facing: 0, colors: LANNISTER, talk: "cersei", when: (s) => !s.flags.crowned },
    { id: "kg-1", name: "A knight of the Kingsguard", look: CROWN_LOOKS.kingsguard, at: [3.5, 7.4], facing: 3, arm: "longsword", shield: true, colors: KINGSGUARD, says: ["The queen is not to be approached closer than the third step. You are on the fourth."] },
    { id: "kg-2", name: "A knight of the Kingsguard", look: CROWN_LOOKS.kingsguard, at: [9.5, 7.4], facing: 2, arm: "longsword", shield: true, colors: KINGSGUARD, says: ["White cloaks, white armour, white everything. Do you know how hard it is to keep clean in this city?"] },
    { id: "herald", name: "The herald", look: CROWN_LOOKS.herald, at: [6.5, 12.5], facing: 1, colors: ROYAL, says: ["Silence for the queen. More silence than that."] },
  ],
});

// ---------------------------------------------------------------------------------------------
// The Grand Maester's rooms

const GC = 14;
const GR = 15;
function pycelleGround(): Terrain[] {
  const b = terrainBuilder(GC, GR, "x");
  b.rect(0, 0, GC, 3, "W");
  b.rect(0, 0, 1, GR, "W");
  b.rect(GC - 1, 0, 1, GR, "W");
  b.rect(0, GR - 1, GC, 1, "W");
  b.set(6, GR - 1, "g");
  b.set(7, GR - 1, "g");
  return b.t;
}
export const pycelle: Place = {
  id: "pycelle",
  name: "The Grand Maester's Rooms",
  region: "The maesters' hall, the Red Keep",
  theme: "inside",
  salt: 107,
  cols: GC,
  rows: GR,
  terrain: pycelleGround(),
  waters: [],
  interior: { floor: "boards", wall: "stone" },
  outside: "indoors",
  ambience: { mood: "chamber" },
  sounds: { fire: 0.7 },
  arrivals: { door: { tx: 7, ty: 13, facing: 1 } },
  exits: [{ id: "pycelle-out", to: "kingslanding", tiles: [[6, 14], [7, 14]], name: "the door", arrive: "fromMaesters" }],
  pieces: [
    { id: "books-1", sprite: BOOKSHELF, x: 2 * T, y: 3 * T + 2, tiles: [[1, 3], [2, 3]], look: "Ledgers, hundreds of them, bound in grey. Corn, by the look of the columns. Villages. Loads. HELD FOR." },
    { id: "books-2", sprite: BOOKSHELF, x: 4.4 * T, y: 3 * T + 2, tiles: [[4, 3], [5, 3]], look: "Histories of the Long Night, more of them than you knew had been written, every one annotated in the same small hand." },
    { id: "hearth", sprite: greatHearth(120), x: 8.4 * T, y: 3 * T + 2, tiles: [[7, 3], [8, 3], [9, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 40, h: 30 }, look: "The warmest fire in the Red Keep, in the middle of summer. An old man feels the cold, the Grand Maester says. He has said it so often that everybody believes it." },
    { id: "ravens", sprite: RAVEN_CAGE, x: 11.5 * T, y: 3 * T + 30, tiles: [[11, 3]], look: "The king's own ravens. Every one of them has a ring of grey iron on its leg." },
    { id: "window", sprite: castleWindow(6), x: 10.6 * T, y: 3 * T - 6, tiles: [], wall: true },
    put("desk", DESK, 6.5, 6, { block: [[6, 6], [7, 6]], look: "Letters under a paperweight: the king's seal, the queen's seal, and a seal of grey wax with a chain and a book pressed into it." }),
    put("chest", CHEST, 11, 7, { look: "Locked, and the lock is better than the chest." }),
    { id: "rug", sprite: homeRug("persian"), x: 6.5 * T, y: 9.5 * T, tiles: [], flat: true },
    { id: "pelt", sprite: pelt(11, "#8f877c"), x: 8.4 * T, y: 4.8 * T, tiles: [], flat: true },
    sconce("pc-sc-1", 3.2, 2, 40),
    sconce("pc-sc-2", 12.4, 2, 40),
  ],
  people: [{ id: "pycelle-gm", name: "Grand Maester Pycelle", look: CROWN_LOOKS.pycelle, at: [8, 5.2], facing: 0, talk: "pycelle", when: (s) => !s.flags.chainEnd || s.flags.chainEnd === "bargain" }],
  beasts: [{ id: "pc-raven", kind: "raven", at: [10, 6], name: "A raven" }],
};

export const CROWN: Record<string, Place> = { kingsroad, "robbers-hole": robbersHole, kingslanding, "throne-room": throneRoom, pycelle };
