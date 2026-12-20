import { terrainBuilder, type Exit } from "../../bloom/content/areas/types";
import { GARB, HELM, type Colors } from "../art/garb";
import { DESK, SACKS, WEAPON_RACK, crates } from "../art/props";
import { burnedCottage, longship, RAVEN_ROOST } from "../art/realm";
import { ICE, SHARDS, wayboard } from "../art/wall";
import type { Person, Piece, Place } from "../place";
import { banner, brazier, lampAt, lordsHall, put, rock, stand, thicken, tiles, towerAt, wallRun } from "./kit";

const black: Colors = { field: "#191e27", charge: "#c6d7df", sigil: "tower" };
const watch = { skin: 2, hair: 3, style: 13, beard: 2, build: 1, dress: 0, outfit: GARB.blacks, hat: HELM.hood, cloak: "#1d242e", fur: true };
const free = { skin: 1, hair: 0, style: 18, dress: 0, outfit: GARB.furs, hat: HELM.furhat, cloak: "#996142", fur: true };
export const walker = { skin: 0, hair: 5, hairTint: "#ddfaff", style: 14, build: 1, dress: 0, outfit: GARB.plate, hat: HELM.coif, cloak: "#75bfd7", tint: "#6095b5" };
const wall = "The Wall", beyond = "Beyond the Wall";
const up = (tx: number, ty: number) => ({ tx, ty, facing: 1 as const });
const down = (tx: number, ty: number) => ({ tx, ty, facing: 0 as const });

// A sign is also a door. Its base always sits on the walkable tile it leads to.
type Path = [id: string, label: string, x: number, y: number, to: string, arrival: string];
function paths(pieces: Piece[], ...ways: Path[]) {
  const exits: Exit[] = [];
  for (const [id, name, x, y, to, arrive] of ways) {
    exits.push({ id, name, to, arrive, tiles: [[x,y], [x+1,y]] });
    pieces.push(stand("post-" + id, wayboard(name), x + 1, y + .65, { enter: id, name }));
  }
  return { pieces, exits };
}

const yard = terrainBuilder(24, 23, ".");
yard.rect(0, 0, 24, 8, "C");
yard.rect(2, 8, 4, 4, "C");
yard.rect(18, 8, 4, 4, "C");
yard.rect(11, 8, 2, 15, "p");
yard.rect(1, 13, 22, 2, "p");
yard.rect(3, 12, 2, 2, "p");
yard.rect(19, 12, 2, 2, "p");
const castleblack: Place = {
  id: "castleblack", name: "Castle Black", region: wall, theme: "moor", salt: 501,
  wintry: true, cols: 24, rows: 23, terrain: yard.t, waters: [], outside: "hills",
  ambience: { mood: "cold", snow: .58 }, sounds: { wind: .65, fire: .3 },
  arrivals: { road: up(11,16), hall: down(4,14), lift: down(19,14), tunnel: down(11,10), east: up(19,17) },
  ...paths([
    stand("wall-face", ICE, 12, 8),
    towerAt("wall-tower", "slate", "crenel", 4, 12, { door: true, enter: "wall-hall", tall: 270 }),
    towerAt("wall-winch", "black", "cone", 20, 12, { door: true, enter: "wall-up", tall: 320 }),
    brazier("wall-a", 10, 8), brazier("wall-b", 13, 8),
    banner("watch-west", black, 2, 12), banner("watch-east", black, 21, 12),
    put("wall-steel", WEAPON_RACK, 5, 17, { look: "The practice swords are nicked to the hilt. A little one has a wooden spoon tied on for a guard." }),
    put("wall-oats", SACKS, 17, 19, { look: "The empty sacks have been stitched into sleeping bags. Some still smell of oats." }),
    brazier("yard-fire", 9, 16), brazier("yard-ember", 14,16),
    put("yard-cases", crates(8), 16,19), put("yard-wood", crates(12), 7,19),
    banner("yard-west", black, 9,21), banner("yard-east", black, 14,21),
    rock("bank-w", 2,20,51), rock("bank-e", 22,20,62),
  ], ["wall-through", "Forest", 11, 8, "haunted", "south"], ["wall-hall", "Watch Hall", 3, 12, "watchhall", "door"],
    ["wall-up", "Wall lift", 19, 12, "walltop", "lift"], ["wall-east", "Eastwatch", 21, 17, "eastwatch", "west"],
    ["road", "Realm map", 11, 22, "@road", "road"]),
  people: [
    { id: "wall-port", name: "Harl, the porter", at: [10,14], look: watch, arm: "spear", talk: "wall-port" },
    { id: "wall-smith", name: "Old Tev", at: [6,16], look: { ...watch, hat: 0, hair: 5, outfit: GARB.smith }, arm: "hammer", talk: "wall-smith" },
    { id: "wall-guest", name: "A free folk archer", at: [15,15], look: free, arm: "bow", when: s => s.flags.wallPact === "gate", says: ["Never thought I'd stand on this side. You ought to see the view from ours."] },
  ],
  trees: [1,3,5,18,20,22].map((tx,i) => ({id:"yard-pine-"+i, kind:"pine", tx, ty:21+i%2})),
  beasts: [{ id: "wall-crow", kind: "raven", at: [16,12], roam: 2 }],
};

const watchhall = lordsHall({
  id: "watchhall", name: "Watch Hall", region: "Castle Black", salt: 502,
  out: { to: "castleblack", arrive: "hall", name: "The yard" }, colors: black,
  floor: "flag", wall: "stone", seat: "none", aisle: "braziers", hearth: true, rug: null,
  pieces: [put("watch-ledger", DESK, 6, 4, { scene: "wall-ledger" }),
    put("watch-post", RAVEN_ROOST, 10, 8, { look: "A strip of red wool circles every raven's leg. Somebody wants to know which birds get home." })],
  people: [
    { id: "wall-warden", name: "Warden Rusk", look: { ...watch, hat: 0, beard: 3, hair: 5 }, at: [7,6], talk: "wall-warden" },
    { id: "wall-cook", name: "Pipkin, the cook", look: { ...watch, skin: 4, beard: 1, hat: 0 }, at: [4,12], talk: "wall-cook" },
  ],
});

const top = terrainBuilder(26, 13, ".");
top.rect(0, 0, 26, 3, "C");
top.rect(0, 11, 26, 2, "C");
top.rect(1, 6, 24, 2, "p");
const walltop: Place = {
  id: "walltop", name: "The Wall", region: "Seven hundred feet above the yard", theme: "moor", salt: 503,
  cols: 26, rows: 13, wintry: true, terrain: top.t, waters: [], outside: "cliffs",
  ambience: { mood: "dusk", snow: .85 }, sounds: { wind: .95 },
  arrivals: { lift: up(5,8) },
  ...paths([
    wallRun("icy-rim", "pale", 0,26,3,12,72), wallRun("icy-front", "pale", 0,26,13,17,56),
    brazier("wall-west", 3,4), brazier("wall-east", 22,4),
    put("wall-signal", RAVEN_ROOST, 12,4, { scene: "wall-signal" }),
    banner("wall-flag", black, 9,4), banner("wall-flag2", black, 16,4),
    put("wall-spares", crates(9), 23,9),
  ], ["wall-down", "Castle Black", 3,10,"castleblack","lift"]),
  people: [{ id: "wall-sentry", name: "Sella, the lookout", look: { ...watch, style: 17, beard: 0 }, at: [11,7], talk: "wall-sentry", arm: "bow" }],
};

const wood = terrainBuilder(24, 28, ".");
const trails = [
  { pts: [[12,28],[12,22],[9,15],[12,10],[10,5],[10,0]] as const, width: 2 },
  { pts: [[9,15],[17,14],[23,12]] as const, width: 1.8 },
];
for (const t of trails) wood.stroke(t.pts,t.width,"d");
const haunted = thicken({
  id: "haunted", name: "The Haunted Forest", region: beyond, theme: "woodland", salt: 504,
  wintry: true, cols: 24, rows: 28, terrain: wood.t, trails, waters: [], outside: "woods",
  ambience: { mood: "shade", snow: .5 }, sounds: { wind: .55, owl: .6 },
  arrivals: { south: up(11,24), north: down(9,3), east: down(19,13) },
  ...paths([
    lampAt("lost-lamp", 10,18, { scene: "wall-lamp" }), rock("lost-rock", 8,18),
    brazier("free-fire", 13,12, "The coals are warm. Someone has left a ring of wet mittens around them."),
    put("forest-cache", SACKS, 7,8, { scene: "wall-cache" }),
  ], ["wood-south","Castle Black",11,27,"castleblack","tunnel"], ["wood-north","The Fist",9,1,"fist","south"],
    ["wood-east","Hardhome",21,12,"hardhome","west"]),
  people: [
    { id: "wall-guide", name: "Kessa of the free folk", look: free, at: [11,13], talk: "wall-guide", arm: "axe" },
    { id: "wall-lost", name: "Tarn, a lost ranger", look: watch, at: [9,19], talk: "wall-lost", when: s => !s.flags.wallRescue },
  ],
  beasts: [{ id: "wood-deer", kind: "deer", at: [17,19], roam: 2 }],
}, { kinds: ["pine","pine","cloudpine","birch"], seed: 504, density: .27, spacing: 1 });

const hill = terrainBuilder(21, 20, ".");
hill.oval(10,9,7,6,"p");
const ring: Piece[] = [];
for (let i=0; i<20; i++) {
  if ([4,5,6,14,15,16].includes(i)) continue;
  const a = Math.PI * i / 10;
  ring.push(rock("ring-" + i, 10 + Math.round(8*Math.cos(a)), 9 + Math.round(7*Math.sin(a)), i+4));
}
const fist: Place = {
  id: "fist", name: "Fist of the First Men", region: beyond, theme: "moor", salt: 505,
  wintry: true, cols: 21, rows: 20, terrain: hill.t, waters: [], outside: "cliffs",
  ambience: { mood: "night", snow: .45 }, sounds: { wind: .88 },
  arrivals: { south: up(10,16) },
  ...paths([...ring, put("glass", SHARDS, 10,6, { scene: "wall-glass", lights: [{ dx: 0, dy: -30, r: 144, color: [90,215,255] }] }),
    lampAt("hill-lamp", 8,12, { scene: "wall-lamp" })], ["hill-south","Forest",9,19,"haunted","north"]),
  people: [{ id: "wall-walker", name: "A White Walker", look: walker, at: [10,9], arm: "spear", talk: "wall-walker", when: s => !s.flags.wallFist }],
};

function coast(east: boolean): Place {
  const id = east ? "eastwatch" : "hardhome";
  const b = terrainBuilder(22, 22, ".");
  b.rect(0,14,22,2,"p");
  b.rect(0,16,22,6,"w");
  b.rect(9,16,4,4,"=");
  const people: Person[] = east
    ? [{ id: "wall-master", name: "Harbourmaster Venn", look: { ...watch, skin: 3, hat: HELM.winter }, at: [10,12], talk: "wall-master" }]
    : [{ id: "wall-boat", name: "Orra, a boatbuilder", look: { ...free, hair: 4, hat: 0 }, at: [10,12], talk: "wall-boat" }];
  return {
    id, name: east ? "Eastwatch-by-the-Sea" : "Hardhome", region: east ? wall : beyond,
    theme: "harbour", salt: east ? 506 : 507, wintry: true, cols: 22, rows: 22, terrain: b.t,
    waters: [{ kind: "sea", id: id+"-sea", y0: 16, seed: 11, casts: [[10,19]] }],
    seaFrom: { left: 16, right: 16 }, outside: "sea", sounds: { water: .85, wind: .55 },
    ambience: { mood: east ? "cold" : "dusk", snow: .45 }, arrivals: { west: up(4,14), quay: up(11,15) },
    ...paths([
      stand(id+"-ship", longship(black, east ? 2 : 5), 5,19, { look: "A shallow keel for getting close to shore. Red wool on the mast." , tiles: tiles(4,16,3,1) }),
      ...(east ? [towerAt("sea-keep","slate","crenel",6,9,{ tiles: tiles(4,6,4,3), look: "The beacon faces the bay. On clear nights you can see its twin across the water." }),
        put("sea-post", RAVEN_ROOST, 15,9, { scene: "wall-post" })]
        : [stand("ashes", burnedCottage(4), 6,9,{ tiles: tiles(4,6,4,3), look: "The roof burned inwards. A line of little footprints runs down to the water." }),
          stand("ashes2", burnedCottage(8), 16,8, { tiles: tiles(14,5,4,3) })]),
      brazier(id+"-light", 8,14), brazier(id+"-ember", 13,14),
      put(id+"-stores", crates(6), 16,13, { scene: east ? "wall-post" : "wall-nets" }),
    ], [id+"-west",east ? "Castle Black" : "Forest",0,14,east ? "castleblack" : "haunted","east"],
      [id+"-boat",east ? "Hardhome" : "Eastwatch",10,19,east ? "hardhome" : "eastwatch","quay"]),
    trees: [1,4,8,10,14,18,20].map((tx,i) => ({id:id+"-pine-"+i, kind:"pine", tx, ty:2+i%3})),
    people,
  };
}

export const WALL: Record<string, Place> = { castleblack, watchhall, walltop, haunted, fist, eastwatch: coast(true), hardhome: coast(false) };
