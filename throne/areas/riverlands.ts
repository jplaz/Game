/*
 * The Riverlands: the Crossroads Inn where the kingsroad meets the river road (carters, gossip,
 * a bed), Riverrun between its two rivers (Lady Catelyn, the Blackfish, Little Bird on the water
 * stairs), and the Whispering Cave on the Riverlands road, where the ravens go in and do not
 * come out.
 */
import { terrainBuilder, type Terrain } from "../../bloom/content/areas/types";
import type { Look } from "../../bloom/art/character";
import { hanging, table } from "../../bloom/art/furnish";
import { homeRug } from "../../bloom/art/rugs";
import { GARB, HELM, bearing } from "../art/garb";
import { CART, DESK, DUMMY, HAY, HEARTH_FIRE, SACKS, SIGNPOST, STOOL, WEAPON_RACK, WELL, barrels, bench, crates, feastTable, greatHearth } from "../art/props";
import { INN_FRONT, RAVEN_ROOST, WAGON, caveMouth } from "../art/realm";
import type { Person, Piece, Place, Tree } from "../place";
import { TULLY } from "./winterfell";
import { T, banner, brazier, cave, court, courtWays, lampAt, lordsHall, put, rock, roseBed, sconce, stand, tiles, thicken } from "./kit";

const tully = (l: Look) => bearing(l, TULLY);

export const RIVER_LOOKS = {
  catelyn: tully({ skin: 0, hair: 0, style: 18, outfit: GARB.gown, tint: "#3d5f8f", cloak: "#7d2f2b", hat: 0, dress: 0 }),
  blackfish: tully({ skin: 1, hair: 5, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#2f4f7a" }),
  edmure: tully({ skin: 0, hair: 0, style: 12, beard: 1, build: 1, outfit: GARB.doublet, tint: "#3d5f8f", hat: 0, dress: 0, cloak: "#8f3a32" }),
  vyman: { skin: 1, hair: 5, style: 14, beard: 3, build: 1, outfit: GARB.maester, hat: 0, dress: 0 } as Look,
  desmond: tully({ skin: 2, hair: 1, style: 13, beard: 3, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#3d5f8f" }),
  guard: tully({ skin: 1, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#3d5f8f" }),
  bird: { skin: 2, hair: 4, style: 17, outfit: GARB.rags, hat: 0, dress: 0 } as Look,
  boatman: { skin: 3, hair: 1, style: 12, beard: 2, build: 1, outfit: GARB.tunic, tint: "#6a705a", hat: HELM.hood, dress: 0 } as Look,
  masha: { skin: 1, hair: 5, style: 0, outfit: GARB.gown, tint: "#7f5d48", hat: 3, dress: 0 } as Look,
  wren: { skin: 2, hair: 1, style: 3, outfit: GARB.gown, tint: "#7b7a5a", hat: 0, dress: 0, cloak: "#6b5a44" } as Look,
  carter: { skin: 3, hair: 3, style: 13, beard: 3, build: 1, outfit: GARB.leathers, tint: "#6e5a3f", hat: HELM.hood, dress: 0 } as Look,
  carter2: { skin: 1, hair: 2, style: 12, beard: 2, build: 1, outfit: GARB.tunic, tint: "#6c6450", hat: 0, dress: 0 } as Look,
  hedge: { skin: 2, hair: 1, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#6b5e48" } as Look,
  singer: { skin: 0, hair: 2, style: 11, beard: 0, build: 1, outfit: GARB.doublet, tint: "#7a4f6a", hat: 0, dress: 0, cloak: "#5b4a6a" } as Look,
  pedlar: { skin: 4, hair: 5, style: 9, beard: 3, build: 1, outfit: GARB.rags, hat: HELM.hood, dress: 0 } as Look,
  keeper: { skin: 1, hair: 5, style: 14, beard: 2, build: 1, outfit: GARB.maester, tint: "#7d7e82", hat: HELM.hood, dress: 0, cloak: "#8a8b8f" } as Look,
  grey: { skin: 1, hair: 3, style: 13, beard: 1, build: 1, outfit: GARB.leathers, tint: "#6f7174", hat: HELM.hood, dress: 0, cloak: "#7d7f83" } as Look,
};

// ---------------------------------------------------------------------------------------------
// The Crossroads Inn, outside

const XC = 26;
const XR = 24;
const RIVER_ROAD = [[-0.5, 13], [7, 13.4], [14, 12.6], [20, 13.2], [26.5, 12.8]] as const;
const KINGSROAD = [[21.5, 2.5], [20, 5], [16.5, 10], [13.2, 13], [12.5, 18], [12.8, 24.5]] as const;
const INN_PATH = [[13, 8.6], [13.2, 12.4]] as const;
const XTRAILS = [
  { pts: RIVER_ROAD, width: 2.3 },
  { pts: KINGSROAD, width: 2.3 },
  { pts: INN_PATH, width: 1.6 },
];
function crossroadsGround(): Terrain[] {
  const b = terrainBuilder(XC, XR, ".");
  // The inn and the wood behind it.
  b.rect(0, 0, XC, 3, "T");
  b.rect(9, 3, 8, 5, "C");
  b.rect(0, 3, 3, 6, "T");
  // Long grass and meadow where nobody walks.
  b.oval(4, 20, 4, 2.5, "l");
  b.oval(21, 20, 4, 2.5, "m");
  b.oval(5, 7, 2.6, 2, "m");
  for (const t of XTRAILS) b.stroke(t.pts, t.width, "d");
  return b.t;
}
const crossroadsTrees: Tree[] = [
  { id: "x-oak-1", kind: "oak", tx: 3, ty: 16 },
  { id: "x-willow-1", kind: "willow", tx: 22, ty: 22 },
  { id: "x-alder-1", kind: "alder", tx: 7, ty: 21 },
  { id: "x-oak-2", kind: "oak", tx: 24, ty: 8 },
  { id: "x-beech-1", kind: "beech", tx: 4, ty: 10 },
  { id: "x-alder-2", kind: "alder", tx: 18, ty: 20 },
  { id: "x-hawthorn", kind: "hawthorn", tx: 9, ty: 18 },
];
const crossroadsPieces: Piece[] = [
  stand("inn", INN_FRONT, 13, 8, { name: "the Crossroads Inn", enter: "to-inn", lights: [{ dx: -90, dy: -70, r: 80, strength: 0.55 }, { dx: 90, dy: -70, r: 80, strength: 0.55 }] }),
  put("wagon-1", WAGON, 6, 8, { block: [[5, 8], [6, 8], [7, 8]], look: "A carter's wagon, empty, with the tilt rolled back. The bed of it is white with corn dust." }),
  put("wagon-2", WAGON, 19, 16, { block: [[18, 16], [19, 16], [20, 16]], look: "Turnips and onions for King's Landing, and the carter asleep on top of them." }),
  put("well", WELL, 8, 15, { block: [[8, 15], [9, 15]], look: "The inn's well. The bucket has a hole in it, and has had since the old king's day." }),
  put("sign", SIGNPOST, 15, 15, { look: "North: the Twins, the Neck, Winterfell. South: King's Landing. West: Riverrun and the gold road. Somebody has scratched under it, in small letters: NO RAVENS." }),
  put("barrels", barrels(3, 4), 18, 7, { block: [[18, 7], [19, 7]] }),
  put("crates", crates(3), 8, 6),
  put("hay", HAY, 21, 9),
  put("sacks", SACKS, 7, 10),
  put("cart", CART, 22, 15, { block: [[22, 15], [23, 15]], look: "A dog cart, and no dog. The dog is under the inn table, waiting." }),
];
const crossroadsPeople: Person[] = [
  { id: "x-carter", name: "A carter", look: RIVER_LOOKS.carter, at: [5, 10], facing: 0, talk: "x-carter" },
  { id: "x-hedge", name: "Ser Wendel, a hedge knight", look: RIVER_LOOKS.hedge, at: [17, 9], facing: 2, arm: "sword", shield: true, talk: "x-hedge" },
  {
    id: "x-boy",
    name: "The stable boy",
    look: { skin: 2, hair: 4, style: 12, build: 1, outfit: GARB.tunic, tint: "#7f6b52", hat: 0, dress: 0 } as Look,
    at: [11, 10],
    route: [[11, 10], [20, 11], [10, 16]],
    says: ["Your horse? Fed and watered. Yours is the one that bites, isn't it.", "Nobody's had a raven come in from the North all year. The innkeep says it's the weather. The innkeep says everything's the weather."],
  },
  { id: "x-septon", name: "A septon", look: { skin: 1, hair: 5, style: 14, beard: 3, build: 1, outfit: GARB.septa, hat: 0, dress: 0 } as Look, at: [16, 19], facing: 1, says: ["Seven blessings on you. And on your horse, who looks as though he needs them more.", "The harvest was the best in living memory, and still the poor are hungry. Somewhere the corn is going, and it is not to them."] },
];
export const crossroads: Place = {
  id: "crossroads",
  name: "The Crossroads",
  region: "The Riverlands",
  month: 9,
  theme: "meadow",
  salt: 41,
  cols: XC,
  rows: XR,
  terrain: crossroadsGround(),
  waters: [],
  trails: XTRAILS,
  outside: "meadow",
  ambience: { mood: "day" },
  sounds: { birds: 0.5, wind: 0.2 },
  arrivals: {
    road: { tx: 12, ty: 20, facing: 1 },
    fromInn: { tx: 12, ty: 9, facing: 0 },
  },
  exits: [
    { id: "to-inn", to: "inn", tiles: [[12, 8], [13, 8]], name: "the inn", arrive: "door", door: true },
    { id: "road", to: "@road", tiles: [[0, 12], [0, 13], [0, 14], [25, 12], [25, 13], [25, 14], [12, 23], [13, 23], [21, 3], [22, 3]], name: "the road", arrive: "road" },
  ],
  pieces: crossroadsPieces,
  trees: crossroadsTrees,
  people: crossroadsPeople,
  beasts: [{ id: "x-raven", kind: "raven", at: [10, 10], roam: 2, name: "A crow" }],
};

// ---------------------------------------------------------------------------------------------
// The Crossroads Inn, inside

const IC = 14;
const IR = 15;
function innGround(): Terrain[] {
  const b = terrainBuilder(IC, IR, "x");
  b.rect(0, 0, IC, 3, "W");
  b.rect(0, 0, 1, IR, "W");
  b.rect(IC - 1, 0, 1, IR, "W");
  b.rect(0, IR - 1, IC, 1, "W");
  b.set(6, IR - 1, "g");
  b.set(7, IR - 1, "g");
  return b.t;
}
const innPieces: Piece[] = [
  { id: "hearth", sprite: greatHearth(130), x: 3.2 * T, y: 3 * T + 2, tiles: [[2, 3], [3, 3], [4, 3]], fire: { dx: HEARTH_FIRE.dx, dy: HEARTH_FIRE.dy, w: 46, h: 34 }, look: "A fire you could stable a horse in, and a pot over it that has been bubbling since the old king's day." },
  { id: "herbs", sprite: hanging("tb-inn-herbs", { kind: "herbs", w: 3 }), x: 7.6 * T, y: 2 * T + 30, tiles: [], wall: true },
  { id: "pans", sprite: hanging("tb-inn-pans", { kind: "pans", w: 3 }), x: 10.6 * T, y: 2 * T + 30, tiles: [], wall: true },
  sconce("sc-1", 6, 2, 44),
  sconce("sc-2", 12.3, 2, 44),
  // The counter, with the casks behind it.
  { id: "counter", sprite: feastTable(4, 7, false), x: 10 * T, y: 5.5 * T, tiles: tiles(8, 4, 4, 1), look: "The counter. Masha Heddle wipes it with a rag that makes it dirtier." },
  put("casks", barrels(3, 6), 11.5, 3, { block: [[11, 3], [12, 3]] }),
  put("casks-2", barrels(2, 7), 8.5, 3, { block: [[8, 3], [9, 3]] }),
  // The long table, and the carters along it.
  { id: "bench", sprite: bench(6), x: 5 * T, y: 8.3 * T - 1, tiles: [] },
  { id: "long-table", sprite: feastTable(6, 8, true), x: 5 * T, y: 9 * T, tiles: tiles(2, 8, 6, 1), look: "Bread, onions, a wheel of hard cheese, and a tally somebody has cut into the wood with a knife: wagons, by the look of it, a great many of them." },
  // Round tables, with a lamp on each.
  put("round-1", table("tb-inn-round-1", { shape: "round", wood: "#7a5a3e" }), 10.5, 9, { block: [[10, 9], [11, 9]] }),
  put("stool-1", STOOL, 9.3, 9.6),
  put("stool-2", STOOL, 12, 9.6),
  put("round-2", table("tb-inn-round-2", { shape: "round", wood: "#6e5038", cloth: { col: "#a8593f", kind: "plain" } }), 10.5, 12, { block: [[10, 12], [11, 12]] }),
  put("stool-3", STOOL, 9.3, 12.6),
  lampAt("lamp-1", 10.5, 8.4, { tiles: [] }),
  lampAt("lamp-2", 4, 8.4, { tiles: [] }),
  { id: "rug", sprite: homeRug("ragstripe"), x: 5 * T, y: 12 * T, tiles: [], flat: true },
  put("crates", crates(5), 1.5, 12),
  put("sacks", SACKS, 1.5, 6, { look: "Sacks of oats, and one of corn that has been opened, and closed again, and opened." }),
];
const innPeople: Person[] = [
  { id: "masha", name: "Masha Heddle", look: RIVER_LOOKS.masha, at: [10, 3.9], facing: 0, talk: "masha" },
  { id: "inn-carter-1", name: "A carter", look: RIVER_LOOKS.carter, at: [3, 7.8], facing: 0, pose: "sit", perch: { lap: 21, ground: 0 }, talk: "inn-carters" },
  { id: "inn-carter-2", name: "A carter", look: RIVER_LOOKS.carter2, at: [6, 7.8], facing: 0, pose: "sit", perch: { lap: 21, ground: 0 }, talk: "inn-carters" },
  { id: "inn-singer", name: "Tom of Sevenstreams", look: RIVER_LOOKS.singer, at: [4, 11.5], facing: 3, talk: "singer" },
  { id: "inn-wren", name: "Wren", look: RIVER_LOOKS.wren, at: [12, 12], facing: 2, talk: "wren", when: (s) => Boolean(s.flags.hill) && !s.flags.wrenSouth },
];
export const inn: Place = {
  id: "inn",
  name: "The Crossroads Inn",
  region: "The Riverlands",
  theme: "inside",
  salt: 43,
  cols: IC,
  rows: IR,
  terrain: innGround(),
  waters: [],
  interior: { floor: "boards", wall: "timber" },
  outside: "indoors",
  ambience: { mood: "hall" },
  sounds: { fire: 0.7 },
  arrivals: { door: { tx: 7, ty: 13, facing: 1 }, bed: { tx: 6, ty: 12, facing: 0 } },
  exits: [{ id: "inn-out", to: "crossroads", tiles: [[6, 14], [7, 14]], name: "the inn door", arrive: "fromInn" }],
  pieces: innPieces,
  people: innPeople,
  beasts: [],
};

// ---------------------------------------------------------------------------------------------
// Riverrun

const RC = 28;
const RR = 28;
const RIVER: readonly (readonly [number, number])[] = [
  [-0.5, 18.4],
  [6, 19.2],
  [13.5, 18.5],
  [21, 19.3],
  [28.5, 18.6],
];
const RTRAILS = [
  { pts: [[5.5, 23], [8.5, 23]] as const, width: 4 },
  // (Where the walks cross the water: Bloom lays a footbridge wherever a path crosses a stream.)
  { pts: [[14, 16.7], [14, 20.6]] as const, width: 2 },
  { pts: [[21.5, 17.6], [21.5, 21.2]] as const, width: 1.2 },
];
function riverrunCourt() {
  const c = court({ id: "rr", colors: TULLY, stone: "red", cols: RC, rows: RR, keepName: "the keep", keepEnter: "rr-in", seed: 3, corners: "crenel" });
  const { b } = c;
  // The Tumblestone's arm, let in under the walls, and the bridges over it.
  b.stroke(RIVER, 2.1, "w");
  for (let y = 16; y < 21; y++) for (const x of [13, 14, 21]) if (b.get(x, y) === "w") b.set(x, y, "=");
  // Flagstones: the gate to the keep, and the walk along the water.
  b.rect(13, 12, 2, 4, "p");
  b.rect(13, 21, 2, 4, "p");
  b.rect(10, 13, 8, 2, "p");
  b.rect(19, 21, 4, 1, "p");
  b.stroke(RTRAILS[0]!.pts, RTRAILS[0]!.width, "d");
  // Flower beds under the keep.
  b.rect(4, 13, 4, 1, "s");
  b.rect(20, 13, 4, 1, "s");
  b.oval(23, 24, 2.5, 1.5, "m");
  return c;
}
const rrCourt = riverrunCourt();
const rrWays = courtWays("rr", rrCourt, "riverrun-hall", RC);
const riverrunPieces: Piece[] = [
  ...roseBed("rr-bed-a", 4, 13, 4, 1, "red"),
  ...roseBed("rr-bed-b", 20, 13, 4, 1, "white"),
  ...rrCourt.pieces,
  banner("rr-banner-1", TULLY, 11, 12, "The leaping trout of House Tully, silver on blue and red."),
  banner("rr-banner-2", TULLY, 16, 12, "The leaping trout of House Tully, silver on blue and red.", 2),
  brazier("rr-brz-1", 10, 15),
  brazier("rr-brz-2", 17, 15),
  put("rr-well", WELL, 7, 15, { block: [[7, 15], [8, 15]], look: "River water, sweet and cold, hauled up a hundred feet of rope." }),
  put("rr-rack", WEAPON_RACK, 3, 21, { block: [[3, 21], [4, 21]], look: "Spears and practice swords, and a fishing rod somebody has hidden among them." }),
  put("rr-dummy", DUMMY, 9, 22, { look: "A practice dummy with a trout painted on its shield. Somebody's idea of a joke." }),
  put("rr-barrels", barrels(2, 9), 24, 21, { block: [[24, 21], [25, 21]] }),
  put("rr-crates", crates(6), 25, 23),
  put("rr-sign", SIGNPOST, 16, 23, { look: "The Water Gate is shut at dusk. Boats to the left. Petitioners to the right. Fish to the kitchens." }),
];
const riverrunTrees: Tree[] = [
  { id: "rr-willow-1", kind: "willow", tx: 4, ty: 16 },
  { id: "rr-willow-2", kind: "willow", tx: 24, ty: 16 },
  { id: "rr-maple-1", kind: "redmaple", tx: 3, ty: 24 },
  { id: "rr-alder", kind: "alder", tx: 18, ty: 24 },
];
const riverrunPeople: Person[] = [
  { id: "blackfish", name: "Ser Brynden Tully", look: RIVER_LOOKS.blackfish, at: [6, 22], facing: 3, arm: "longsword", colors: TULLY, talk: "blackfish" },
  { id: "desmond", name: "Ser Desmond Grell", look: RIVER_LOOKS.desmond, at: [8, 24], facing: 2, arm: "sword", shield: true, colors: TULLY, talk: "desmond" },
  { id: "little-bird", name: "Little Bird", look: RIVER_LOOKS.bird, at: [20, 21], facing: 0, talk: "little-bird", when: (s) => !s.flags.birdTaken || Boolean(s.flags.hole) },
  { id: "rr-guard-1", name: "A Tully guard", look: RIVER_LOOKS.guard, at: [12, 15.4], facing: 0, arm: "spear", shield: true, colors: TULLY, says: ["Lady Catelyn is in the keep, with her father. He is not well. She is not patient.", "Mind the bridge. It's wet. It's always wet. It's Riverrun."] },
  { id: "rr-guard-2", name: "A Tully guard", look: RIVER_LOOKS.guard, at: [16, 15.4], facing: 0, arm: "spear", shield: true, colors: TULLY, says: ["Twelve ravens north since the spring, the maester says. Not one back.", "If you're here for the Blackfish, he's the one who isn't smiling."] },
  { id: "boatman", name: "A boatman", look: RIVER_LOOKS.boatman, at: [10, 17], route: [[10, 17], [3, 17], [19, 21]], says: ["The river's high. It's always high when the castle wants to be left alone.", "Grey barges went down the Red Fork in the summer, sitting low. Nobody would tell me what was in them, and I'm a boatman: people tell me everything."] },
];
export const riverrun: Place = {
  id: "riverrun",
  name: "Riverrun",
  region: "The Riverlands",
  month: 9,
  theme: "meadow",
  salt: 47,
  cols: RC,
  rows: RR,
  terrain: rrCourt.b.t,
  waters: [{ kind: "stream", id: "rr-river", pts: RIVER, width: 2.1, seed: 4 }],
  trails: RTRAILS,
  outside: "meadow",
  ambience: { mood: "day" },
  sounds: { water: 0.6, birds: 0.3 },
  arrivals: rrWays.arrivals,
  exits: rrWays.exits,
  pieces: riverrunPieces,
  trees: riverrunTrees,
  people: riverrunPeople,
  beasts: [],
};

export const riverrunHall: Place = lordsHall({
  id: "riverrun-hall",
  name: "The Great Hall of Riverrun",
  region: "Riverrun",
  salt: 53,
  out: { to: "riverrun", arrive: "fromHall" },
  colors: TULLY,
  floor: "encaustic",
  wall: "stone",
  hearth: true,
  rug: "persian",
  aisle: "braziers",
  window: 5,
  looks: { seat: "Lord Hoster's seat. He has not sat in it since the spring.", banner: "Blue and red, and the leaping trout." },
  people: [
    { id: "catelyn", name: "Lady Catelyn Stark", look: RIVER_LOOKS.catelyn, at: [6.5, 5.2], facing: 0, colors: TULLY, talk: "catelyn" },
    { id: "edmure", name: "Ser Edmure Tully", look: RIVER_LOOKS.edmure, at: [4, 6], facing: 3, arm: "sword", colors: TULLY, talk: "edmure" },
    { id: "vyman", name: "Maester Vyman", look: RIVER_LOOKS.vyman, at: [10, 6.5], facing: 2, talk: "vyman" },
    { id: "rrh-guard-1", name: "A Tully guard", look: RIVER_LOOKS.guard, at: [5, 15], facing: 0, arm: "spear", shield: true, colors: TULLY, says: ["Petitioners wait at the door. You are not a petitioner. Go on."] },
    { id: "rrh-guard-2", name: "A Tully guard", look: RIVER_LOOKS.guard, at: [8, 15], facing: 0, arm: "spear", shield: true, colors: TULLY, says: ["My lady's sister writes from the Eyrie. My lady burns the letters."] },
  ],
});

// ---------------------------------------------------------------------------------------------
// The Riverlands road, and the Whispering Cave

const WC = 24;
const WR = 26;
const WROAD = [[-0.5, 19], [6, 18.2], [12, 15], [18, 18.4], [24.5, 17.6]] as const;
const WPATH = [[12, 15], [12, 7.4]] as const;
const WTRAILS = [
  { pts: WROAD, width: 2.3 },
  { pts: WPATH, width: 1.6 },
];
function whisperGround(): Terrain[] {
  const b = terrainBuilder(WC, WR, ".");
  // The hill the cave goes into, and the wood all round.
  b.rect(0, 0, WC, 2, "T");
  b.rect(7, 2, 10, 5, "R");
  b.rect(0, 2, 4, 10, "T");
  b.rect(WC - 4, 2, 4, 10, "T");
  b.rect(0, WR - 2, WC, 2, "T");
  b.oval(5, 23, 4, 2, "l");
  b.oval(19, 23, 4, 2, "l");
  for (const t of WTRAILS) b.stroke(t.pts, t.width, "d");
  return b.t;
}
const whisperTrees: Tree[] = [
  [5, 13], [3, 15], [8, 11], [18, 11], [20, 14], [16, 22], [8, 22], [21, 21], [2, 21], [5, 4], [18, 3],
].map(([tx, ty], i) => ({ id: `wr-tree-${i}`, kind: (["oak", "alder", "beech", "birch"] as const)[i % 4]!, tx: tx!, ty: ty! }));
export const whisperingRoad: Place = thicken({
  id: "whispering-road",
  name: "The Riverlands Road",
  region: "Between the Twins and Riverrun",
  month: 10,
  theme: "woodland",
  salt: 59,
  cols: WC,
  rows: WR,
  terrain: whisperGround(),
  waters: [],
  trails: WTRAILS,
  outside: "woods",
  ambience: { mood: "shade" },
  sounds: { wind: 0.4, owl: 0.3 },
  arrivals: { road: { tx: 3, ty: 18, facing: 3 }, fromCave: { tx: 12, ty: 8, facing: 0 } },
  exits: [
    { id: "to-roost", to: "roost", tiles: [[11, 7], [12, 7]], name: "the cave", arrive: "mouth", door: true },
    { id: "road", to: "@road", tiles: [[0, 18], [0, 19], [0, 20], [23, 17], [23, 18], [23, 19]], name: "the road", arrive: "road" },
  ],
  pieces: [
    stand("cave-mouth", caveMouth(3, "grey"), 12, 7, { name: "the Whispering Cave", enter: "to-roost" }),
    put("wr-sign", SIGNPOST, 8, 17, { look: "RIVERRUN, three days west. THE TWINS, two days north. Under it, scratched deep: DO NOT GO IN." }),
    rock("wr-rock-1", 6, 9, 3),
    rock("wr-rock-2", 17, 8, 5),
    rock("wr-rock-3", 15, 21, 7),
  ],
  trees: whisperTrees,
  people: [
    { id: "pedlar", name: "A pedlar", look: RIVER_LOOKS.pedlar, at: [16, 18], facing: 2, says: ["You hear it at night, from the cave. Whispering. Like a hundred people telling secrets, all at once.", "I'd not go in. The last man who went in came out with a purse full of silver and never said a word about it again. Not one."] },
  ],
  beasts: [
    { id: "wr-raven-1", kind: "raven", at: [10, 8], roam: 3, name: "A raven" },
    { id: "wr-raven-2", kind: "raven", at: [14, 9], roam: 3, name: "A raven" },
  ],
}, { kinds: ["oak", "alder", "beech", "birch", "pine"], seed: 59, density: 0.13 });

export const roost: Place = cave({
  id: "roost",
  name: "The Whispering Cave",
  region: "The Riverlands road",
  salt: 61,
  out: { to: "whispering-road", arrive: "fromCave" },
  pieces: [
    put("roost-1", RAVEN_ROOST, 3, 4, { block: [[2, 4], [3, 4], [4, 4]], look: "Wicker cages to the roof of the cave, and in every one a raven with a ring of grey iron on its leg." }),
    put("roost-2", RAVEN_ROOST, 9.5, 4, { block: [[8, 4], [9, 4], [10, 4]], look: "These ones are from the Wall. You can tell by the frost-scars on their feet." }),
    put("roost-3", RAVEN_ROOST, 2.5, 9.5, { block: [[2, 9], [3, 9]], look: "Ravens, and ravens, and ravens. One of them says Winterfell, quite clearly, and then nothing else." }),
    put("roost-4", RAVEN_ROOST, 10.5, 10.5, { block: [[10, 10], [11, 10]] }),
    put("roost-desk", DESK, 6.5, 6.5, { block: [[6, 6], [7, 6]], look: "Letters, scores of them, sealed in the black wax of the Night's Watch, opened, and sealed again in grey. Every one is endorsed on the back in the same small hand: NOT YET.", when: (s) => !s.flags.roost }),
    lampAt("roost-lamp-1", 5, 4.2, { tiles: [] }),
    lampAt("roost-lamp-2", 8, 8.2, { tiles: [] }),
    lampAt("roost-lamp-3", 4, 13.2, { tiles: [] }),
  ],
  people: [{ id: "keeper", name: "The Keeper of the Roost", look: RIVER_LOOKS.keeper, at: [6.5, 8], facing: 0, talk: "keeper", when: (s) => Boolean(s.flags.carters) && !s.flags.roost }],
  beasts: [
    { id: "rc-raven-1", kind: "raven", at: [6, 11], roam: 2, name: "A raven" },
    { id: "rc-raven-2", kind: "raven", at: [8, 13], roam: 2, name: "A raven" },
  ],
});

export const RIVERLANDS: Record<string, Place> = {
  crossroads,
  inn,
  riverrun,
  "riverrun-hall": riverrunHall,
  "whispering-road": whisperingRoad,
  roost,
};
