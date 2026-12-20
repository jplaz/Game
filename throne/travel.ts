/*
 * The road between the realm's great places. A map of Westeros painted once in Bloom's watercolor
 * hand (old parchment, a grey-blue sea, the coast in ink, mountains, woods and rivers, the Wall
 * across the top and the kingsroad dotted down the middle of it all), the places you know of laid
 * over it as marks to tap, and a card for the one you tap: how far it is, and whether you ride (or
 * sail) there now.
 */
import { clamp, rgba, rng, shade } from "../bloom/engine/core";
import { blob, closedCurve, grain, line, poly, rect, wash, type Ctx } from "../bloom/engine/paint";

export type StopId =
  | "castleblack"
  | "winterfell"
  | "crossroads"
  | "riverrun"
  | "whispering"
  | "goldroad"
  | "lannisport"
  | "highgarden"
  | "pyke"
  | "vale"
  | "sunspear"
  | "stormsend"
  | "dragonstone"
  | "kingsroad"
  | "kingslanding";
/** A place on the map you know of. `done`: its sigil is won. */
export type Stop = { id: StopId; name: string; region: string; note?: string; done?: boolean };

type Pt = readonly [number, number];

// ---------------------------------------------------------------------------------------------
// The sheet, and where everything is on it

/** The sheet is 1000 across and 2300 down: Westeros is a tall country. */
const W = 1000;
const H = 2300;
const RATIO = H / W;
/** The coast was laid out on a squarer sheet; this narrows it, so the sea shows all the way round. */
const NARROW = 0.86;
const P = (x: number, y: number): Pt => [70 + x * NARROW, y];
const PS = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => P(x, y));

const AT: Record<StopId, Pt> = {
  castleblack: P(500, 152),
  winterfell: P(450, 529),
  crossroads: P(520, 1162),
  riverrun: P(330, 1139),
  whispering: P(400, 1040),
  goldroad: P(240, 1230),
  lannisport: P(120, 1345),
  highgarden: P(300, 1667),
  pyke: P(80, 1044),
  vale: P(700, 1081),
  sunspear: P(865, 2001),
  stormsend: P(765, 1647),
  dragonstone: P(915, 1394),
  kingsroad: P(560, 1322),
  kingslanding: P(620, 1421),
};
const IDS = Object.keys(AT) as StopId[];

/** Where each place sits on the painted map, as a part (0..1) of its width and height. */
export const SPOTS: Record<StopId, { x: number; y: number }> = Object.fromEntries(
  IDS.map((k) => [k, { x: Math.round((AT[k][0] / W) * 1000) / 1000, y: Math.round((AT[k][1] / H) * 1000) / 1000 }]),
) as Record<StopId, { x: number; y: number }>;

/** Days' ride (or sail) between two places, by how far apart they are on the map: 1 to 9 (0 to stay put). */
export function days(from: StopId, to: StopId): number {
  if (from === to) return 0;
  const [ax, ay] = AT[from];
  const [bx, by] = AT[to];
  return clamp(Math.round(Math.hypot(ax - bx, ay - by) / 115), 1, 9);
}

/** The places you reach by ship. */
export const BY_SEA: readonly StopId[] = ["pyke", "dragonstone"];

/** What a place is called when nobody has said (the place you're in, if it isn't in your list). */
const KNOWN: Record<StopId, { name: string; region: string }> = {
  castleblack: { name: "Castle Black", region: "The Wall" },
  winterfell: { name: "Winterfell", region: "The North" },
  crossroads: { name: "The Crossroads Inn", region: "The Riverlands" },
  riverrun: { name: "Riverrun", region: "The Riverlands" },
  whispering: { name: "The Whispering Cave", region: "The Riverlands road" },
  goldroad: { name: "The Gold Road", region: "The Westerlands" },
  lannisport: { name: "Lannisport", region: "The Westerlands" },
  highgarden: { name: "Highgarden", region: "The Reach" },
  pyke: { name: "Pyke", region: "The Iron Islands" },
  vale: { name: "The Bloody Gate", region: "The Vale of Arryn" },
  sunspear: { name: "Sunspear", region: "Dorne" },
  stormsend: { name: "Storm's End", region: "The Stormlands" },
  dragonstone: { name: "Dragonstone", region: "Blackwater Bay" },
  kingsroad: { name: "The Robbers' Hole", region: "The kingsroad" },
  kingslanding: { name: "King's Landing", region: "The Crownlands" },
};

/** Which side of its mark a place's name goes, so the names don't trip over each other. */
const SIDE: Record<StopId, "l" | "r" | "b" | "t"> = {
  castleblack: "b",
  winterfell: "r",
  crossroads: "b",
  riverrun: "l",
  whispering: "r",
  goldroad: "l",
  lannisport: "b",
  highgarden: "b",
  pyke: "b",
  vale: "r",
  sunspear: "l",
  stormsend: "l",
  dragonstone: "b",
  kingsroad: "l",
  kingslanding: "l",
};

// ---------------------------------------------------------------------------------------------
// The land (laid out on the squarer sheet: P narrows it)

/** The coast of the mainland, from the Frostfangs down the west, along Dorne, and back up the east. */
const COAST: readonly Pt[] = [
  [160, -40], [150, 40], [120, 80], [140, 120], [185, 140], [215, 152],
  [240, 185], [236, 228], [212, 250], [170, 258], [122, 276], [78, 292], [52, 316], [58, 338],
  [104, 350], [150, 356], [178, 378], [166, 414], [146, 452], [132, 500], [150, 540], [128, 584],
  [116, 636], [138, 684], [122, 722], [98, 758], [76, 796], [84, 812], [118, 812], [160, 792],
  [200, 800], [232, 826], [272, 846], [312, 872], [330, 912], [338, 958], [318, 990], [276, 1002],
  [236, 1012], [208, 1040], [204, 1082], [222, 1118], [198, 1158], [166, 1188], [140, 1228],
  [128, 1276], [104, 1318], [92, 1346], [104, 1376], [124, 1418], [146, 1468], [136, 1520],
  [160, 1576], [172, 1632], [158, 1690], [136, 1752], [118, 1812], [96, 1856], [118, 1884],
  [168, 1884], [232, 1904], [296, 1948], [372, 1990], [456, 2030], [540, 2058], [622, 2076],
  [704, 2086], [784, 2082], [850, 2066], [892, 2040], [918, 2012], [904, 1988], [868, 1978],
  [798, 1962], [720, 1946], [640, 1926], [578, 1906], [546, 1882], [578, 1858], [650, 1850],
  [724, 1840], [792, 1818], [806, 1792], [768, 1764], [738, 1720], [748, 1680], [786, 1660],
  [804, 1632], [792, 1592], [770, 1550], [762, 1504], [802, 1484], [880, 1472], [890, 1458],
  [862, 1450], [782, 1446], [700, 1452], [642, 1440], [648, 1422], [684, 1400], [742, 1382],
  [800, 1362], [852, 1356], [858, 1338], [832, 1320], [762, 1302], [706, 1272], [722, 1226],
  [780, 1204], [846, 1176], [880, 1124], [910, 1064], [902, 1004], [872, 984], [864, 944],
  [838, 976], [818, 936], [792, 978], [742, 992], [652, 988], [592, 978], [566, 936], [556, 884],
  [598, 852], [652, 824], [722, 804], [792, 786], [862, 770], [904, 744], [924, 694], [934, 622],
  [902, 566], [920, 486], [944, 404], [904, 334], [872, 286], [858, 226], [846, 152], [880, 110],
  [902, 48], [884, -40],
];

/** The islands: where, how big, and a seed for the shape of each. */
const ISLES: readonly (readonly [number, number, number, number, number, string?])[] = [
  [62, 430, 26, 18, 3], // Bear Island
  [952, 262, 26, 40, 5], // Skagos
  [705, 905, 15, 9, 7], // the Three Sisters
  [745, 928, 11, 7, 8],
  [672, 944, 9, 6, 9],
  [58, 1000, 34, 26, 11, "#d2cdbd"], // the Iron Islands: Great Wyk
  [80, 1046, 19, 15, 12, "#d2cdbd"], // Pyke
  [128, 990, 15, 12, 13, "#d2cdbd"], // Old Wyk
  [152, 1040, 20, 16, 14, "#d2cdbd"], // Harlaw
  [126, 1094, 13, 10, 15, "#d2cdbd"], // Saltcliffe
  [170, 968, 18, 12, 16, "#d2cdbd"], // Orkmont
  [92, 946, 12, 10, 17, "#d2cdbd"], // Blacktyde
  [52, 1330, 13, 9, 19], // Fair Isle
  [128, 1610, 8, 6, 21], // the Shield Islands
  [134, 1640, 7, 5, 22],
  [124, 1668, 7, 5, 23],
  [62, 1930, 36, 19, 25, "#dfd3a3"], // the Arbor
  [852, 1562, 28, 12, 27], // Tarth
  [836, 1748, 14, 9, 29], // Estermont
  [880, 1424, 15, 9, 31], // Driftmark
  [915, 1394, 22, 17, 33, "#b9b0a3"], // Dragonstone
  [942, 1990, 9, 6, 35], // the Stepstones
  [962, 1962, 7, 5, 36],
  [980, 1994, 8, 5, 37],
  [998, 1966, 6, 4, 38],
];

/** Lakes: the God's Eye (with the Isle of Faces in it), and the Long Lake in the North. */
const LAKES: readonly (readonly [number, number, number, number, number])[] = [
  [525, 1268, 38, 25, 41],
  [572, 700, 9, 30, 43],
];

/** The rivers, from where they rise to where they meet the sea (or each other). */
const RIVERS: readonly { pts: readonly Pt[]; w: readonly [number, number] }[] = [
  { pts: [[560, 560], [590, 650], [622, 740], [648, 820]], w: [1.2, 3] }, // the White Knife
  { pts: [[452, 896], [450, 950], [452, 994], [470, 1060], [505, 1126], [548, 1190]], w: [1.2, 2.6] }, // the Green Fork
  { pts: [[350, 1062], [420, 1100], [486, 1150], [548, 1190]], w: [1, 2.4] }, // the Blue Fork
  { pts: [[196, 1204], [262, 1168], [330, 1140], [410, 1164], [482, 1184], [548, 1190]], w: [1.1, 2.6] }, // the Red Fork
  { pts: [[548, 1190], [600, 1222], [652, 1252], [710, 1270]], w: [3, 4.2] }, // the Trident
  { pts: [[300, 1442], [380, 1454], [470, 1438], [560, 1430], [644, 1436]], w: [1.2, 3.4] }, // the Blackwater Rush
  { pts: [[442, 1558], [382, 1600], [302, 1660], [240, 1648], [170, 1632]], w: [1.2, 3.4] }, // the Mander
  { pts: [[478, 1928], [560, 1964], [660, 1990], [760, 2032], [850, 2068]], w: [1, 2.8] }, // the Greenblood
];

/** The roads, dotted: the kingsroad, the gold road west, the roseroad, the high road, the way south to Dorne. */
const ROADS: readonly (readonly Pt[])[] = [
  [[500, 158], [476, 300], [450, 529], [440, 700], [440, 860], [448, 940], [452, 994], [478, 1060], [505, 1120], [520, 1162], [538, 1240], [560, 1322], [592, 1380], [620, 1421], [662, 1490], [706, 1570], [765, 1647]],
  [[520, 1162], [430, 1152], [330, 1139], [282, 1186], [240, 1230], [180, 1296], [120, 1345]],
  [[620, 1421], [520, 1480], [420, 1560], [300, 1667], [222, 1740], [150, 1796]],
  [[520, 1162], [600, 1118], [700, 1081]],
  [[300, 1667], [352, 1780], [422, 1866], [520, 1936], [660, 1982], [865, 2001]],
  [[765, 1647], [680, 1745], [592, 1830], [528, 1892], [520, 1936]],
];

/** Sea lanes to the islands, dashed. */
const LANES: readonly (readonly Pt[])[] = [
  [[120, 1345], [52, 1250], [48, 1140], [80, 1044]],
  [[620, 1421], [700, 1428], [790, 1418], [915, 1394]],
];

/** Mountain ranges: the line they follow, how wide, how many peaks, how big, their stone, and snow. */
const RANGES: readonly { pts: readonly Pt[]; w: number; n: number; s: readonly [number, number]; col: string; snow: number }[] = [
  { pts: [[96, 24], [150, 62], [206, 100], [246, 134]], w: 64, n: 13, s: [16, 28], col: "#cfc9bd", snow: 0.9 }, // the Frostfangs
  { pts: [[250, 226], [320, 262], [380, 300]], w: 46, n: 8, s: [14, 22], col: "#cbc4b2", snow: 0.6 }, // the northern mountains
  { pts: [[606, 1010], [680, 1036], [760, 1084], [856, 1124]], w: 96, n: 26, s: [16, 30], col: "#c9c3b4", snow: 0.55 }, // the Mountains of the Moon
  { pts: [[282, 1846], [380, 1872], [470, 1876], [538, 1866]], w: 46, n: 15, s: [14, 25], col: "#cfa688", snow: 0 }, // the Red Mountains
];

/** Hills: where (an oval), how many, how big, their color. */
const HILLS: readonly { at: readonly [number, number, number, number]; n: number; s: readonly [number, number]; col: string }[] = [
  { at: [232, 1236, 66, 52], n: 10, s: [11, 16], col: "#d9bf86" }, // the Golden Tooth and the hills of the west
  { at: [168, 1400, 40, 60], n: 7, s: [10, 15], col: "#d9bf86" },
  { at: [590, 730, 70, 34], n: 6, s: [10, 14], col: "#cfcab0" }, // the Barrowlands
  { at: [380, 650, 60, 30], n: 5, s: [10, 14], col: "#cfcab0" },
  { at: [720, 470, 50, 30], n: 5, s: [10, 14], col: "#cfcab0" },
  { at: [440, 1810, 80, 22], n: 6, s: [10, 15], col: "#d4bc8e" }, // the Dornish Marches
  { at: [640, 1090, 36, 30], n: 5, s: [10, 14], col: "#cfc9b4" }, // the Vale's foothills
  { at: [720, 1960, 120, 26], n: 6, s: [9, 13], col: "#e2c382" }, // dunes, Dorne
];

/** Woods: an oval, how many trees, pines or broadleaf, and snow on them. */
const WOODS: readonly { at: readonly [number, number, number, number]; n: number; kind: "pine" | "oak"; snow?: boolean }[] = [
  { at: [610, 122, 250, 16], n: 40, kind: "pine", snow: true }, // the Haunted Forest
  { at: [810, 60, 70, 40], n: 12, kind: "pine", snow: true },
  { at: [300, 470, 110, 64], n: 34, kind: "pine" }, // the Wolfswood
  { at: [560, 420, 70, 40], n: 12, kind: "pine" },
  { at: [760, 560, 80, 60], n: 14, kind: "pine" },
  { at: [820, 400, 60, 50], n: 14, kind: "pine" }, // round Karhold
  { at: [230, 640, 70, 40], n: 12, kind: "pine" },
  { at: [700, 1522, 72, 40], n: 22, kind: "oak" }, // the Kingswood
  { at: [690, 1806, 90, 22], n: 15, kind: "oak" }, // the Rainwood
  { at: [400, 1600, 50, 26], n: 9, kind: "oak" }, // the Reach's woods
  { at: [214, 1740, 40, 30], n: 8, kind: "oak" },
  { at: [470, 1690, 50, 40], n: 10, kind: "oak" },
  { at: [250, 1580, 40, 24], n: 6, kind: "oak" },
  { at: [432, 1218, 40, 20], n: 7, kind: "oak" },
];

/** How the regions are tinted: the North's frost, the Reach's green, the gold of the west, Dorne's sand. */
const TINTS: readonly (readonly [number, number, number, number, string, number])[] = [
  [520, 60, 520, 120, "#f8f9f6", 0.85],
  [520, 290, 480, 180, "#ebede6", 0.45],
  [470, 560, 470, 320, "#d6d6be", 0.38],
  [450, 920, 160, 80, "#c5c79c", 0.38],
  [460, 1140, 290, 160, "#cdd4a0", 0.42],
  [780, 1080, 170, 110, "#d3d0c6", 0.5],
  [170, 1300, 130, 180, "#e2c487", 0.5],
  [650, 1380, 170, 90, "#d2d6a2", 0.38],
  [300, 1660, 240, 230, "#c2d295", 0.52],
  [690, 1650, 150, 210, "#bcc89a", 0.48],
  [620, 1990, 420, 110, "#ecce8a", 0.62],
  [420, 1868, 170, 46, "#d59d7b", 0.38],
];

/** Farmland, in patchwork: where each patch of fields lies, and how it's turned (degrees). */
const FIELDS: readonly (readonly [number, number, number])[] = [
  [372, 1650, -12], [252, 1706, 8], [334, 1762, -4], [214, 1618, 14], [452, 1748, -10], [404, 1712, 6],
  [622, 1196, 10], [598, 1386, -8], [640, 1700, 12], [600, 770, -6], [372, 1248, 4], [292, 1310, -10],
];

/** Lesser places, painted small with their names: they're not for riding to (not yet). */
const MARKS: readonly { at: Pt; name: string; side: "l" | "r" | "t" | "b" }[] = [
  { at: [440, 860], name: "Moat Cailin", side: "r" },
  { at: [650, 812], name: "White Harbor", side: "r" },
  { at: [452, 994], name: "The Twins", side: "r" },
  { at: [846, 1060], name: "The Eyrie", side: "t" },
  { at: [150, 1796], name: "Oldtown", side: "r" },
];

// ---------------------------------------------------------------------------------------------
// Little geometry

/** A coast drawn by hand: each edge broken into short steps, and each step nudged in or out. */
function rough(pts: readonly Pt[], r: () => number, step: number, amp: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const n = Math.max(1, Math.round(len / step));
    const nx = -dy / len;
    const ny = dx / len;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const j = k === 0 ? 0 : (r() * 2 - 1) * amp;
      out.push([a[0] + dx * t + nx * j, a[1] + dy * t + ny * j]);
    }
  }
  return out;
}

function inPoly(poly: readonly Pt[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** A smooth line through the points (Catmull-Rom), as points a few units apart. */
function spline(pts: readonly Pt[], step = 6): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** A river's wander: nudged side to side as it goes. */
function meander(pts: readonly Pt[], amp: number, seed: number): Pt[] {
  return pts.map(([x, y], i) => {
    if (i === 0 || i === pts.length - 1) return [x, y] as Pt;
    const a = pts[i - 1]!;
    const b = pts[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.sin(i * 0.55 + seed) * 0.65 + Math.sin(i * 1.7 + seed * 2.3) * 0.35;
    return [x + (-dy / len) * amp * k, y + (dx / len) * amp * k] as Pt;
  });
}

function pathOf(pts: readonly Pt[]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  return p;
}

/** A soft round patch of color, fading out at its edge. */
function soft(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, col: string, a: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(0.55, rgba(col, a * 0.7));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

const CINZEL = '"Cinzel", Georgia, serif';
const GARAMOND = '"EB Garamond", Georgia, serif';

/** Words set out letter by letter, `gap` apart, centered on x, y. */
function spaced(ctx: Ctx, text: string, x: number, y: number, gap: number, halo?: string) {
  const ch = [...text];
  const ws = ch.map((c) => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + gap * (ch.length - 1);
  let cx = x - total / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ch.forEach((c, i) => {
    if (halo) {
      ctx.save();
      ctx.strokeStyle = halo;
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.strokeText(c, cx, y);
      ctx.restore();
    }
    ctx.fillText(c, cx, y);
    cx += ws[i]! + gap;
  });
}

function words(ctx: Ctx, text: string, x: number, y: number, o: { size: number; font?: string; italic?: boolean; weight?: number; gap?: number; color: string; alpha?: number; turn?: number; halo?: string }) {
  ctx.save();
  ctx.translate(x, y);
  if (o.turn) ctx.rotate(o.turn);
  ctx.font = `${o.italic ? "italic " : ""}${o.weight ?? 400} ${o.size}px ${o.font ?? CINZEL}`;
  ctx.fillStyle = o.color;
  ctx.globalAlpha = o.alpha ?? 1;
  spaced(ctx, text, 0, 0, o.gap ?? 0, o.halo);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// The things that stand up off the map: peaks, hills and trees

const INK = "#4a3826";

function peak(ctx: Ctx, r: () => number, x: number, y: number, s: number, col: string, snow: boolean) {
  const ax = x + (r() - 0.5) * s * 0.35;
  const ay = y - s * (1.05 + r() * 0.3);
  const lx = x - s * (0.85 + r() * 0.2);
  const rx = x + s * (0.85 + r() * 0.2);
  const mid = ax + s * 0.12;
  ctx.save();
  // A little shadow on the ground, east of it.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#5a4630";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.3, y + 1, s * 1.05, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade(col, 0.18);
  ctx.fill(poly([[lx, y], [ax, ay], [mid, y]]));
  ctx.fillStyle = shade(col, -0.22);
  ctx.fill(poly([[ax, ay], [rx, y], [mid, y]]));
  if (snow) {
    ctx.fillStyle = "#fbfbf8";
    const cap = new Path2D();
    cap.moveTo(ax - s * 0.34, ay + s * 0.4);
    cap.lineTo(ax, ay);
    cap.lineTo(ax + s * 0.33, ay + s * 0.38);
    cap.lineTo(ax + s * 0.14, ay + s * 0.3);
    cap.lineTo(ax + s * 0.02, ay + s * 0.42);
    cap.lineTo(ax - s * 0.14, ay + s * 0.3);
    cap.closePath();
    ctx.fill(cap);
  }
  // The outline, a ridge, and a few strokes of hatching on the shaded side.
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lx, y);
  ctx.lineTo(ax, ay);
  ctx.lineTo(rx, y);
  ctx.stroke();
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(ax + s * 0.04, ay + s * 0.55, mid, y);
  ctx.stroke();
  for (let k = 1; k <= 3; k++) {
    const t = k / 4.2;
    const hx = ax + (rx - ax) * t;
    const hy = ay + (y - ay) * t;
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.05, hy + s * 0.08);
    ctx.lineTo(hx - s * 0.2, hy + s * 0.42);
    ctx.stroke();
  }
  ctx.restore();
}

function hill(ctx: Ctx, x: number, y: number, s: number, col: string) {
  const p = new Path2D();
  p.moveTo(x - s, y);
  p.bezierCurveTo(x - s * 0.62, y - s * 0.92, x + s * 0.62, y - s * 0.92, x + s, y);
  p.closePath();
  ctx.save();
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.9;
  ctx.fill(p);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.bezierCurveTo(x - s * 0.62, y - s * 0.92, x + s * 0.62, y - s * 0.92, x + s, y);
  ctx.stroke();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.25, y - s * 0.5);
  ctx.lineTo(x + s * 0.05, y - s * 0.1);
  ctx.moveTo(x + s * 0.55, y - s * 0.32);
  ctx.lineTo(x + s * 0.38, y - s * 0.02);
  ctx.stroke();
  ctx.restore();
}

function tree(ctx: Ctx, r: () => number, x: number, y: number, s: number, kind: "pine" | "oak", snow?: boolean) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#4b3c26";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.12, y + 0.5, s * 0.42, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (kind === "pine") {
    const green = shade("#5e7458", (r() - 0.5) * 0.14);
    ctx.strokeStyle = "#5a4330";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - s * 0.3);
    ctx.stroke();
    const body = poly([[x - s * 0.36, y - s * 0.2], [x, y - s * 1.15], [x + s * 0.36, y - s * 0.2]]);
    ctx.fillStyle = green;
    ctx.fill(body);
    ctx.fillStyle = shade(green, -0.28);
    ctx.fill(poly([[x, y - s * 1.15], [x + s * 0.36, y - s * 0.2], [x + s * 0.04, y - s * 0.2]]));
    if (snow) {
      ctx.fillStyle = "#f6f7f3";
      ctx.fill(poly([[x - s * 0.13, y - s * 0.84], [x, y - s * 1.15], [x + s * 0.13, y - s * 0.84]]));
      ctx.fill(poly([[x - s * 0.3, y - s * 0.3], [x - s * 0.2, y - s * 0.46], [x + s * 0.02, y - s * 0.34]]));
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.85;
    ctx.stroke(body);
  } else {
    const green = shade("#7a8c55", (r() - 0.5) * 0.16);
    ctx.strokeStyle = "#5a4330";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - s * 0.4);
    ctx.stroke();
    const crown = blob(r, x, y - s * 0.62, s * 0.42, s * 0.36, 0.16, 8);
    ctx.fillStyle = green;
    ctx.fill(crown);
    ctx.save();
    ctx.clip(crown);
    ctx.fillStyle = shade(green, -0.25);
    ctx.beginPath();
    ctx.ellipse(x + s * 0.24, y - s * 0.5, s * 0.34, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(green, 0.22);
    ctx.beginPath();
    ctx.ellipse(x - s * 0.16, y - s * 0.78, s * 0.16, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.85;
    ctx.stroke(crown);
  }
  ctx.restore();
}

/** A little tower for a lesser place. */
function tower(ctx: Ctx, x: number, y: number, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#b4aa98";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  const body = rect(-5, -15, 10, 15);
  ctx.fill(body);
  ctx.fillStyle = "#8f8676";
  ctx.fillRect(0.5, -15, 4.5, 15);
  ctx.stroke(body);
  for (const mx of [-5, -1, 3]) {
    ctx.fillStyle = "#b4aa98";
    ctx.fillRect(mx, -18, 2.4, 3);
    ctx.strokeRect(mx, -18, 2.4, 3);
  }
  ctx.fillStyle = "#3b2d22";
  ctx.fillRect(-1.3, -5, 2.6, 5);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// The map, painted

function paintMap(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  const S = c.width / W;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  const r = rng(1291);
  const all: [number, number, number, number] = [0, 0, W, H];

  // The coast, and what's land.
  const coast = rough(PS(COAST), r, 13, 3.6);
  const land = closedCurve(coast);
  const isles = ISLES.map(([x, y, rx, ry, seed, tint]) => {
    const [cx, cy] = P(x, y);
    return { cx, cy, rx: rx * NARROW, ry, tint, path: blob(rng(seed), cx, cy, rx * NARROW, ry, 0.26, 10) };
  });
  const onLand = (x: number, y: number) => inPoly(coast, x, y) || isles.some((i) => ((x - i.cx) / (i.rx + 2)) ** 2 + ((y - i.cy) / (i.ry + 2)) ** 2 < 1);
  const nearLand = (x: number, y: number, d: number) => {
    if (onLand(x, y)) return true;
    for (let k = 0; k < 8; k++) if (onLand(x + Math.cos((k * Math.PI) / 4) * d, y + Math.sin((k * Math.PI) / 4) * d)) return true;
    return false;
  };
  const roads = ROADS.map((rd) => spline(PS(rd), 5));
  const nearRoad = (x: number, y: number, d: number) => roads.some((rd) => rd.some(([px, py]) => Math.abs(px - x) < d && Math.abs(py - y) < d));
  const marks = MARKS.map((m) => P(...m.at));
  const nearMark = (x: number, y: number, d: number) => IDS.some((k) => Math.hypot(AT[k][0] - x, AT[k][1] - y) < d) || marks.some(([mx, my]) => Math.hypot(mx - x, my - y) < d * 0.6);

  // Old parchment, stained here and there.
  ctx.fillStyle = "#e9dcbf";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) soft(ctx, r() * W, r() * H, 60 + r() * 230, 50 + r() * 200, r() < 0.55 ? "#d6c197" : "#f5ead0", 0.25 + r() * 0.3);

  // The sea, washed over it all, deeper toward the edges of the sheet.
  wash(ctx, rect(0, 0, W, H), "#9fb4b6", { alpha: 0.66, edge: 0, grainAmt: 0.3, soft: 0, box: all });
  for (const [x0, y0, x1, y1] of [[0, 0, 90, 0], [W, 0, W - 90, 0], [0, 0, 0, 90], [0, H, 0, H - 90]] as const) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(64,94,104,0.22)");
    g.addColorStop(1, "rgba(64,94,104,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // The shallows along every coast, paler, then darker water a little way out.
  for (const [w, col, a] of [[70, "#5f7f8a", 0.09], [44, "#5f7f8a", 0.1], [24, "#6d8b95", 0.13], [10, "#d5ded6", 0.6]] as const) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = col;
    ctx.lineJoin = "round";
    ctx.lineWidth = w;
    ctx.stroke(land);
    ctx.lineWidth = w * 0.55;
    for (const i of isles) ctx.stroke(i.path);
    ctx.restore();
  }
  // A ripple line drawn round the coast, the way the old map-makers did.
  ctx.save();
  ctx.strokeStyle = "#57767f";
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 5]);
  const ripple = closedCurve(rough(PS(COAST), rng(77), 40, 2));
  ctx.lineWidth = 30;
  ctx.globalAlpha = 0.07;
  ctx.stroke(ripple);
  ctx.restore();

  // Waves.
  ctx.save();
  ctx.strokeStyle = "#56737d";
  ctx.lineCap = "round";
  ctx.lineWidth = 1.6;
  let waves = 0;
  for (let i = 0; i < 1600 && waves < 190; i++) {
    const x = 30 + r() * (W - 60);
    const y = 30 + r() * (H - 60);
    if (nearLand(x, y, 34)) continue;
    waves++;
    const s = 7 + r() * 7;
    ctx.globalAlpha = 0.3 + r() * 0.3;
    const p = new Path2D();
    p.moveTo(x - s, y);
    p.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y);
    p.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y);
    ctx.stroke(p);
  }
  ctx.restore();

  // The land: fresh parchment over the sea, then a wash of color, region by region.
  ctx.fillStyle = "#ece0c4";
  ctx.fill(land);
  for (const i of isles) ctx.fill(i.path);
  wash(ctx, land, "#e5d5ae", { alpha: 0.62, edge: 0, grainAmt: 0.2, soft: 0, box: all });
  ctx.save();
  ctx.clip(land);
  for (const [x, y, rx, ry, col, a] of TINTS) {
    const [cx, cy] = P(x, y);
    soft(ctx, cx, cy, rx * NARROW, ry, col, a);
  }
  ctx.restore();
  for (const i of isles) wash(ctx, i.path, i.tint ?? "#dcd2b2", { alpha: 0.7, edge: 0, grainAmt: 0.2, soft: 0, box: [i.cx - i.rx, i.cy - i.ry, i.rx * 2, i.ry * 2] });
  // Each coast a little darker just inside its edge, then inked.
  ctx.save();
  ctx.clip(land);
  ctx.strokeStyle = rgba("#a3865c", 0.34);
  ctx.lineWidth = 14;
  ctx.lineJoin = "round";
  ctx.shadowColor = rgba("#a3865c", 0.6);
  ctx.shadowBlur = 10 * S;
  ctx.stroke(land);
  ctx.restore();
  line(ctx, land, INK, 2.3, 0.92);
  for (const i of isles) {
    ctx.save();
    ctx.clip(i.path);
    ctx.strokeStyle = rgba("#a3865c", 0.34);
    ctx.lineWidth = 7;
    ctx.stroke(i.path);
    ctx.restore();
    line(ctx, i.path, INK, 1.7, 0.9);
  }

  // Marsh in the Neck; sand stippled across Dorne.
  ctx.save();
  ctx.strokeStyle = "#62744f";
  ctx.lineCap = "round";
  ctx.lineWidth = 1.1;
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const [x, y] = P(330 + r() * 230, 872 + r() * 112);
    if (!inPoly(coast, x, y) || nearRoad(x, y, 10) || nearMark(x, y, 30)) continue;
    n++;
    ctx.globalAlpha = 0.55 + r() * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 6, y);
    for (const dx of [-3, 0, 3]) {
      ctx.moveTo(x + dx * 0.6, y);
      ctx.lineTo(x + dx, y - 5 - (dx === 0 ? 2 : 0));
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#b98f4e";
  for (let i = 0; i < 1400; i++) {
    const [x, y] = P(200 + r() * 720, 1900 + r() * 190);
    if (!inPoly(coast, x, y)) continue;
    ctx.globalAlpha = 0.25 + r() * 0.3;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + r() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Lakes.
  for (const [x, y, rx, ry, seed] of LAKES) {
    const [cx, cy] = P(x, y);
    const p = blob(rng(seed), cx, cy, rx * NARROW, ry, 0.14, 10);
    wash(ctx, p, "#9cb4b8", { alpha: 0.95, edge: 0.4, grainAmt: 0.2, soft: 0, box: [cx - rx, cy - ry, rx * 2, ry * 2] });
    line(ctx, p, INK, 1.4, 0.85);
    if (rx > 20) {
      const isle = blob(rng(seed + 1), cx + 3, cy + 1, 9, 6, 0.2, 8);
      ctx.fillStyle = "#b8c08e";
      ctx.fill(isle);
      line(ctx, isle, INK, 1, 0.8);
    }
  }

  // Rivers.
  ctx.save();
  ctx.strokeStyle = "#7795a0";
  ctx.lineCap = "round";
  RIVERS.forEach((rv, ri) => {
    const pts = meander(spline(PS(rv.pts), 5), 3.2, ri * 1.9);
    for (let i = 1; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      ctx.lineWidth = rv.w[0] + (rv.w[1] - rv.w[0]) * t;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1]![0], pts[i - 1]![1]);
      ctx.lineTo(pts[i]![0], pts[i]![1]);
      ctx.stroke();
    }
  });
  ctx.restore();

  // Farmland, in patchwork.
  for (const [fx, fy, deg] of FIELDS) {
    const [cx, cy] = P(fx, fy);
    const a = (deg * Math.PI) / 180;
    for (let gx = -1; gx <= 1; gx++)
      for (let gy = -1; gy <= 0; gy++) {
        if (r() < 0.22) continue;
        const pw = 19 + r() * 6;
        const ph = 12 + r() * 4;
        const lx = gx * 23 + (r() - 0.5) * 3;
        const ly = gy * 15 + 7 + (r() - 0.5) * 3;
        const x = cx + Math.cos(a) * lx - Math.sin(a) * ly;
        const y = cy + Math.sin(a) * lx + Math.cos(a) * ly;
        if (!inPoly(coast, x, y) || nearMark(x, y, 46) || nearRoad(x, y, 12)) continue;
        const col = ["#c9d38c", "#dccb86", "#bccb86", "#d6d39a"][Math.floor(r() * 4)]!;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + (r() - 0.5) * 0.12);
        const patch = rect(-pw / 2, -ph / 2, pw, ph, 2);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = col;
        ctx.fill(patch);
        ctx.clip(patch);
        ctx.strokeStyle = shade(col, -0.3);
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 0.8;
        const across = r() < 0.5;
        for (let k = -14; k <= 14; k += 3.2) {
          ctx.beginPath();
          if (across) {
            ctx.moveTo(k, -ph);
            ctx.lineTo(k, ph);
          } else {
            ctx.moveTo(-pw, k * 0.6);
            ctx.lineTo(pw, k * 0.6);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.strokeStyle = INK;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 0.8;
        ctx.stroke(patch);
        ctx.restore();
      }
  }

  // The roads, dotted.
  ctx.save();
  ctx.fillStyle = "#6a4c32";
  for (const rd of roads) {
    let carry = 6;
    for (let i = 1; i < rd.length; i++) {
      const [x0, y0] = rd[i - 1]!;
      const [x1, y1] = rd[i]!;
      const d = Math.hypot(x1 - x0, y1 - y0);
      let t = carry;
      while (t <= d) {
        const k = t / d;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.arc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 1.9, 0, Math.PI * 2);
        ctx.fill();
        t += 11;
      }
      carry = t - d;
    }
  }
  ctx.restore();

  // Sea lanes, dashed.
  ctx.save();
  ctx.strokeStyle = "#456470";
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.7;
  ctx.setLineDash([7, 7]);
  ctx.lineCap = "round";
  for (const ln of LANES) ctx.stroke(pathOf(spline(PS(ln), 5)));
  ctx.restore();

  // What stands up off the map, back to front: hills, mountains, woods.
  const stand: { y: number; draw: () => void }[] = [];
  for (const h of HILLS) {
    const [cx, cy] = P(h.at[0], h.at[1]);
    for (let i = 0, n = 0; i < h.n * 12 && n < h.n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const x = cx + Math.cos(a) * h.at[2] * NARROW * d;
      const y = cy + Math.sin(a) * h.at[3] * d;
      if (!inPoly(coast, x, y) || nearMark(x, y, 44) || nearRoad(x, y, 9)) continue;
      n++;
      const s = h.s[0] + r() * (h.s[1] - h.s[0]);
      stand.push({ y, draw: () => hill(ctx, x, y, s, h.col) });
    }
  }
  const peaks: Pt[] = [];
  for (const rg of RANGES) {
    const along = spline(PS(rg.pts), 4);
    for (let i = 0, n = 0; i < rg.n * 10 && n < rg.n; i++) {
      const k = Math.floor(r() * (along.length - 1));
      const [x0, y0] = along[k]!;
      const [x1, y1] = along[k + 1]!;
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const off = (r() - 0.5) * rg.w;
      const x = x0 + (-(y1 - y0) / len) * off;
      const y = y0 + ((x1 - x0) / len) * off;
      if (!onLand(x, y - 4) || nearMark(x, y, 48) || nearRoad(x, y, 10)) continue;
      if (peaks.some(([px, py]) => Math.abs(px - x) < 13 && Math.abs(py - y) < 8)) continue;
      peaks.push([x, y]);
      n++;
      const s = rg.s[0] + r() * (rg.s[1] - rg.s[0]);
      const snow = r() < rg.snow && s > rg.s[0] + (rg.s[1] - rg.s[0]) * 0.3;
      const pr = rng(Math.floor(r() * 1e6));
      stand.push({ y, draw: () => peak(ctx, pr, x, y, s, rg.col, snow) });
    }
  }
  // The Eyrie, on its peak above the Vale.
  {
    const [ex, ey] = P(846, 1078);
    stand.push({
      y: ey,
      draw: () => {
        peak(ctx, rng(5), ex, ey, 34, "#d2ccbf", true);
        tower(ctx, ex - 1, ey - 36, 0.7);
      },
    });
  }
  for (const wd of WOODS) {
    const [cx, cy] = P(wd.at[0], wd.at[1]);
    for (let i = 0, n = 0; i < wd.n * 12 && n < wd.n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const x = cx + Math.cos(a) * wd.at[2] * NARROW * d;
      const y = cy + Math.sin(a) * wd.at[3] * d;
      if (!inPoly(coast, x, y) || nearMark(x, y, 40) || nearRoad(x, y, 9)) continue;
      n++;
      const s = (wd.kind === "pine" ? 15 : 14) + r() * 5;
      const tr = rng(Math.floor(r() * 1e6));
      stand.push({ y, draw: () => tree(ctx, tr, x, y, s, wd.kind, wd.snow) });
    }
  }
  stand.sort((a, b) => a.y - b.y);
  for (const s of stand) s.draw();

  // The Wall, white across the North from sea to sea.
  {
    const pts = spline(PS([[214, 152], [330, 149], [460, 153], [600, 150], [740, 153], [847, 151]]), 4);
    const p = pathOf(pts);
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    ctx.translate(0, 6);
    ctx.strokeStyle = "#62747f";
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 12;
    ctx.stroke(p);
    ctx.translate(0, -6);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.stroke(p);
    ctx.strokeStyle = "#f6f9f9";
    ctx.lineWidth = 11.5;
    ctx.stroke(p);
    ctx.strokeStyle = "#bccbd5";
    ctx.lineWidth = 3.4;
    ctx.translate(0, 3.2);
    ctx.stroke(p);
    ctx.translate(0, -3.2);
    // Its top, crenellated.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.55;
    for (let i = 4; i < pts.length; i += 4) {
      const [wx, wy] = pts[i]!;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 5.5);
      ctx.lineTo(wx, wy - 2.5);
      ctx.stroke();
    }
    ctx.restore();
    for (const [x] of [[300], [835]] as const) {
      const [tx, ty] = P(x, 151);
      tower(ctx, tx, ty - 2, 0.8);
    }
  }

  // Lesser places.
  for (const m of MARKS) {
    const [x, y] = P(...m.at);
    if (m.name !== "The Eyrie") tower(ctx, x, y + 6, 0.9);
    const o = { size: 23, font: GARAMOND, italic: true, color: "#4d3b29", alpha: 0.92, halo: "rgba(240,230,205,0.75)" };
    ctx.font = `italic 400 23px ${GARAMOND}`;
    const w = ctx.measureText(m.name).width;
    const at: Pt = m.side === "r" ? [x + 12 + w / 2, y - 2] : m.side === "l" ? [x - 12 - w / 2, y - 2] : m.side === "t" ? [x, y - 62] : [x, y + 26];
    words(ctx, m.name, at[0], at[1], o);
  }

  // Names: the realm's regions, faint and set wide; the seas in italic.
  const region = (t: string, x: number, y: number, size: number, gap: number, a = 0.5) => words(ctx, t, x, y, { size, weight: 700, gap, color: "#5b4632", alpha: a });
  region("THE NORTH", 500, 392, 54, 16, 0.42);
  region("THE NECK", 447, 930, 24, 7, 0.55);
  region("RIVERLANDS", 287, 1052, 19, 4, 0.55);
  region("THE VALE", 772, 1176, 28, 8, 0.5);
  region("WESTERLANDS", 285, 1470, 22, 4, 0.55);
  region("IRON ISLANDS", 160, 914, 21, 5, 0.6);
  region("CROWNLANDS", 716, 1336, 20, 4, 0.55);
  region("THE REACH", 352, 1540, 46, 12, 0.42);
  region("STORMLANDS", 650, 1588, 23, 5, 0.5);
  region("DORNE", 448, 2004, 46, 14, 0.45);
  const sea = (t: string, x: number, y: number, size: number, turn = 0, gap = 3) => words(ctx, t, x, y, { size, font: GARAMOND, italic: true, gap, color: "#3e5c67", alpha: 0.72, turn });
  sea("The Sunset Sea", 50, 1560, 34, -Math.PI / 2, 4);
  sea("The Narrow Sea", 952, 1190, 32, Math.PI / 2, 4);
  sea("The Shivering Sea", 960, 600, 30, Math.PI / 2, 3);
  sea("The Summer Sea", 600, 2196, 36, 0, 5);
  sea("The Bite", 770, 874, 27);
  sea("Blackwater Bay", 712, 1422, 17, 0, 1);
  sea("Sea of Dorne", 712, 1912, 22, 0, 2);
  sea("Bay of Ice", 160, 214, 22, 0, 1);

  // The title, on a ribbon across the snows beyond the Wall.
  {
    const x0 = 332;
    const x1 = 668;
    const y0 = 30;
    const y1 = 86;
    const back = (sx: number) =>
      poly([
        [sx, y0 + 14],
        [sx + (sx < 500 ? -54 : 54), y0 + 14],
        [sx + (sx < 500 ? -36 : 36), (y0 + y1) / 2 + 7],
        [sx + (sx < 500 ? -54 : 54), y1 + 14],
        [sx, y1 + 14],
      ]);
    for (const sx of [x0 + 18, x1 - 18]) {
      wash(ctx, back(sx), "#d9c79f", { alpha: 1, edge: 0.5, grainAmt: 0.25, soft: 0, box: all });
      line(ctx, back(sx), INK, 1.5, 0.9);
    }
    const band = new Path2D();
    band.moveTo(x0, y0);
    band.quadraticCurveTo(500, y0 - 14, x1, y0);
    band.lineTo(x1, y1);
    band.quadraticCurveTo(500, y1 - 14, x0, y1);
    band.closePath();
    wash(ctx, band, "#f1e6cb", { alpha: 1, edge: 0.45, grainAmt: 0.22, soft: 0, light: 0.2, box: [x0, y0 - 14, x1 - x0, y1 - y0 + 14] });
    line(ctx, band, INK, 1.8, 0.95);
    words(ctx, "WESTEROS", 500, (y0 + y1) / 2 - 5, { size: 40, weight: 700, gap: 12, color: "#3a2a1d" });
  }

  // A compass rose, out in the Summer Sea.
  compass(ctx, 170, 2150, 80);
  // Ships under sail.
  ship(ctx, 62, 1210, 1, false);
  ship(ctx, 950, 1640, 0.9, true);
  ship(ctx, 830, 2208, 1, true);

  // The border, and the paper darkening toward its edges.
  for (const [x0, y0, x1, y1] of [[0, 0, 70, 0], [W, 0, W - 70, 0], [0, 0, 0, 70], [0, H, 0, H - 70]] as const) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(104,72,38,0.3)");
    g.addColorStop(1, "rgba(104,72,38,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  ctx.strokeStyle = "#3d2e20";
  ctx.lineWidth = 3.2;
  ctx.strokeRect(15, 15, W - 30, H - 30);
  ctx.lineWidth = 1.1;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  for (const [x, y] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]] as const) {
    ctx.fillStyle = "#e9dcbf";
    ctx.fill(poly([[x, y - 9], [x + 9, y], [x, y + 9], [x - 9, y]]));
    ctx.stroke(poly([[x, y - 9], [x + 9, y], [x, y + 9], [x - 9, y]]));
  }
  ctx.restore();
  const pat = grain(ctx);
  if (pat) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function compass(ctx: Ctx, cx: number, cy: number, R: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66);
    ctx.lineTo(Math.cos(a) * R * (i % 4 ? 0.7 : 0.74), Math.sin(a) * R * (i % 4 ? 0.7 : 0.74));
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const len = i % 2 ? R * 0.55 : R;
    const wd = i % 2 ? R * 0.09 : R * 0.13;
    const tip: Pt = [Math.cos(a) * len, Math.sin(a) * len];
    const lft: Pt = [Math.cos(a - Math.PI / 2) * wd, Math.sin(a - Math.PI / 2) * wd];
    const rgt: Pt = [Math.cos(a + Math.PI / 2) * wd, Math.sin(a + Math.PI / 2) * wd];
    ctx.globalAlpha = 1;
    ctx.fillStyle = i % 2 ? "#cdb37a" : "#e2cd96";
    ctx.fill(poly([[0, 0], lft, tip]));
    ctx.fillStyle = i % 2 ? "#6b5236" : "#4a3624";
    ctx.fill(poly([[0, 0], tip, rgt]));
    ctx.lineWidth = 1;
    ctx.stroke(poly([lft, tip, rgt, [0, 0]]));
  }
  ctx.fillStyle = "#c9a85a";
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  words(ctx, "N", cx, cy - R - 16, { size: 26, weight: 700, color: "#3a2a1d" });
}

function ship(ctx: Ctx, x: number, y: number, s: number, flip: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 1.4;
  // The water under her.
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.quadraticCurveTo(-13, 0, 0, 4);
  ctx.quadraticCurveTo(13, 8, 26, 4);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const hull = new Path2D();
  hull.moveTo(-22, -6);
  hull.lineTo(20, -6);
  hull.quadraticCurveTo(18, 2, 10, 3);
  hull.lineTo(-14, 3);
  hull.quadraticCurveTo(-21, 1, -22, -6);
  hull.closePath();
  ctx.fillStyle = "#7a5a3c";
  ctx.fill(hull);
  ctx.stroke(hull);
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.lineTo(-1, -40);
  ctx.stroke();
  const sail = new Path2D();
  sail.moveTo(-15, -36);
  sail.quadraticCurveTo(-1, -40, 13, -36);
  sail.quadraticCurveTo(17, -22, 13, -10);
  sail.quadraticCurveTo(-1, -13, -15, -10);
  sail.quadraticCurveTo(-11, -22, -15, -36);
  sail.closePath();
  ctx.fillStyle = "#f2e8d2";
  ctx.fill(sail);
  ctx.stroke(sail);
  ctx.fillStyle = "#8f2a22";
  ctx.fill(poly([[-1, -40], [9, -43], [-1, -46]]));
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// The marks for the places you know of (each painted in a little canvas of its own)

type IconKind = "castle" | "city" | "cave" | "village" | "inn" | "isle";
const ICONS: Record<StopId, { kind: IconKind; stone: string; flag?: string; flag2?: string; roof?: string }> = {
  castleblack: { kind: "castle", stone: "#555f71", flag: "#1d232e", flag2: "#d3e9f1", roof: "#242e3c" },
  winterfell: { kind: "castle", stone: "#aeaca5", flag: "#ecebe6", flag2: "#6f757d", roof: "#5d6470" },
  crossroads: { kind: "inn", stone: "#e7d8b6" },
  riverrun: { kind: "castle", stone: "#c9a28c", flag: "#3d5f8f", flag2: "#b8231f", roof: "#8f4a3a" },
  whispering: { kind: "cave", stone: "#9b958a" },
  goldroad: { kind: "village", stone: "#cbb895" },
  lannisport: { kind: "city", stone: "#ddc382", flag: "#a3262d", flag2: "#e6c25e", roof: "#a3402d" },
  highgarden: { kind: "castle", stone: "#e8e1cd", flag: "#3f7f45", flag2: "#e8d27a", roof: "#5f8a55" },
  pyke: { kind: "isle", stone: "#7d817f", flag: "#24262a", flag2: "#d6b45a", roof: "#3d4248" },
  vale: { kind: "castle", stone: "#dedcd6", flag: "#6f9fd0", flag2: "#f4f4f2", roof: "#5f7fa8" },
  sunspear: { kind: "castle", stone: "#e0bd7d", flag: "#d46f22", flag2: "#b8231f", roof: "#c27a3a" },
  stormsend: { kind: "castle", stone: "#a3a5a5", flag: "#d8a92a", flag2: "#231b14", roof: "#4c5258" },
  dragonstone: { kind: "isle", stone: "#5b5656", flag: "#1d1a1a", flag2: "#c0261f", roof: "#2c2828" },
  kingsroad: { kind: "cave", stone: "#a3977f" },
  kingslanding: { kind: "city", stone: "#dcbba6", flag: "#a3262d", flag2: "#e6c25e", roof: "#a83a2c" },
};

const DARK = "#2a2018";

function stoneBlock(ctx: Ctx, x: number, y: number, w: number, h: number, col: string, merl = true) {
  const p = rect(x, y, w, h, 0.6);
  wash(ctx, p, col, { alpha: 1, edge: 0.4, grainAmt: 0.18, soft: 0, light: 0.35, box: [x, y, w, h] });
  ctx.save();
  ctx.fillStyle = rgba(shade(col, -0.35), 0.35);
  ctx.fillRect(x + w * 0.62, y, w * 0.38, h);
  ctx.restore();
  if (merl) {
    const n = Math.max(2, Math.round(w / 3.4));
    const mw = w / (n * 2 - 1);
    for (let k = 0; k < n; k++) {
      ctx.fillStyle = col;
      ctx.fillRect(x + k * mw * 2, y - 2.4, mw, 2.6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + k * mw * 2, y - 2.4, mw, 2.6);
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.95;
  ctx.stroke(p);
}

function cone(ctx: Ctx, x: number, y: number, w: number, h: number, col: string) {
  const p = poly([[x - 0.8, y], [x + w / 2, y - h], [x + w + 0.8, y]]);
  ctx.fillStyle = col;
  ctx.fill(p);
  ctx.fillStyle = rgba(shade(col, -0.4), 0.45);
  ctx.fill(poly([[x + w / 2, y - h], [x + w + 0.8, y], [x + w * 0.55, y]]));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.95;
  ctx.stroke(p);
}

function pennant(ctx: Ctx, x: number, y: number, a?: string, b?: string) {
  if (!a) return;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 8);
  ctx.stroke();
  const f = poly([[x, y - 8], [x + 8, y - 6.2], [x, y - 4.2]]);
  ctx.fillStyle = a;
  ctx.fill(f);
  if (b) {
    ctx.fillStyle = b;
    ctx.fill(poly([[x, y - 6.6], [x + 5, y - 6.1], [x, y - 5.5]]));
  }
  ctx.lineWidth = 0.7;
  ctx.stroke(f);
}

function door(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const p = new Path2D();
  p.moveTo(x - w / 2, y);
  p.lineTo(x - w / 2, y - h + w / 2);
  p.quadraticCurveTo(x, y - h - 1, x + w / 2, y - h + w / 2);
  p.lineTo(x + w / 2, y);
  p.closePath();
  ctx.fillStyle = DARK;
  ctx.fill(p);
}

function groundShadow(ctx: Ctx, cx: number, cy: number, rx: number) {
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = "#4a3a26";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintIcon(c: HTMLCanvasElement, id: StopId) {
  const ctx = c.getContext("2d")!;
  ctx.setTransform(c.width / 40, 0, 0, c.width / 40, 0, 0);
  ctx.clearRect(0, 0, 40, 40);
  const ic = ICONS[id];
  const r = rng(id.length * 97 + id.charCodeAt(0));
  const roof = ic.roof ?? "#6b4a35";
  if (ic.kind === "castle") {
    groundShadow(ctx, 20, 35.6, 16);
    stoneBlock(ctx, 15, 9, 10, 26, shade(ic.stone, -0.04));
    pennant(ctx, 20, 6.6, ic.flag, ic.flag2);
    stoneBlock(ctx, 7, 20, 26, 15, ic.stone);
    stoneBlock(ctx, 3.5, 14, 8, 21, shade(ic.stone, 0.05), false);
    stoneBlock(ctx, 28.5, 14, 8, 21, shade(ic.stone, -0.06), false);
    cone(ctx, 3.5, 14, 8, 8, roof);
    cone(ctx, 28.5, 14, 8, 8, roof);
    door(ctx, 20, 35, 6, 8);
    ctx.fillStyle = DARK;
    for (const [x, y] of [[6.8, 20], [31.8, 20], [19.3, 14]] as const) ctx.fillRect(x, y, 1.4, 3.4);
  } else if (ic.kind === "city") {
    groundShadow(ctx, 20, 35.6, 18);
    stoneBlock(ctx, 9, 12, 7, 23, shade(ic.stone, 0.03), false);
    stoneBlock(ctx, 24, 12, 7, 23, shade(ic.stone, -0.05), false);
    cone(ctx, 9, 12, 7, 9, roof);
    cone(ctx, 24, 12, 7, 9, roof);
    stoneBlock(ctx, 16, 7, 8, 28, ic.stone, false);
    cone(ctx, 16, 7, 8, 6, roof);
    pennant(ctx, 20, 1.3 + 8, ic.flag, ic.flag2);
    stoneBlock(ctx, 2.5, 23, 35, 12, shade(ic.stone, -0.02));
    door(ctx, 20, 35, 6, 7.5);
    ctx.fillStyle = "#f3c86a";
    for (const [x, y] of [[11.8, 16], [26.8, 16], [19.3, 12]] as const) ctx.fillRect(x, y, 1.4, 3);
  } else if (ic.kind === "cave") {
    groundShadow(ctx, 20, 36, 17);
    const back = blob(r, 25, 26, 11, 9, 0.16, 9);
    wash(ctx, back, shade(ic.stone, -0.12), { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0, light: 0.3, box: [12, 14, 26, 22] });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.stroke(back);
    const rock = new Path2D();
    rock.moveTo(3, 36);
    rock.bezierCurveTo(3, 24, 9, 15, 19, 15);
    rock.bezierCurveTo(30, 15, 36, 25, 37, 36);
    rock.closePath();
    wash(ctx, rock, ic.stone, { alpha: 1, edge: 0.4, grainAmt: 0.22, soft: 0, light: 0.4, box: [3, 15, 34, 21] });
    ctx.stroke(rock);
    const mouth = new Path2D();
    mouth.moveTo(13, 36);
    mouth.bezierCurveTo(13, 28, 16, 23.5, 20, 23.5);
    mouth.bezierCurveTo(24.5, 23.5, 27, 28, 27.5, 36);
    mouth.closePath();
    ctx.fillStyle = "#1c1612";
    ctx.fill(mouth);
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.6;
    for (const [x0, y0, x1, y1] of [[8, 26, 11, 30], [29, 20, 32, 24], [31, 29, 34, 31]] as const) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (id === "whispering") {
      // Ravens, going in.
      ctx.strokeStyle = "#1f1a18";
      ctx.lineWidth = 1.2;
      for (const [x, y, s] of [[10, 9, 1], [17, 5, 0.8], [27, 9, 0.9]] as const) {
        ctx.beginPath();
        ctx.moveTo(x - 3 * s, y - 1.2 * s);
        ctx.quadraticCurveTo(x - 1.2 * s, y - 1.6 * s, x, y);
        ctx.quadraticCurveTo(x + 1.2 * s, y - 1.6 * s, x + 3 * s, y - 1.2 * s);
        ctx.stroke();
      }
    } else {
      // A lamp burning in the mouth of it.
      const g = ctx.createRadialGradient(21, 31, 0, 21, 31, 7);
      g.addColorStop(0, "rgba(255,206,120,0.9)");
      g.addColorStop(1, "rgba(255,206,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(13, 23, 16, 14);
      ctx.fillStyle = "#ffd88a";
      ctx.fillRect(20.2, 30, 1.6, 2.2);
    }
  } else if (ic.kind === "village") {
    groundShadow(ctx, 20, 36, 17);
    // Smoke, still going up.
    for (let k = 0; k < 5; k++) {
      ctx.globalAlpha = 0.5 - k * 0.07;
      ctx.fillStyle = "#77716c";
      ctx.beginPath();
      ctx.arc(26 + k * 1.6 + Math.sin(k) * 1.2, 15 - k * 3.2, 2.6 + k * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    stoneBlock(ctx, 4, 24, 13, 11, ic.stone, false);
    const roofL = poly([[2.6, 24.4], [10.5, 17], [18.4, 24.4]]);
    ctx.fillStyle = "#3a302a";
    ctx.fill(roofL);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.stroke(roofL);
    stoneBlock(ctx, 20, 22, 15, 13, shade(ic.stone, -0.05), false);
    // The roof fallen in, charred beams, and fire in it yet.
    ctx.strokeStyle = "#2b231d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(19.5, 22.5);
    ctx.lineTo(25, 17);
    ctx.moveTo(35.5, 22.5);
    ctx.lineTo(31, 18.5);
    ctx.moveTo(23, 22.5);
    ctx.lineTo(30, 19.5);
    ctx.stroke();
    for (const [fx, fh, col] of [[24, 7, "#e0742c"], [28, 9, "#e98a2f"], [31.5, 6, "#d9622a"], [27, 5, "#f3c14e"]] as const) {
      const f = new Path2D();
      f.moveTo(fx - 2.4, 22.6);
      f.quadraticCurveTo(fx - 1.8, 22.6 - fh * 0.6, fx, 22.6 - fh);
      f.quadraticCurveTo(fx + 1.8, 22.6 - fh * 0.6, fx + 2.4, 22.6);
      f.closePath();
      ctx.fillStyle = col;
      ctx.fill(f);
    }
    door(ctx, 10.5, 35, 3.6, 5.5);
    door(ctx, 27.5, 35, 4, 6);
  } else if (ic.kind === "inn") {
    groundShadow(ctx, 20, 36, 18);
    // Smoke from the chimney.
    for (let k = 0; k < 4; k++) {
      ctx.globalAlpha = 0.42 - k * 0.08;
      ctx.fillStyle = "#8c8781";
      ctx.beginPath();
      ctx.arc(29.5 + k * 1.4, 7 - k * 2.4, 1.8 + k * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const walls = rect(8, 19, 28, 16, 0.5);
    wash(ctx, walls, ic.stone, { alpha: 1, edge: 0.4, grainAmt: 0.18, soft: 0, light: 0.3, box: [8, 19, 28, 16] });
    ctx.strokeStyle = "#5b3e2a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const x of [8.6, 17, 27, 35.4]) {
      ctx.moveTo(x, 19);
      ctx.lineTo(x, 35);
    }
    ctx.moveTo(8, 26.5);
    ctx.lineTo(36, 26.5);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.stroke(walls);
    ctx.fillStyle = "#7a5040";
    ctx.fillRect(28, 8, 3, 8);
    ctx.strokeRect(28, 8, 3, 8);
    const rf = poly([[5.8, 19.6], [22, 9], [38.2, 19.6]]);
    ctx.fillStyle = "#83503a";
    ctx.fill(rf);
    ctx.fillStyle = rgba("#4a2a1c", 0.4);
    ctx.fill(poly([[22, 9], [38.2, 19.6], [23, 19.6]]));
    ctx.stroke(rf);
    ctx.fillStyle = "#f3c86a";
    ctx.fillRect(11, 21.5, 3.6, 3.4);
    ctx.fillRect(29.5, 21.5, 3.6, 3.4);
    ctx.fillRect(11, 28.5, 3.6, 3.4);
    door(ctx, 22, 35, 5, 7.5);
    // The sign on its post.
    ctx.strokeStyle = "#4a3324";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3, 36);
    ctx.lineTo(3, 16);
    ctx.lineTo(8.5, 16);
    ctx.stroke();
    ctx.fillStyle = "#b07a42";
    ctx.fillRect(3.8, 17.6, 5.8, 4.6);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(3.8, 17.6, 5.8, 4.6);
  } else {
    // An island castle: a rock out of the sea, with towers on it.
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = "#f4f6f2";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(20, 34.5, 17, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const rock = new Path2D();
    rock.moveTo(4, 35);
    rock.bezierCurveTo(5, 27, 9, 24, 14, 24);
    rock.lineTo(27, 23);
    rock.bezierCurveTo(32, 23, 35, 28, 36, 35);
    rock.closePath();
    wash(ctx, rock, id === "dragonstone" ? "#4a4545" : "#6b6863", { alpha: 1, edge: 0.4, grainAmt: 0.2, soft: 0, light: 0.3, box: [4, 23, 32, 12] });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.stroke(rock);
    if (id === "dragonstone") {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#6a6461";
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(31 + k * 1.5, 12 - k * 3, 1.8 + k * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    stoneBlock(ctx, 10, 13, 7, 12, shade(ic.stone, 0.04), false);
    cone(ctx, 10, 13, 7, 7, roof);
    stoneBlock(ctx, 21, 9, 8, 15, ic.stone, true);
    pennant(ctx, 25, 6.6, ic.flag, ic.flag2);
    if (id === "pyke") {
      ctx.strokeStyle = "#3b2d22";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(17, 17);
      ctx.quadraticCurveTo(19, 18.4, 21, 17);
      ctx.stroke();
    }
    ctx.fillStyle = "#f3c86a";
    ctx.fillRect(12.8, 17, 1.4, 2.6);
    ctx.fillRect(24.3, 14, 1.4, 2.6);
  }
}

// ---------------------------------------------------------------------------------------------
// The sheet over everything: the map, its marks, and the card

const STYLE = `
.tbm { position: fixed; inset: 0; z-index: 26; display: flex; flex-direction: column; color: #f1e8d4; font-family: "EB Garamond", Georgia, serif;
  background: radial-gradient(ellipse at 50% 38%, #2b221a, #110d0a 78%); opacity: 0; transition: opacity .25s ease-out; -webkit-user-select: none; user-select: none; }
.tbm.on { opacity: 1; }
.tbm button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; padding: 0; -webkit-tap-highlight-color: transparent; }
.tbm-head { flex: none; display: flex; align-items: center; gap: 12px; padding: calc(9px + env(safe-area-inset-top, 0px)) 12px 9px; position: relative; z-index: 2;
  background: linear-gradient(180deg, rgba(18,13,10,.97), rgba(22,16,12,.9)); border-bottom: 1px solid rgba(201,168,90,.32); box-shadow: 0 4px 16px rgba(0,0,0,.45); }
.tbm-tt { flex: 1; min-width: 0; }
.tbm-t { font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 15px; letter-spacing: .12em; color: #fbf3df; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tbm-s { font-style: italic; font-size: 14.5px; color: #e2c77e; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tbm-x { flex: none; width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; background: rgba(255,255,255,.06); border: 1px solid rgba(201,168,90,.4) !important; }
.tbm-x svg { width: 18px; height: 18px; }
.tbm-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
.tbm-map { position: relative; margin: 0 auto; background: #e6d8b9; box-shadow: 0 14px 44px rgba(0,0,0,.6); }
.tbm-paint { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.tbm-stop { position: absolute; width: 44px; height: 44px; margin: -26px 0 0 -22px; display: grid; place-items: center; touch-action: pan-y; }
.tbm-stop:focus { outline: none; }
.tbm-stop:focus-visible .tbm-ic { outline: 2px solid #c9a85a; outline-offset: 2px; border-radius: 6px; }
.tbm-ic { width: 32px; height: 32px; display: block; filter: drop-shadow(0 1.5px 1.5px rgba(40,25,10,.45)); transition: transform .15s ease-out; }
.tbm-stop:active .tbm-ic, .tbm-stop.sel .tbm-ic { transform: scale(1.16); }
.tbm-lab { position: absolute; white-space: nowrap; font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 11px; letter-spacing: .04em; color: #33251a; line-height: 1;
  text-shadow: 0 0 2px #f4ead2, 0 0 3px #f4ead2, 0 0 5px #f4ead2, 0 0 8px rgba(244,234,210,.9); }
.tbm-lab.r { left: 37px; top: 50%; transform: translateY(-50%); }
.tbm-lab.l { right: 37px; top: 50%; transform: translateY(-50%); }
.tbm-lab.b { top: 41px; left: 50%; transform: translateX(-50%); }
.tbm-lab.t { bottom: 41px; left: 50%; transform: translateX(-50%); }
.tbm-here .tbm-lab { color: #7a1f17; }
.tbm-ring { position: absolute; left: 50%; top: 50%; width: 42px; height: 42px; margin: -21px 0 0 -21px; border-radius: 50%; pointer-events: none; }
.tbm-ring.a { border: 2px solid rgba(201,150,50,.95); box-shadow: 0 0 10px rgba(226,190,110,.8); animation: tbm-pulse 1.9s ease-out infinite; }
.tbm-ring.b { border: 1.5px solid rgba(160,110,30,.85); background: radial-gradient(circle, rgba(255,236,180,.55), rgba(255,236,180,0) 70%); }
.tbm-stop.sel .tbm-ring.b, .tbm-stop.sel:not(.tbm-here) .tbm-ring.s { display: block; }
.tbm-ring.s { display: none; border: 2px solid rgba(122,31,23,.75); background: radial-gradient(circle, rgba(255,240,200,.6), rgba(255,240,200,0) 72%); }
@keyframes tbm-pulse { 0% { transform: scale(.72); opacity: .95; } 100% { transform: scale(1.65); opacity: 0; } }
.tbm-seal { position: absolute; right: 1px; top: 0; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; font-size: 10px; font-weight: 700; color: #3b2510; line-height: 1;
  background: radial-gradient(circle at 35% 30%, #f9e6a8, #c99a3c 62%, #8a6420); box-shadow: 0 1px 2px rgba(0,0,0,.5), inset 0 0 0 1px rgba(90,60,20,.5); }
.tbm-card { position: fixed; left: 10px; right: 10px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); max-width: 520px; margin: 0 auto; z-index: 3;
  transform: translateY(calc(100% + 30px)); transition: transform .24s ease-out; }
.tbm-card.on { transform: none; }
.tbm-paper { position: relative; background: linear-gradient(180deg, #f6eedc, #ece0c6); color: #2f2620; border-radius: 14px; padding: 16px 18px 14px;
  box-shadow: 0 14px 40px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.5), 0 0 0 1px rgba(120,90,50,.45); }
.tbm-paper::before { content: ""; position: absolute; inset: 5px; border: 1px solid rgba(150,115,60,.28); border-radius: 10px; pointer-events: none; }
.tbm-cn { font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 19px; letter-spacing: .06em; color: #33251a; padding-right: 64px; }
.tbm-cr { font-style: italic; font-size: 15.5px; color: #7b6a58; margin-top: 1px; }
.tbm-cnote { font-size: 17.5px; line-height: 1.36; margin-top: 8px; }
.tbm-cd { display: flex; align-items: center; gap: 7px; margin-top: 10px; font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 13px; letter-spacing: .06em; color: #6a4a2a; }
.tbm-cd svg { width: 18px; height: 18px; flex: none; }
.tbm-won { position: absolute; right: 16px; top: 16px; font-family: Cinzel, Georgia, serif; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; color: #5a3a12; text-transform: uppercase;
  padding: 4px 8px; border-radius: 999px; background: radial-gradient(circle at 35% 30%, #f9e6a8, #d8b056); box-shadow: inset 0 0 0 1px rgba(110,75,20,.5); }
.tbm-cb { display: flex; gap: 10px; margin-top: 14px; }
.tbm-btn { flex: 1; font-family: Cinzel, Georgia, serif !important; font-weight: 700; letter-spacing: .06em; font-size: 14px !important; padding: 12px 16px !important; border-radius: 10px;
  background: linear-gradient(180deg, #3a2d22, #241b14) !important; color: #fbf3df !important; border: 1px solid rgba(201,168,90,.75) !important; box-shadow: 0 4px 12px rgba(0,0,0,.3); }
.tbm-btn.light { background: rgba(255,255,255,.6) !important; color: #2f2620 !important; border-color: rgba(140,105,55,.5) !important; box-shadow: none; }
.tbm-btn:active { transform: translateY(1px); }
@media (prefers-reduced-motion: reduce) {
  .tbm, .tbm-card, .tbm-ic { transition: none; }
  .tbm-ring.a { animation: none; transform: scale(1.12); opacity: .7; }
}
`;

function injectStyle() {
  if (document.getElementById("tb-travel")) return;
  const s = document.createElement("style");
  s.id = "tb-travel";
  s.textContent = STYLE;
  document.head.appendChild(s);
}

const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="#e9dcc0" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_RIDE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5C4.6 6.4 4 9.8 4.9 13.1 5.9 16.9 8.7 19.5 12 19.5s6.1-2.6 7.1-6.4c.9-3.3.3-6.7-1.6-9.6"/><path d="M9.5 4.5c-1.2 2.3-1.5 4.8-.9 7.3M14.5 4.5c1.2 2.3 1.5 4.8.9 7.3" opacity=".55"/></svg>';
const ICON_SAIL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 15.5h17l-2.8 4.5H6.3z" fill="currentColor" fill-opacity=".25"/><path d="M12 3v12.5"/><path d="M12 4.5c3 2.6 4.6 5.6 5 9H12"/><path d="M12 6.5c-2.4 2-3.7 4.4-4.2 7H12"/></svg>';

/** The painted sheet, kept: painting it again only when the size it's shown at changes. */
let painted: { key: string; canvas: HTMLCanvasElement; fonts: boolean } | null = null;
const icons = new Map<string, HTMLCanvasElement>();
let closeOpen: (() => void) | null = null;

function fontsReady(): boolean {
  try {
    return document.fonts.check('700 20px "Cinzel"') && document.fonts.check('italic 400 20px "EB Garamond"');
  } catch {
    return false;
  }
}
async function waitFonts(ms: number) {
  if (!document.fonts || fontsReady()) return;
  await Promise.race([
    Promise.all([document.fonts.load('700 20px "Cinzel"'), document.fonts.load('italic 400 20px "EB Garamond"')]).catch(() => undefined),
    new Promise((res) => setTimeout(res, ms)),
  ]);
}

function iconFor(id: StopId, px: number): HTMLCanvasElement {
  const key = `${id}:${px}`;
  let src = icons.get(key);
  if (!src) {
    src = document.createElement("canvas");
    src.width = src.height = px;
    paintIcon(src, id);
    icons.set(key, src);
  }
  const c = document.createElement("canvas");
  c.width = c.height = px;
  c.className = "tbm-ic";
  c.getContext("2d")!.drawImage(src, 0, 0);
  return c;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/**
 * Opens the map over everything in `root`. Resolves with the place you chose to go to, or null
 * if you closed it. `stops` are the places you know of: only those are marked (and where you are).
 */
export function openMap(root: HTMLElement, o: { stops: readonly Stop[]; here: StopId; title?: string }): Promise<StopId | null> {
  injectStyle();
  closeOpen?.();
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const known = new Map<StopId, Stop>();
  for (const s of o.stops) if (AT[s.id]) known.set(s.id, s);
  if (!known.has(o.here)) known.set(o.here, { id: o.here, ...KNOWN[o.here] });
  const here = known.get(o.here)!;

  const box = el("div", "tbm");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Map of Westeros");
  const head = el("div", "tbm-head");
  const tt = el("div", "tbm-tt");
  const title = el("div", "tbm-t");
  title.textContent = o.title ?? "The Realm";
  const sub = el("div", "tbm-s");
  sub.textContent = `You are at ${here.name.replace(/^The /, "the ")}.`;
  tt.append(title, sub);
  const x = el("button", "tbm-x", ICON_X);
  x.setAttribute("aria-label", "Close the map");
  head.append(tt, x);
  const scroll = el("div", "tbm-scroll");
  const map = el("div", "tbm-map");
  scroll.append(map);
  const card = el("div", "tbm-card");
  card.setAttribute("aria-live", "polite");
  box.append(head, scroll, card);
  root.appendChild(box);

  // The marks, lowest on the map last (so they sit over the ones above them).
  const order = [...known.values()].sort((a, b) => AT[a.id][1] - AT[b.id][1]);
  const buttons = new Map<StopId, HTMLButtonElement>();
  for (const s of order) {
    const b = el("button", `tbm-stop${s.id === o.here ? " tbm-here" : ""}`);
    b.dataset.id = s.id;
    const isHere = s.id === o.here;
    b.setAttribute("aria-label", `${s.name}, ${s.region}${s.done ? (s.id === "castleblack" ? ", Wall defended" : ", sigil won") : ""}${isHere ? ", you are here" : ""}`);
    if (isHere) b.append(el("span", "tbm-ring a"), el("span", "tbm-ring b"));
    else b.append(el("span", "tbm-ring s"));
    b.append(iconFor(s.id, Math.round(32 * dpr)));
    if (s.done) b.append(el("span", "tbm-seal", "&#10003;"));
    const lab = el("span", `tbm-lab ${SIDE[s.id]}`);
    lab.textContent = s.name.replace(/^The /, "");
    b.append(lab);
    map.append(b);
    buttons.set(s.id, b);
  }

  let cssW = 0;
  let cssH = 0;
  let paintCanvas: HTMLCanvasElement | null = null;
  const layout = (first: boolean) => {
    const vw = window.innerWidth;
    const avail = Math.max(200, window.innerHeight - head.offsetHeight);
    // A phone held upright: the map fits the width, and scrolls. Anything wider: it fits the
    // height, but never comes out narrower than a phone would show it.
    cssW = vw / avail < 0.62 ? vw : Math.min(vw, Math.max(Math.min(vw, 390), (avail - 16) / RATIO));
    cssW = Math.floor(cssW);
    cssH = Math.round(cssW * RATIO);
    map.style.width = `${cssW}px`;
    map.style.height = `${cssH}px`;
    for (const [id, b] of buttons) {
      b.style.left = `${(AT[id][0] / W) * cssW}px`;
      b.style.top = `${(AT[id][1] / H) * cssH}px`;
    }
    // A name that would run off the edge of the map goes on the other side of its mark.
    const edge = map.getBoundingClientRect();
    for (const [id, b] of buttons) {
      const lab = b.querySelector<HTMLElement>(".tbm-lab");
      if (!lab) continue;
      lab.className = `tbm-lab ${SIDE[id]}`;
      const r = lab.getBoundingClientRect();
      if (r.right > edge.right - 4) lab.className = "tbm-lab l";
      else if (r.left < edge.left + 4) lab.className = "tbm-lab r";
    }
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(pxW * RATIO);
    const key = `${pxW}x${pxH}`;
    const draw = () => {
      if (!painted || painted.key !== key || (!painted.fonts && fontsReady())) {
        const c = document.createElement("canvas");
        c.width = pxW;
        c.height = pxH;
        c.className = "tbm-paint";
        paintMap(c);
        painted = { key, canvas: c, fonts: fontsReady() };
      }
      if (paintCanvas !== painted.canvas) {
        paintCanvas?.remove();
        paintCanvas = painted.canvas;
        map.prepend(paintCanvas);
      }
    };
    if (painted && painted.key === key && (painted.fonts || !fontsReady())) draw();
    else requestAnimationFrame(() => void waitFonts(900).then(() => box.isConnected && draw()));
    if (first) {
      const hy = (AT[o.here][1] / H) * cssH;
      scroll.scrollTop = clamp(hy - scroll.clientHeight * 0.42, 0, Math.max(0, cssH - scroll.clientHeight));
    }
  };

  return new Promise<StopId | null>((resolve) => {
    let done = false;
    let sel: StopId | null = null;
    const finish = (v: StopId | null) => {
      if (done) return;
      done = true;
      closeOpen = null;
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onResize);
      box.classList.remove("on");
      setTimeout(() => box.remove(), 260);
      resolve(v);
    };
    closeOpen = () => finish(null);
    const hideCard = () => {
      card.classList.remove("on");
      if (sel) buttons.get(sel)?.classList.remove("sel");
      sel = null;
    };
    const showCard = (s: Stop) => {
      if (sel) buttons.get(sel)?.classList.remove("sel");
      sel = s.id;
      buttons.get(s.id)?.classList.add("sel");
      card.innerHTML = "";
      const paper = el("div", "tbm-paper");
      const n = el("div", "tbm-cn");
      n.textContent = s.name;
      const rg = el("div", "tbm-cr");
      rg.textContent = s.region;
      paper.append(n, rg);
      if (s.done) paper.append(el("div", "tbm-won", s.id === "castleblack" ? "Wall defended" : "Sigil won"));
      const isHere = s.id === o.here;
      const note = el("div", "tbm-cnote");
      note.textContent = isHere ? "You are here." : (s.note ?? "");
      if (note.textContent) paper.append(note);
      const btns = el("div", "tbm-cb");
      if (isHere) {
        const stay = el("button", "tbm-btn", "Stay here");
        stay.addEventListener("click", () => finish(null));
        btns.append(stay);
      } else {
        const d = days(o.here, s.id);
        const bySea = BY_SEA.includes(s.id) || BY_SEA.includes(o.here);
        const line_ = el("div", "tbm-cd", bySea ? ICON_SAIL : ICON_RIDE);
        line_.append(document.createTextNode(bySea ? `${d} ${d === 1 ? "day" : "days"} by ship` : `${d} ${d === 1 ? "day's" : "days'"} ride`));
        paper.append(line_);
        const go = el("button", "tbm-btn");
        go.textContent = bySea ? "Sail" : "Ride";
        go.addEventListener("click", () => finish(s.id));
        const no = el("button", "tbm-btn light");
        no.textContent = "Not now";
        no.addEventListener("click", hideCard);
        btns.append(go, no);
      }
      paper.append(btns);
      card.append(paper);
      requestAnimationFrame(() => card.classList.add("on"));
    };
    for (const [id, b] of buttons) b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (sel === id) return hideCard();
      showCard(known.get(id)!);
    });
    map.addEventListener("click", hideCard);
    x.addEventListener("click", () => finish(null));
    // The map is the only thing listening while it's open (the world waits).
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        if (sel) hideCard();
        else finish(null);
      }
    };
    let resizing = 0;
    const onResize = () => {
      clearTimeout(resizing);
      resizing = window.setTimeout(() => layout(false), 120);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onResize);
    for (const ev of ["pointerdown", "pointerup", "touchstart", "touchend", "wheel"] as const) box.addEventListener(ev, (e) => e.stopPropagation());
    layout(true);
    requestAnimationFrame(() => box.classList.add("on"));
  });
}
