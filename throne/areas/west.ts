/*
 * The West: Millford on the gold road (burned, emptied first, and a girl called Wren counting
 * what was taken), the old working in the hill where the corn went, Lannisport's harbour under
 * Casterly Rock and the hall where Ser Jaime keeps the Lion Sigil, and Pyke on its sea stacks
 * with the longships drawn up along the quay.
 */
import { terrainBuilder, type Terrain } from "../../bloom/content/areas/types";
import type { Look } from "../../bloom/art/character";
import { GARB, HELM, bearing, type Colors } from "../art/garb";
import { KING_STATUE, SACKS, SIGNPOST, WEAPON_RACK, WELL, barrels, crates } from "../art/props";
import { CORN_STACK, MILL, WAGON, burnedCottage, caveMouth, cog, longship } from "../art/realm";
import type { Person, Piece, Place, Tree } from "../place";
import { GREYJOY } from "./winterfell";
import { RIVER_LOOKS } from "./riverlands";
import { banner, brazier, cave, court, courtWays, lampAt, lordsHall, put, rock, roseBed, stand, tiles } from "./kit";

export const LANNISTER: Colors = { field: "#a3262d", charge: "#e6c25e", sigil: "lion" };
const lannister = (l: Look) => bearing(l, LANNISTER);
const greyjoy = (l: Look) => bearing(l, GREYJOY);

export const WEST_LOOKS = {
  jaime: lannister({ skin: 0, hair: 2, style: 11, beard: 1, build: 1, outfit: GARB.plate, hat: 0, dress: 0, cloak: "#a3262d" }),
  addam: lannister({ skin: 1, hair: 4, style: 12, beard: 2, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#8f2a2a" }),
  redcloak: lannister({ skin: 1, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#a3262d" }),
  steward: { skin: 1, hair: 6, style: 11, beard: 0, build: 1, outfit: GARB.doublet, tint: "#8a2f2f", hat: 0, dress: 0 } as Look,
  captain: { skin: 4, hair: 3, style: 12, beard: 3, build: 1, outfit: GARB.leathers, tint: "#4f5a6a", hat: 0, dress: 0, cloak: "#3c4654" } as Look,
  fishwife: { skin: 2, hair: 1, style: 18, outfit: GARB.gown, tint: "#6a7a8a", hat: 3, dress: 0 } as Look,
  yara: greyjoy({ skin: 1, hair: 3, style: 8, outfit: GARB.leathers, tint: "#3a3c40", hat: 0, dress: 0, cloak: "#2a2c30" }),
  reaver: greyjoy({ skin: 2, hair: 3, style: 13, beard: 3, build: 1, outfit: GARB.leathers, tint: "#41443f", hat: 0, dress: 0 }),
  priest: { skin: 1, hair: 3, style: 1, beard: 4, build: 1, outfit: GARB.rags, tint: "#4d5a5a", hat: 0, dress: 0 } as Look,
  soldier: lannister({ skin: 2, hair: 1, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#a3262d" }),
  widow: { skin: 1, hair: 5, style: 0, outfit: GARB.gown, tint: "#5c5048", hat: 3, dress: 0 } as Look,
};

// ---------------------------------------------------------------------------------------------
// Millford, on the gold road

const MC = 28;
const MR = 26;
const GOLD_ROAD = [[-0.5, 17.2], [7, 16.6], [14, 17.6], [21, 16.6], [28.5, 17.2]] as const;
const HILL_PATH = [[21, 16.6], [21, 13], [21.4, 7.4]] as const;
const LANE = [[7, 16.6], [6.5, 11]] as const;
const MTRAILS = [
  { pts: GOLD_ROAD, width: 2.3 },
  { pts: HILL_PATH, width: 1.6 },
  { pts: LANE, width: 1.4 },
];
const MILLSTREAM: readonly (readonly [number, number])[] = [
  [2.6, -0.5],
  [2.2, 6],
  [3.2, 12],
  [2.4, 20],
  [3, 26.5],
];
function millfordGround(): Terrain[] {
  const b = terrainBuilder(MC, MR, ".");
  // The hill with the working in it, and the wood behind the village.
  b.rect(15, 0, 13, 7, "R");
  b.rect(4, 0, 11, 2, "T");
  // The millstream down the west side, and the ford where the road crosses it.
  b.stroke(MILLSTREAM, 1.6, "w");
  // Stubble fields, half burned.
  b.oval(9, 22, 5, 2.4, "m");
  b.oval(21, 22, 5, 2.4, "m");
  b.oval(12, 4, 3, 1.6, "l");
  for (const t of MTRAILS) b.stroke(t.pts, t.width, "d");
  for (let y = 15; y < 19; y++) for (let x = 0; x < 5; x++) if (b.get(x, y) === "w") b.set(x, y, "=");
  return b.t;
}
const cottage = (id: string, tx: number, ty: number, seed: number, look: string): Piece =>
  put(id, burnedCottage(seed), tx, ty, { block: tiles(tx - 1, ty - 1, 3, 2), smoke: { dx: 10 * (seed % 3) - 10, dy: -70 }, look });
const millfordPieces: Piece[] = [
  put("mill", MILL, 6, 8, { block: tiles(4, 6, 4, 3), smoke: { dx: 30, dy: -110 }, look: "The mill. One side is scorched black; the wheel still turns, with nothing to grind. On the door, in chalk, a millwheel, and a number: 40." }),
  cottage("cot-1", 11, 11, 1, "A cottage with its roof fallen in. The pots are still on the hearth, and the hearth is cold. Nobody died here. Nobody was here to die."),
  cottage("cot-2", 16, 11, 2, "The door was left open before the fire. There are cart ruts right up to it, and none going away from it with anything heavy."),
  cottage("cot-3", 11, 21, 3, "Burned, like the rest. On the lintel somebody has chalked a tally: four fives and a two."),
  cottage("cot-4", 25, 12, 4, "A byre, and the cow gone. A good cow, by the size of the stall."),
  put("well", WELL, 14, 14, { block: [[14, 14], [15, 14]], look: "The village well. Somebody has thrown the bucket down it, and the rope after." }),
  put("wagon", WAGON, 24, 19, { block: [[23, 19], [24, 19], [25, 19]], look: "A grey wagon with a broken axle, left where it stood. No device, no name, and corn dust in every crack of the bed." }),
  put("sign", SIGNPOST, 18, 15, { look: "MILLFORD. Lannisport west, two days. The Golden Tooth above. Somebody has nailed a link of grey chain to the post, very neatly." }),
  put("sacks", SACKS, 9, 15, { look: "One sack, split, and the corn trodden into the mud. They missed one. They will not have liked that." }),
  stand("hill-mouth", caveMouth(5, "ochre"), 21.4, 7, { name: "the old working", enter: "to-working" }),
  rock("m-rock-1", 13, 7, 2),
  rock("m-rock-2", 26, 8, 6),
];
const millfordTrees: Tree[] = [
  { id: "m-apple-1", kind: "apple", tx: 19, ty: 21 },
  { id: "m-apple-2", kind: "apple", tx: 24, ty: 23 },
  { id: "m-oak-1", kind: "oak", tx: 8, ty: 3 },
  { id: "m-alder-1", kind: "alder", tx: 4, ty: 22 },
  { id: "m-hawthorn", kind: "hawthorn", tx: 15, ty: 21 },
];
const millfordPeople: Person[] = [
  { id: "wren-millford", name: "Wren", look: RIVER_LOOKS.wren, at: [12, 14], facing: 0, talk: "wren-millford", when: (s) => !s.flags.hill },
  { id: "widow", name: "An old woman", look: WEST_LOOKS.widow, at: [17, 20], facing: 2, says: ["They came at night with wagons and paid us for the corn, every sack, in new silver. Then they came back for the silver, and brought torches.", "Where did everybody go? South, some. Into the hills, some. Me, I'm too old to go anywhere. I'll sit here and wait for the corn to come home."] },
  { id: "patrol", name: "A Lannister soldier", look: WEST_LOOKS.soldier, at: [24, 16], facing: 2, arm: "spear", shield: true, colors: LANNISTER, says: ["Move along. Lord Tywin's orders: nothing to see in Millford.", "Brigands, they say. Brigands with grey wagons and a ledger. I never met a brigand who could count."] },
];
export const goldroad: Place = {
  id: "goldroad",
  name: "Millford",
  region: "The gold road",
  month: 8,
  theme: "meadow",
  salt: 67,
  cols: MC,
  rows: MR,
  terrain: millfordGround(),
  waters: [{ kind: "stream", id: "millstream", pts: MILLSTREAM, width: 1.6, seed: 9 }],
  trails: MTRAILS,
  outside: "hills",
  ambience: { mood: "dusk" },
  sounds: { wind: 0.4, water: 0.3, fire: 0.15 },
  arrivals: { road: { tx: 26, ty: 17, facing: 2 }, fromHill: { tx: 21, ty: 8, facing: 0 } },
  exits: [
    { id: "to-working", to: "working", tiles: [[20, 7], [21, 7]], name: "the old working", arrive: "mouth", door: true },
    { id: "road", to: "@road", tiles: [[0, 16], [0, 17], [0, 18], [27, 16], [27, 17], [27, 18]], name: "the road", arrive: "road" },
  ],
  pieces: millfordPieces,
  trees: millfordTrees,
  people: millfordPeople,
  beasts: [{ id: "m-raven", kind: "raven", at: [13, 12], roam: 2, name: "A crow" }],
};

export const working: Place = cave({
  id: "working",
  name: "The Old Working",
  region: "Under the Golden Tooth",
  salt: 71,
  out: { to: "goldroad", arrive: "fromHill" },
  floor: "flag",
  pieces: [
    put("corn-1", CORN_STACK, 3, 4, { block: [[2, 4], [3, 4], [4, 4]], look: "Sacks to the roof of the gallery, dry and sound, and marked in chalk with a millwheel: Millford's. Forty loads." }),
    put("corn-2", CORN_STACK, 9.5, 4, { block: [[8, 4], [9, 4], [10, 4]], look: "These are marked with a tower, and a bridge, and a rose. Corn from every village between here and the Reach." }),
    put("corn-3", CORN_STACK, 2.5, 9, { block: [[2, 9], [3, 9]], look: "Nailed to the pit prop above these sacks, one link of chain: not gold, not silver. Grey iron." }),
    put("corn-4", CORN_STACK, 10.5, 9, { block: [[10, 9], [11, 9]], look: "Enough corn to feed a city through a winter. A long one." }),
    put("corn-5", CORN_STACK, 10, 13.5, { block: [[9, 13], [10, 13], [11, 13]] }),
    put("ledger", SACKS, 6.5, 6, { block: [[6, 6]], look: "A ledger in a waxed cover, lying open on a sack: dates, villages, loads, and a column headed HELD FOR, which is empty all the way down." }),
    lampAt("w-lamp-1", 5.5, 4.2, { tiles: [] }),
    lampAt("w-lamp-2", 7.5, 9.2, { tiles: [] }),
    lampAt("w-lamp-3", 4, 13.2, { tiles: [] }),
  ],
  people: [],
});

// ---------------------------------------------------------------------------------------------
// Lannisport, under the Rock

const LC = 30;
const LR = 28;
const QUAY_ROW = 19;
const SEA_ROW = 22;
function lannisportCourt() {
  const c = court({ id: "lp", colors: LANNISTER, stone: "gold", cols: LC, rows: LR, keepName: "Casterly Rock", keepEnter: "lp-in", seed: 5, front: false, sideTo: QUAY_ROW, corners: "crenel" });
  const { b } = c;
  // The quay all along the front, and the harbour below it.
  b.rect(1, QUAY_ROW, LC - 2, SEA_ROW - QUAY_ROW, "p");
  b.rect(0, QUAY_ROW, 1, 3, "p");
  b.rect(LC - 1, QUAY_ROW, 1, 3, "p");
  b.rect(0, SEA_ROW, LC, LR - SEA_ROW, "w");
  // A jetty out into it.
  b.rect(14, SEA_ROW, 2, 3, "=");
  // The great walk up to the Rock, and beds of gold flowers either side.
  b.rect(14, 12, 2, QUAY_ROW - 12, "p");
  b.rect(9, 14, 12, 2, "p");
  b.rect(4, 14, 4, 1, "s");
  b.rect(22, 14, 4, 1, "s");
  b.oval(6, 17, 3, 1.2, "m");
  b.oval(24, 17, 3, 1.2, "m");
  return c;
}
const lpCourt = lannisportCourt();
const lpWays = courtWays("lp", lpCourt, "rock-hall", LC);
const lannisportPieces: Piece[] = [
  ...roseBed("lp-bed-a", 4, 14, 4, 1, "gold"),
  ...roseBed("lp-bed-b", 22, 14, 4, 1, "gold"),
  ...lpCourt.pieces,
  banner("lp-banner-1", LANNISTER, 12, 12, "The golden lion of Lannister, roaring on crimson."),
  banner("lp-banner-2", LANNISTER, 17, 12, "The golden lion of Lannister, roaring on crimson.", 2),
  put("lp-lion-1", KING_STATUE, 9, 16, { look: "Lann the Clever in gilded stone, who tricked the Rock away from the Casterlys with nothing but a smile. His smile is still there. The Casterlys are not." }),
  put("lp-lion-2", KING_STATUE, 20, 16, { look: "A Lannister king, gilded, with a stone lion at his feet. Somebody polishes the lion every morning, and the king every other." }),
  brazier("lp-brz-1", 11, 15),
  brazier("lp-brz-2", 18, 15),
  put("lp-rack", WEAPON_RACK, 4, 11, { block: [[4, 11], [5, 11]], look: "Gilded practice swords. Even the practice swords." }),
  put("lp-barrels", barrels(3, 11), 4, 20, { block: [[4, 20], [5, 20]] }),
  put("lp-crates", crates(8), 7, 20),
  put("lp-sacks", SACKS, 22, 20),
  put("lp-crates-2", crates(9), 25, 20),
  stand("lp-cog", cog(LANNISTER, 2), 7.5, 25, { tiles: tiles(4, 23, 7, 3), look: "The Lady Joanna, a fat merchant cog, loading wine for Pyke. Her master says he will take you, for a price, and pray the whole way, for nothing." }),
  stand("lp-cog-2", cog({ field: "#5d7f9a", charge: "#e8e0c8", sigil: "none" }, 4), 23, 25.6, { tiles: tiles(19, 24, 8, 3), look: "A Braavosi trader, unloading cloth and taking on gold. Always gold, here." }),
];
const lannisportPeople: Person[] = [
  { id: "addam", name: "Ser Addam Marbrand", look: WEST_LOOKS.addam, at: [6, 12.6], facing: 3, arm: "sword", shield: true, colors: LANNISTER, talk: "addam" },
  { id: "lp-guard-1", name: "A red cloak", look: WEST_LOOKS.redcloak, at: [13, 13], facing: 0, arm: "spear", shield: true, colors: LANNISTER, says: ["Ser Jaime is within. He is expecting somebody to try. He is always expecting somebody to try."] },
  { id: "lp-guard-2", name: "A red cloak", look: WEST_LOOKS.redcloak, at: [16, 13], facing: 0, arm: "spear", shield: true, colors: LANNISTER, says: ["The Rock has stood ten thousand years. Mind your boots on the gold leaf."] },
  { id: "captain", name: "The master of the Lady Joanna", look: WEST_LOOKS.captain, at: [12, 20], facing: 0, talk: "captain" },
  { id: "fishwife", name: "A fishwife", look: WEST_LOOKS.fishwife, at: [19, 20], route: [[19, 20], [26, 20], [3, 20]], says: ["Herring! Fresh herring! Fresher than the Lannisters, anyway, and cheaper.", "Grey wagons came down the gold road all summer. Not a fish on any of them. Fish I'd understand."] },
];
export const lannisport: Place = {
  id: "lannisport",
  name: "Lannisport",
  region: "Under Casterly Rock",
  month: 7,
  theme: "harbour",
  salt: 73,
  cols: LC,
  rows: LR,
  terrain: lpCourt.b.t,
  waters: [{ kind: "sea", id: "lp-sea", y0: SEA_ROW, seed: 12, casts: [[15, 25]] }],
  seaFrom: { left: SEA_ROW, right: SEA_ROW },
  outside: "sea",
  ambience: { mood: "day" },
  sounds: { water: 0.6, wind: 0.3, birds: 0.3 },
  arrivals: { ...lpWays.arrivals, road: { tx: 2, ty: QUAY_ROW + 1, facing: 3 } },
  exits: [lpWays.exits[0]!, { id: "road", to: "@road", tiles: [[0, QUAY_ROW], [0, QUAY_ROW + 1], [0, QUAY_ROW + 2], [LC - 1, QUAY_ROW], [LC - 1, QUAY_ROW + 1], [LC - 1, QUAY_ROW + 2]], name: "the road", arrive: "road" }],
  pieces: lannisportPieces,
  people: lannisportPeople,
  beasts: [],
};

export const rockHall: Place = lordsHall({
  id: "rock-hall",
  name: "The Golden Gallery",
  region: "Casterly Rock",
  salt: 79,
  out: { to: "lannisport", arrive: "fromHall" },
  colors: LANNISTER,
  floor: "parquet",
  wall: "stone",
  rug: "persian",
  aisle: "statues",
  window: 7,
  looks: { seat: "Lord Tywin's seat, empty: he is in King's Landing, ruling. The cushion is still dented. Nobody would dare to plump it.", banner: "The lion of Lannister, in thread of real gold." },
  people: [
    { id: "jaime", name: "Ser Jaime Lannister", look: WEST_LOOKS.jaime, at: [6.5, 5.4], facing: 0, arm: "longsword", colors: LANNISTER, talk: "jaime" },
    { id: "rh-steward", name: "The steward", look: WEST_LOOKS.steward, at: [10.5, 6.5], facing: 2, says: ["The Lion Sigil? Ser Jaime keeps it on his belt. He says it is safer there than in any vault. He is, regrettably, correct.", "Lord Tywin writes from King's Landing every week. Ser Jaime reads perhaps one letter in three. I read all of them, and I wish I didn't."] },
    { id: "rh-guard-1", name: "A red cloak", look: WEST_LOOKS.redcloak, at: [5, 15], facing: 0, arm: "spear", shield: true, colors: LANNISTER, says: ["Kneel? No, nobody kneels to Ser Jaime. Everyone kneels to Lord Tywin. It is a family arrangement."] },
    { id: "rh-guard-2", name: "A red cloak", look: WEST_LOOKS.redcloak, at: [8, 15], facing: 0, arm: "spear", shield: true, colors: LANNISTER, says: ["Gold on the walls, gold on the floor, gold on the guards. You'd think it would be warmer."] },
  ],
});

// ---------------------------------------------------------------------------------------------
// Pyke

const PC = 28;
const PR = 28;
const P_QUAY = 19;
const P_SEA = 22;
/** The sea-cut between the Great Keep's rock and the quay rock, with a rope bridge over it. */
const CUT: readonly (readonly [number, number])[] = [
  [-0.5, 15.2],
  [8, 14.6],
  [18, 15.4],
  [28.5, 14.8],
];
function pykeCourt() {
  const c = court({ id: "py", colors: GREYJOY, stone: "slate", cols: PC, rows: PR, keepName: "the Great Keep of Pyke", keepLook: "The Great Keep, and inside it the Seastone Chair, and Lord Balon in it. He does not see riders. He does not see anybody.", seed: 7, front: false, sideTo: 14, corners: "cone" });
  const { b } = c;
  b.stroke(CUT, 1.8, "w");
  for (let y = 13; y < 17; y++) for (const x of [13, 14]) if (b.get(x, y) === "w") b.set(x, y, "=");
  b.rect(1, P_QUAY, PC - 2, P_SEA - P_QUAY, "p");
  b.rect(0, P_QUAY, 1, 3, "p");
  b.rect(PC - 1, P_QUAY, 1, 3, "p");
  b.rect(0, P_SEA, PC, PR - P_SEA, "w");
  b.rect(13, 12, 2, 2, "p");
  b.rect(13, 16, 2, 3, "p");
  // Bare rock where nothing grows.
  b.rect(1, 16, 3, 2, "R");
  b.rect(24, 16, 3, 2, "R");
  b.oval(7, 18, 2.5, 1, "l");
  return c;
}
const pyCourt = pykeCourt();
const pykePieces: Piece[] = [
  ...pyCourt.pieces,
  banner("py-banner-1", GREYJOY, 11, 12, "The golden kraken of Greyjoy on black, its arms reaching for something it has not yet got."),
  banner("py-banner-2", GREYJOY, 16, 12, "The kraken, black and gold, wet through, like everything on Pyke.", 2),
  brazier("py-brz-1", 10, 17, "Driftwood burning green and blue with the salt in it."),
  brazier("py-brz-2", 17, 17, "Driftwood burning green and blue with the salt in it."),
  put("py-rack", WEAPON_RACK, 5, 12, { block: [[5, 12], [6, 12]], look: "Axes. Throwing axes, felling axes, bearded axes, and one small axe that somebody's child has left with the rest." }),
  put("py-barrels", barrels(3, 13), 22, 20, { block: [[22, 20], [23, 20]] }),
  put("py-crates", crates(11), 4, 20),
  stand("py-ship-1", longship(GREYJOY, 1), 7, 24.6, { tiles: tiles(3, 23, 8, 2), look: "A longship, drawn up and ready, with its oars shipped and its crew asleep on them." }),
  stand("py-ship-2", longship(GREYJOY, 3), 21, 25.2, { tiles: tiles(17, 24, 8, 2), look: "Black Wind, Yara's own ship: fifty oars, and a figurehead of a woman with her teeth bared." }),
];
const pykePeople: Person[] = [
  { id: "yara", name: "Yara Greyjoy", look: WEST_LOOKS.yara, at: [15, 20], facing: 0, arm: "axe", colors: GREYJOY, talk: "yara" },
  { id: "reaver", name: "A reaver", look: WEST_LOOKS.reaver, at: [9, 20.4], facing: 3, arm: "axe", shield: true, colors: GREYJOY, talk: "reaver" },
  { id: "priest", name: "A drowned priest", look: WEST_LOOKS.priest, at: [20, 17.6], facing: 2, talk: "priest" },
  { id: "py-guard", name: "An ironborn", look: WEST_LOOKS.reaver, at: [12, 13], facing: 0, arm: "axe", colors: GREYJOY, says: ["What is dead may never die. You're not dead yet. Try to keep it that way on the bridge.", "Lord Balon sees nobody. Lady Yara sees everybody, and wishes she didn't."] },
];
export const pyke: Place = {
  id: "pyke",
  name: "Pyke",
  region: "The Iron Islands",
  month: 10,
  theme: "harbour",
  salt: 83,
  cols: PC,
  rows: PR,
  terrain: pyCourt.b.t,
  waters: [
    { kind: "sea", id: "py-sea", y0: P_SEA, seed: 21, casts: [[14, 25]] },
    { kind: "stream", id: "py-cut", pts: CUT, width: 1.8, seed: 5 },
  ],
  seaFrom: { left: P_SEA, right: P_SEA },
  outside: "sea",
  ambience: { mood: "cold" },
  sounds: { water: 0.8, wind: 0.7 },
  arrivals: { quay: { tx: 3, ty: P_QUAY + 1, facing: 3 } },
  exits: [{ id: "road", to: "@road", tiles: [[0, P_QUAY], [0, P_QUAY + 1], [0, P_QUAY + 2], [PC - 1, P_QUAY], [PC - 1, P_QUAY + 1], [PC - 1, P_QUAY + 2]], name: "the ships", arrive: "road" }],
  pieces: pykePieces,
  people: pykePeople,
  beasts: [],
};

export const WEST: Record<string, Place> = { goldroad, working, lannisport, "rock-hall": rockHall, pyke };
