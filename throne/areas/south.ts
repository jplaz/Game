/*
 * The south and the east of the realm: Highgarden's walled gardens in the Reach, the Bloody
 * Gate at the foot of the Mountains of the Moon, the Water Gardens at Sunspear, Storm's End over
 * Shipbreaker Bay (and the round hall inside it), and Dragonstone on its black rock in
 * Blackwater Bay, with a dragon asleep in the yard.
 */
import { terrainBuilder, type TerrainBuilder } from "../../bloom/content/areas/types";
import type { Look } from "../../bloom/art/character";
import { fountainSprite, POTTING_TABLE } from "../../bloom/art/structures";
import { scenerySprite, type SceneryKind } from "../../bloom/art/scenery";
import { chair } from "../../bloom/art/furnish";
import { P } from "../../bloom/art/palette";
import { between, hash, pick, rng } from "../../bloom/engine/core";
import { blob, curve, ellipse, leaf, line, petal, rect, shadow, wash } from "../../bloom/engine/paint";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { GARB, HELM, bearing, type Colors } from "../art/garb";
import { CART, DUMMY, HAY, KING_STATUE, SACKS, SIGNPOST, STONE_BENCH, WEAPON_RACK, WELL, WOODPILE, barrels, crates } from "../art/props";
import { DRAGON, DRAGON_SMOKE, cog, keepFront, pavilion, stoneGate } from "../art/realm";
import type { Person, Piece, Place, Tree } from "../place";
import { T, banner, brazier, court, courtWays, lordsHall, put, rock, stand, tiles, towerAt, wallRun } from "./kit";

// ---------------------------------------------------------------------------------------------
// The houses' colors

export const TYRELL: Colors = { field: "#3f7f45", charge: "#e8d27a", sigil: "rose" };
export const TARLY: Colors = { field: "#2f5d34", charge: "#c0392b", sigil: "none" };
export const ARRYN: Colors = { field: "#7fa7d6", charge: "#f4f4f0", sigil: "falcon" };
export const ROYCE: Colors = { field: "#8a6a3a", charge: "#2c2620", sigil: "none" };
export const MARTELL: Colors = { field: "#d46f22", charge: "#b8231f", sigil: "sun" };
export const BARATHEON: Colors = { field: "#d8a92a", charge: "#231b14", sigil: "stag" };
export const TARTH: Colors = { field: "#3f6fb0", charge: "#e8a1b0", sigil: "sun" };
export const TARGARYEN: Colors = { field: "#1d1a1a", charge: "#b3261e", sigil: "dragon" };
const QUEENSGUARD: Colors = { field: "#f1efe9", charge: "#c9c5bb", sigil: "none" };

// ---------------------------------------------------------------------------------------------
// Who's who (as they look)

export const SOUTH_LOOKS = {
  // The Reach
  tarly: bearing({ skin: 1, hair: 3, style: 14, beard: 1, build: 1, outfit: GARB.plate, tint: "#4f5a46", hat: 0, dress: 0, cloak: "#2f5d34" }, TARLY),
  dickon: bearing({ skin: 1, hair: 1, style: 12, beard: 0, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#2f5d34" }, TARLY),
  olenna: { skin: 0, hair: 5, style: 0, outfit: GARB.gown, tint: "#4f7a4a", hat: HELM.wimple, dress: 0, cloak: "#3d5f3a" } as Look,
  margaery: { skin: 1, hair: 1, style: 7, outfit: GARB.gown, tint: "#6aa05e", hat: 6, dress: 0 } as Look,
  gardener: { skin: 2, hair: 1, style: 9, beard: 2, build: 1, outfit: GARB.tunic, tint: "#8a7a52", hat: 1, dress: 0 } as Look,
  singer: { skin: 1, hair: 6, style: 16, beard: 4, build: 1, outfit: GARB.doublet, tint: "#7a4a8a", hat: 7, dress: 0 } as Look,
  tyrellGuard: bearing({ skin: 2, hair: 1, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#3f7f45" }, TYRELL),
  // The Vale
  royce: bearing({ skin: 1, hair: 5, style: 13, beard: 3, build: 1, outfit: GARB.plate, tint: "#a07a42", hat: 0, dress: 0, cloak: "#5a4a30" }, ROYCE),
  corbray: bearing({ skin: 1, hair: 3, style: 11, beard: 1, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#3d4e7a" }, ARRYN),
  valeKnight: bearing({ skin: 2, hair: 2, style: 13, beard: 2, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#7fa7d6" }, ARRYN),
  clansman: { skin: 3, hair: 3, style: 12, beard: 3, build: 1, outfit: GARB.furs, hat: 0, dress: 0, cloak: "#4a4038" } as Look,
  // Dorne
  oberyn: bearing({ skin: 3, hair: 3, style: 11, beard: 2, build: 1, outfit: GARB.leathers, tint: "#c8802a", hat: 0, dress: 0 }, MARTELL),
  ellaria: { skin: 3, hair: 3, style: 7, outfit: GARB.gown, tint: "#c0582a", hat: 0, dress: 0 } as Look,
  obara: { skin: 4, hair: 3, style: 8, outfit: GARB.leathers, tint: "#8a5a32", hat: 0, dress: 0 } as Look,
  doran: { skin: 3, hair: 5, style: 9, beard: 2, build: 1, outfit: GARB.doublet, tint: "#d9a040", hat: 0, dress: 0 } as Look,
  hotah: { skin: 6, hair: 5, style: 13, beard: 0, build: 1, outfit: GARB.mail, hat: 0, dress: 0 } as Look,
  dornishGuard: bearing({ skin: 4, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.leathers, tint: "#b5652a", hat: HELM.halfhelm, dress: 0 }, MARTELL),
  // The Stormlands
  stannis: bearing({ skin: 1, hair: 3, style: 13, beard: 2, build: 1, outfit: GARB.plate, tint: "#3a3a3a", hat: 0, dress: 0, cloak: "#2a2420" }, BARATHEON),
  davos: { skin: 2, hair: 1, style: 9, beard: 2, build: 1, outfit: GARB.tunic, tint: "#5a5a52", hat: 0, dress: 0, cloak: "#4a4a44" } as Look,
  cressen: { skin: 1, hair: 5, style: 14, beard: 3, build: 1, outfit: GARB.maester, hat: 0, dress: 0 } as Look,
  brienne: bearing({ skin: 1, hair: 6, style: 10, build: 0, outfit: GARB.plate, tint: "#4a6a9a", hat: 0, dress: 0, cloak: "#3f6fb0" }, TARTH),
  melisandre: { skin: 0, hair: 0, hairTint: "#a8281e", style: 1, outfit: GARB.gown, tint: "#9a1f1a", hat: 0, dress: 0 } as Look,
  penrose: bearing({ skin: 1, hair: 5, style: 11, beard: 2, build: 1, outfit: GARB.mail, hat: 0, dress: 0, cloak: "#4a3a28" }, BARATHEON),
  stormGuard: bearing({ skin: 2, hair: 3, style: 13, beard: 3, build: 1, outfit: GARB.mail, hat: HELM.halfhelm, dress: 0, cloak: "#a8842a" }, BARATHEON),
  // Dragonstone
  daenerys: { skin: 0, hair: 5, hairTint: "#efe6d6", style: 3, outfit: GARB.gown, tint: "#3b3f5c", hat: 0, dress: 0, cloak: "#2b2a36" } as Look,
  barristan: bearing({ skin: 1, hair: 5, hairTint: "#e9e4da", style: 9, beard: 2, build: 1, outfit: GARB.plate, tint: "#e2ded4", hat: 0, dress: 0, cloak: "#f1efe9" }, QUEENSGUARD),
  missandei: { skin: 6, hair: 3, style: 4, outfit: GARB.gown, tint: "#d9c07a", hat: 0, dress: 0 } as Look,
  rakharo: { skin: 3, hair: 3, style: 3, beard: 4, build: 1, outfit: GARB.leathers, tint: "#6a4a2a", hat: 0, dress: 0 } as Look,
  unsullied: { skin: 4, hair: 3, style: 14, beard: 0, build: 1, outfit: GARB.leathers, tint: "#3a3530", hat: HELM.halfhelm, dress: 0 } as Look,
  fisher: { skin: 2, hair: 5, style: 9, beard: 3, build: 1, outfit: GARB.tunic, tint: "#52606a", hat: HELM.hood, dress: 0 } as Look,
};
const L = SOUTH_LOOKS;

// ---------------------------------------------------------------------------------------------
// Things to put about

type At = readonly (readonly [number, number])[];
const plant = (kind: SceneryKind, look?: string) => (id: string, tx: number, ty: number, seed = 1): Piece => put(id, scenerySprite(kind, seed), tx, ty, look ? { look } : {});
const boxball = plant("boxball", "Box, clipped into a ball so round it might have been turned on a lathe.");
const urn = plant("urn", "A stone urn spilling over with trailing flowers. Somebody waters it twice a day, and somebody else checks.");
const fern = plant("fern");
const foxglove = plant("foxglove", "Foxgloves. Pretty, and poisonous, and nobody in the Reach thinks that's a contradiction.");
/** Wildflowers to stand among (they don't stop anybody). */
const flowers = (id: string, tx: number, ty: number, seed = 1): Piece => put(id, scenerySprite("wildflowers", seed), tx, ty, { tiles: [] });
const grove = (kind: Tree["kind"], at: At, key: string): Tree[] => at.map(([tx, ty], i) => ({ id: `${key}-${i}`, kind, tx, ty }));
/** A seat for someone to sit on: its anchor at theirs, standing on the tiles it blocks. */
const seatFor = (id: string, sprite: SpriteDef, at: readonly [number, number], block: At, look?: string): Piece => ({ id, sprite, x: (at[0] + 0.5) * T, y: (at[1] + 0.5) * T - 1, tiles: block, ...(look ? { look } : {}) });
/** A fountain (Bloom's), its basin over these tiles. */
const fountain = (id: string, cx: number, foot: number, block: At, look: string): Piece => ({ id, sprite: fountainSprite(true), x: cx * T, y: foot * T, tiles: block, look });
/** A court's keep and gate flying these colors (the stone's own house flies by default). */
const flying = (c: { pieces: Piece[] }, id: string, stone: "granite", seed: number, colors: Colors): Piece[] =>
  c.pieces.map((p) => (p.id === `${id}-keep` ? { ...p, sprite: keepFront(stone, seed, colors) } : p.id === `${id}-gate` ? { ...p, sprite: stoneGate(stone, colors) } : p));

/** Every tile whose middle is within `width / 2` of the line (as the terrain's own stroke has it). */
function along(pts: At, width: number, cols: number, rows: number): [number, number][] {
  const out: [number, number][] = [];
  const r2 = (width / 2) ** 2;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i]!;
        const [bx, by] = pts[i + 1]!;
        const dx = bx - ax;
        const dy = by - ay;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
        if ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2 <= r2) {
          out.push([x, y]);
          break;
        }
      }
    }
  return out;
}

// Roses (and Dorne's flowers): one bush to a bed tile, so the beds are full and nobody walks through them.

const BLOOMS = {
  red: ["#b8323a", "#cf474d", "#9c2530"],
  pink: ["#e48ba0", "#f2adbd", "#d0728a"],
  white: ["#f6f1e7", "#fffaf0", "#e8dfcf"],
  gold: ["#eac35a", "#f4d980", "#d8a83c"],
  flame: ["#e8823a", "#d9542e", "#f2a35a"],
} as const;
type Bloom = keyof typeof BLOOMS;
const BLOOM_LOOK: Record<Bloom, string> = {
  red: "Red roses, heavy-headed and smelling of summer. There is no summer in the North that smells like this.",
  pink: "Pink roses, the color of the inside of a shell. A bee is working its way through them very methodically.",
  white: "White roses. Not one brown petal among them. Somebody here deadheads them every morning.",
  gold: "Golden roses, the Tyrell rose itself. They look like they were hammered out of the sun.",
  flame: "Dornish flowers, orange and scarlet, the colors of the Martell sun. They like the heat. They are the only ones.",
};

function roseBush(seed: number, bloom: Bloom): SpriteDef {
  const v = seed % 4;
  return {
    key: `tb-rosebush-${bloom}-${v}`,
    w: 56,
    h: 54,
    ax: 28,
    ay: 47,
    draw: (ctx) => {
      const r = rng(hash(v, bloom.length, 4177));
      shadow(ctx, 28, 47, 21, 5, 0.26);
      wash(ctx, blob(r, 28, 31, 21, 16, 0.12, 11), P.leafDeep, { alpha: 0.98, edge: 0.3, soft: 1.2, light: 0.45, grainAmt: 0.25, box: [5, 13, 46, 38] });
      for (let i = 0; i < 52; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 18;
        const x = 28 + Math.cos(a) * d;
        const y = 31 + Math.sin(a) * d * 0.78;
        wash(ctx, leaf(x, y, 3.4, 1.5, r() * 6.28), y < 29 && x < 30 ? pick(r, ["#7da866", "#8db674"]) : pick(r, [P.leafDark, "#456b40", P.leafDeep]), { alpha: 0.85, edge: 0.2, soft: 0, grainAmt: 0 });
      }
      const cols = BLOOMS[bloom];
      for (let i = 0; i < 9; i++) {
        const fx = 28 + between(r, -16, 16);
        const fy = between(r, 17, 39);
        const c = pick(r, cols);
        const s = between(r, 2.6, 3.6);
        for (let k = 0; k < 6; k++) wash(ctx, petal(fx, fy, s, s * 0.72, (k / 6) * Math.PI * 2 + r() * 0.4, 0.3), c, { alpha: 0.97, edge: 0.4, soft: 0 });
        wash(ctx, ellipse(fx, fy, s * 0.42, s * 0.38), c, { alpha: 1, edge: 0.8, soft: 0 });
      }
    },
  };
}

/** A bed of roses: the ground dug, and a bush on every tile of it. */
function roses(b: TerrainBuilder, id: string, x: number, y: number, w: number, h: number, bloom: Bloom): Piece[] {
  b.rect(x, y, w, h, "s");
  const out: Piece[] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push(put(`${id}-${i}-${j}`, roseBush(x * 7 + i * 3 + j * 5 + y, bloom), x + i, y + j - 0.08, { tiles: [[x + i, y + j]], look: BLOOM_LOOK[bloom] }));
  return out;
}

/** The leaves of a great gate, shut and barred, to stand in its arch. */
const SHUT_GATE: SpriteDef = {
  key: "tb-gate-shut",
  w: 98,
  h: 184,
  ax: 49,
  ay: 180,
  draw: (ctx) => {
    const arch = new Path2D();
    arch.moveTo(2, 180);
    arch.lineTo(2, 49);
    arch.arc(49, 49, 47, Math.PI, 0);
    arch.lineTo(96, 180);
    arch.closePath();
    wash(ctx, arch, "#5b4130", { alpha: 1, edge: 0.35, light: 0.2, grainAmt: 0.35 });
    ctx.save();
    ctx.clip(arch);
    for (let x = 10; x < 96; x += 11) line(ctx, curve(x, 0, x, 184, 0), "#3e2c20", 1.4, 0.8);
    for (const y of [70, 118, 160]) wash(ctx, rect(0, y, 98, 7, 1), "#34302c", { alpha: 1, edge: 0.3, soft: 0 });
    for (const y of [73, 121, 163]) for (let x = 8; x < 96; x += 12) wash(ctx, ellipse(x, y + 0.5, 1.8, 1.8), "#8a8680", { alpha: 1, edge: 0.3, soft: 0 });
    ctx.restore();
    line(ctx, curve(49, 4, 49, 180, 0), "#2a1e16", 2, 0.9);
    wash(ctx, rect(12, 132, 74, 9, 2), "#4a3a2c", { alpha: 1, edge: 0.4, light: 0.3 });
  },
};

// ---------------------------------------------------------------------------------------------
// Highgarden

const HG_C = 30;
const HG_R = 32;
/** The training lawn's trodden earth (the only bare ground in the Reach). */
const HG_EARTH = [{ pts: [[19.5, 25.5], [24.5, 25.5]] as const, width: 3.2 }];

function highgarden(): Place {
  const c = court({
    id: "hg",
    stone: "pale",
    cols: HG_C,
    rows: HG_R,
    keepX: 15,
    gateX: 15,
    keepName: "Highgarden",
    keepLook: "The doors of Highgarden's keep, carved all over with roses and standing open. Inside, somebody is arguing about the seating for a feast three weeks off.",
    corners: "cone",
    seed: 3,
  });
  const { b } = c;
  const H = (x: number, y: number, w: number, h: number) => b.rect(x, y, w, h, "H");
  // The walks: up from the gate to the keep, and across the middle.
  b.rect(14, 12, 2, 18, "p");
  b.rect(3, 20, 24, 2, "p");
  // Box hedges round four garden rooms, with gaps where the walks go in.
  H(13, 13, 1, 2);
  H(13, 17, 1, 3);
  H(16, 13, 1, 2);
  H(16, 17, 1, 3);
  H(3, 19, 4, 1);
  H(9, 19, 4, 1);
  H(17, 19, 4, 1);
  H(23, 19, 4, 1);
  H(3, 22, 4, 1);
  H(9, 22, 5, 1);
  H(16, 22, 5, 1);
  H(23, 22, 4, 1);
  H(13, 23, 1, 1);
  H(13, 26, 1, 3);
  H(16, 23, 1, 1);
  H(16, 26, 1, 3);
  // The rose garden (north-west): a gravel walk between the beds, her ladyship's bench at its head.
  b.rect(7, 13, 2, 7, "p");
  b.rect(13, 15, 1, 2, "p");
  // The fountain garden (north-east): gravel round the fountain.
  b.rect(18, 13, 8, 5, "p");
  b.rect(16, 15, 2, 2, "p");
  b.rect(21, 18, 2, 2, "p");
  // The orchard (south-west), deep in flowers under the apples.
  b.rect(3, 23, 10, 6, "m");
  b.rect(7, 22, 2, 1, "m");
  b.rect(13, 24, 1, 2, "m");
  // The training lawn (south-east).
  for (const t of HG_EARTH) b.stroke(t.pts, t.width, "d");
  b.rect(21, 22, 2, 1, ".");
  b.rect(16, 24, 1, 2, ".");
  // Flowers in the long grass along the walls.
  b.rect(1, 6, 1, 23, "m");
  b.rect(28, 6, 1, 23, "m");
  b.rect(18, 28, 10, 1, "m");

  const pieces: Piece[] = [
    ...c.pieces,
    // The roses: the rose garden's two beds, round the fountain garden, along the keep, and the nursery.
    ...roses(b, "hg-rose-a", 4, 14, 3, 4, "red"),
    ...roses(b, "hg-rose-b", 9, 14, 3, 4, "pink"),
    ...roses(b, "hg-rose-c", 17, 13, 1, 2, "white"),
    ...roses(b, "hg-rose-d", 17, 17, 1, 2, "white"),
    ...roses(b, "hg-rose-e", 26, 13, 1, 6, "white"),
    ...roses(b, "hg-rose-f", 18, 18, 3, 1, "gold"),
    ...roses(b, "hg-rose-g", 23, 18, 3, 1, "gold"),
    ...roses(b, "hg-rose-h", 3, 12, 7, 1, "gold"),
    ...roses(b, "hg-rose-i", 20, 12, 7, 1, "gold"),
    ...roses(b, "hg-rose-j", 5, 7, 3, 2, "pink"),
    ...roses(b, "hg-rose-k", 22, 7, 4, 2, "red"),
    urn("hg-urn-1", 11, 12, 1),
    urn("hg-urn-2", 18, 12, 2),
    seatFor("hg-bench", STONE_BENCH, [7.5, 13], [[7, 13], [8, 13]], "A marble bench at the head of the rose walk, worn smooth by sixty years of one particular lady."),
    fountain("hg-fountain", 21.5, 17, tiles(20, 15, 3, 2), "A fountain of white marble: three maidens holding up a basin. Somebody has dropped a copper in it for luck, and somebody else has fished it out."),
    put("hg-tent", pavilion(TYRELL, 2), 24, 23, { block: tiles(23, 23, 3, 1), look: "A striped pavilion in green and gold for Lord Tarly's men. Inside it is very tidy, and smells of oiled steel." }),
    put("hg-rack", WEAPON_RACK, 18, 27, { block: [[18, 27], [19, 27]], look: "Practice blades, every one of them clean, and racked by length. Lord Tarly inspects them himself." }),
    put("hg-dummy", DUMMY, 25, 27, { look: "A practice dummy in a dented breastplate. Someone has painted a crown on its helm, and someone else has scratched it off." }),
    put("hg-potting", POTTING_TABLE, 3, 10, { block: [[2, 10], [3, 10]], look: "Pots, twine, a pruning knife, and a ledger of every rose in Highgarden by name. There are four thousand of them." }),
    boxball("hg-box-1", 2, 14, 1),
    boxball("hg-box-2", 2, 18, 2),
    boxball("hg-box-3", 2, 24, 3),
    boxball("hg-box-4", 2, 28, 4),
    boxball("hg-box-5", 27, 14, 5),
    boxball("hg-box-6", 27, 18, 6),
    boxball("hg-box-7", 27, 24, 7),
    boxball("hg-box-8", 27, 28, 8),
    boxball("hg-box-9", 12, 29, 9),
    boxball("hg-box-10", 17, 29, 10),
    foxglove("hg-fox-1", 9, 9, 1),
    foxglove("hg-fox-2", 20, 9, 2),
    foxglove("hg-fox-3", 20, 29, 3),
    foxglove("hg-fox-4", 26, 29, 4),
    fern("hg-fern-1", 12, 25, 1),
    flowers("hg-fl-1", 5, 23, 1),
    flowers("hg-fl-2", 11, 25, 2),
    flowers("hg-fl-3", 7, 28, 3),
    flowers("hg-fl-4", 23, 29, 4),
    flowers("hg-fl-5", 6, 29, 5),
    flowers("hg-fl-6", 4, 9, 6),
    flowers("hg-fl-7", 25, 10, 7),
  ];
  const ways = courtWays("hg", c, null, HG_C);
  const people: Person[] = [
    { id: "olenna", name: "Lady Olenna Tyrell", look: L.olenna, at: [7.5, 13], facing: 0, pose: "sit", perch: { lap: 18, ground: 0 }, talk: "olenna" },
    { id: "margaery", name: "Margaery Tyrell", look: L.margaery, at: [10, 13], facing: 2, talk: "margaery" },
    { id: "tarly", name: "Lord Randyll Tarly", look: L.tarly, at: [21, 25], facing: 2, arm: "longsword", colors: TARLY, talk: "tarly" },
    { id: "dickon", name: "Dickon Tarly", look: L.dickon, at: [19, 25], facing: 3, arm: "sword", shield: true, colors: TARLY, talk: "dickon" },
    { id: "hg-singer", name: "A singer", look: L.singer, at: [19, 14], facing: 3, talk: "hg-singer" },
    {
      id: "hg-gardener",
      name: "A gardener",
      look: L.gardener,
      at: [4, 11],
      route: [
        [4, 11],
        [9, 11],
        [9, 10],
        [4, 10],
      ],
      says: ["Four thousand roses, and her ladyship knows when one of them is sulking.", "Mind the beds. Lord Mace walked through the yellows once. We don't talk about it.", "Winter? In the Reach we have a cold week, and everybody complains about it for a year."],
    },
    { id: "hg-guard-1", name: "A Tyrell guardsman", look: L.tyrellGuard, at: [13, 28], facing: 0, arm: "spear", shield: true, colors: TYRELL, says: ["Welcome to Highgarden. Please keep to the walks. The roses bite.", "Lord Tarly is on the training lawn. You'll hear him before you see him."] },
    { id: "hg-guard-2", name: "A Tyrell guardsman", look: L.tyrellGuard, at: [16, 28], facing: 0, arm: "spear", shield: true, colors: TYRELL, says: ["Her ladyship is in the rose garden. If she calls you a fool, it means she likes you.", "Grey wagons came up the Mander in the autumn. Bought the granaries out and paid in gold. Never seen the like."] },
  ];
  return {
    id: "highgarden",
    name: "Highgarden",
    region: "The Reach",
    theme: "garden",
    summery: true,
    salt: 41,
    cols: HG_C,
    rows: HG_R,
    terrain: b.t,
    waters: [],
    trails: HG_EARTH,
    outside: "meadow",
    ambience: { mood: "day" },
    sounds: { birds: 0.8, water: 0.25 },
    arrivals: { gate: ways.arrivals.gate },
    exits: ways.exits,
    pieces,
    trees: [...grove("apple", [[4, 24], [10, 24], [5, 27], [11, 27], [8, 26]], "hg-apple"), ...grove("beech", [[2, 8], [9, 7], [20, 7], [27, 10]], "hg-beech")],
    people,
    beasts: [],
  };
}

// ---------------------------------------------------------------------------------------------
// The Bloody Gate

const BG_C = 24;
const BG_R = 36;
/** Where the wall stands across the top of the pass. */
const BG_WALL = 9;
const BG_STREAM: At = [
  [14.5, 8.6],
  [14, 14],
  [15.5, 20],
  [14, 27],
  [15, 36.5],
];
const BG_ROAD: At = [
  [9, 36.5],
  [9.5, 30],
  [8, 23],
  [9.5, 16],
  [10, 9.5],
];
/** The path over the stream to the knights' camp. */
const BG_CAMP: At = [
  [9, 21.6],
  [13, 21.3],
  [17.4, 21.7],
];

function bloodyGate(): Place {
  const b = terrainBuilder(BG_C, BG_R, ".");
  // The wall across the top of the pass, and the cliffs down either side.
  b.rect(0, 0, BG_C, BG_WALL, "C");
  b.rect(3, BG_WALL, 3, 1, "C");
  b.rect(19, BG_WALL, 3, 1, "C");
  b.rect(0, BG_WALL, 3, BG_R - BG_WALL, "R");
  b.rect(BG_C - 3, BG_WALL, 3, BG_R - BG_WALL, "R");
  b.oval(3.2, 14, 2.4, 3, "R");
  b.oval(2.8, 24, 2.6, 3.6, "R");
  b.oval(3.4, 32.5, 2.4, 2.6, "R");
  b.oval(21.5, 13, 1.8, 2.4, "R");
  b.oval(21.5, 31, 2, 3.2, "R");
  // Heather and bracken on the slopes.
  b.oval(6.5, 18.5, 1.8, 2.6, "m");
  b.oval(6, 28.5, 1.6, 2.2, "l");
  b.oval(18.5, 28, 1.8, 2.4, "l");
  b.oval(18.5, 11.5, 1.5, 1.6, "m");
  b.oval(12, 25, 1.4, 1.8, "l");
  // The stream, out from under the wall and down the pass; the road up beside it; the path over to the camp.
  b.stroke(BG_STREAM, 1.6, "w");
  b.stroke(BG_ROAD, 2.2, "d");
  for (const [x, y] of along(BG_CAMP, 1.3, BG_C, BG_R)) b.set(x, y, b.get(x, y) === "w" ? "=" : "d");

  const gateLook = "The Bloody Gate: shut, barred, and watched from the wall by more crossbows than you can count. Beyond it the road climbs to the Eyrie, and Lady Lysa receives nobody.";
  const pieces: Piece[] = [
    wallRun("bg-wall-w", "pale", 0, 8, BG_WALL, 3, 210),
    wallRun("bg-wall-e", "pale", 12, BG_C, BG_WALL, 4, 210),
    towerAt("bg-tower-w", "pale", "crenel", 4.5, BG_WALL + 1, { seed: 2, tall: 300 }),
    towerAt("bg-tower-e", "pale", "crenel", 20.5, BG_WALL + 1, { seed: 5, tall: 300 }),
    stand("bg-gate", stoneGate("pale", ARRYN), 10, BG_WALL + 0.05, { name: "the Bloody Gate", tiles: [[9, BG_WALL - 1], [10, BG_WALL - 1]], look: gateLook }),
    stand("bg-gate-shut", SHUT_GATE, 10, BG_WALL + 0.06, { name: "the Bloody Gate", tiles: [[9, BG_WALL - 1], [10, BG_WALL - 1]], look: gateLook }),
    banner("bg-banner-1", ARRYN, 7, BG_WALL + 1, "The moon-and-falcon of Arryn, white on sky blue. As High as Honor."),
    banner("bg-banner-2", ARRYN, 12, BG_WALL + 1, "The moon-and-falcon of Arryn, white on sky blue. As High as Honor.", 2),
    put("bg-tent", pavilion(ARRYN, 3), 18, 17, { block: tiles(17, 17, 3, 1), look: "A knight's pavilion in sky blue and white. The Vale's knights take turns watching the pass, and take their turns very seriously." }),
    brazier("bg-fire", 18, 20, "A camp fire in an iron basket, out of the wind. The knights' supper is on it, and it is mostly goat."),
    put("bg-rack", WEAPON_RACK, 19, 23, { block: [[19, 23], [20, 23]], look: "Lances, a great many of them. The Vale is proud of its lances." }),
    put("bg-sign", SIGNPOST, 11, 31, { look: "THE HIGH ROAD. The Bloody Gate above. Clansmen in the hills: travel in company." }),
    rock("bg-rock-1", 6, 11, 3),
    rock("bg-rock-2", 12, 18, 4),
    rock("bg-rock-3", 6, 25, 5),
    rock("bg-rock-4", 12, 33, 6),
    rock("bg-rock-5", 17, 30, 7),
    rock("bg-rock-6", 5, 15, 8),
    rock("bg-rock-7", 17, 13, 9),
    rock("bg-rock-8", 16, 25, 10),
    fern("bg-fern-1", 18, 26, 2),
    fern("bg-fern-2", 6, 31, 3),
    fern("bg-fern-3", 12, 15, 4),
    flowers("bg-fl-1", 7, 19, 4),
    flowers("bg-fl-2", 18, 11, 5),
    flowers("bg-fl-3", 11, 23, 6),
  ];
  const people: Person[] = [
    { id: "royce", name: "Bronze Yohn Royce", look: L.royce, at: [10, 13], facing: 0, arm: "sword", shield: true, colors: ROYCE, talk: "royce" },
    { id: "bg-knight-1", name: "A knight of the Vale", look: L.valeKnight, at: [8, 11], facing: 0, arm: "spear", shield: true, colors: ARRYN, says: ["The gate is closed. It is always closed. Lady Lysa has not opened it since her lord husband died.", "Bronze Yohn holds the gate this season. Talk to him, not to me. I am only here to look stern."] },
    { id: "bg-knight-2", name: "A knight of the Vale", look: L.valeKnight, at: [11, 11], facing: 0, arm: "spear", shield: true, colors: ARRYN, says: ["Three hundred feet of wall, and the only way up is through that gate. Nobody has ever taken it.", "The Eyrie is up there. You cannot see it from here. You cannot see it from anywhere, much, unless the cloud lifts."] },
    { id: "corbray", name: "Ser Lyn Corbray", look: L.corbray, at: [17, 22], facing: 2, arm: "sword", shield: true, colors: ARRYN, talk: "corbray" },
    { id: "bg-camp", name: "A knight of the Vale", look: L.valeKnight, at: [19, 19], facing: 2, says: ["Goat again. We had goat yesterday. We will have goat tomorrow. The goats are winning.", "Ser Lyn's sword has a name. He will tell you its name. He will tell you more than once."] },
    { id: "clansman", name: "A Stone Crow", look: L.clansman, at: [5, 22], facing: 3, arm: "axe", talk: "clansman" },
  ];
  return {
    id: "bloodygate",
    name: "The Bloody Gate",
    region: "The Vale of Arryn",
    month: 9,
    theme: "moor",
    salt: 43,
    cols: BG_C,
    rows: BG_R,
    terrain: b.t,
    waters: [{ kind: "stream", id: "bg-stream", pts: BG_STREAM, width: 1.6, seed: 4 }],
    trails: [
      { pts: BG_ROAD, width: 2.2 },
      { pts: BG_CAMP, width: 1.3 },
    ],
    outside: "hills",
    ambience: { mood: "cold" },
    sounds: { wind: 0.7, water: 0.45 },
    arrivals: { road: { tx: 9, ty: 33, facing: 1 } },
    exits: [{ id: "road", to: "@road", tiles: [[8, 35], [9, 35], [10, 35]], name: "the high road", arrive: "road" }],
    pieces,
    trees: [...grove("pine", [[6, 16], [18, 14], [20, 26], [12, 28]], "bg-pine"), ...grove("cloudpine", [[5, 29], [17, 33]], "bg-cpine"), ...grove("birch", [[11, 27], [6, 34]], "bg-birch")],
    people,
    beasts: [{ id: "bg-raven", kind: "raven", at: [7, 14], roam: 2, name: "A raven" }],
  };
}

// ---------------------------------------------------------------------------------------------
// Sunspear: the Water Gardens

const SS_C = 30;
const SS_R = 32;
const POOLS: readonly { id: string; x: number; y: number; w: number; h: number }[] = [
  { id: "ss-pool-nw", x: 4, y: 14, w: 7, h: 3 },
  { id: "ss-pool-ne", x: 19, y: 14, w: 7, h: 3 },
  { id: "ss-pool-sw", x: 4, y: 25, w: 7, h: 3 },
  { id: "ss-pool-se", x: 19, y: 25, w: 7, h: 3 },
];

function sunspear(): Place {
  const c = court({
    id: "ss",
    stone: "sand",
    cols: SS_C,
    rows: SS_R,
    keepX: 15,
    gateX: 15,
    keepName: "the Old Palace",
    keepLook: "The Old Palace of the Martells, all sand-colored domes and pierced screens. The doors stand open for the breeze, and a servant fans an empty room.",
    corners: "dome",
    seed: 5,
  });
  const { b } = c;
  // The walk from the gate to the palace, opening out round the fountain halfway.
  b.rect(14, 12, 2, 18, "p");
  b.rect(11, 19, 8, 5, "p");
  b.rect(3, 21, 8, 1, "p");
  b.rect(19, 21, 8, 1, "p");
  // Pink marble about each pool, and the pools themselves.
  for (const p of POOLS) {
    b.rect(p.x - 1, p.y - 1, p.w + 2, p.h + 2, "p");
    b.rect(p.x, p.y, p.w, p.h, "w");
  }
  // The Tower of the Sun and the Spear Tower, either side of the palace.
  b.rect(5, 8, 3, 2, "C");
  b.rect(22, 8, 3, 2, "C");

  const poolLook = "A pool of clear water over pale stone. Children from every house in Dorne swim here together, the high-born and the low, and nobody minds.";
  const pieces: Piece[] = [
    ...c.pieces,
    towerAt("ss-tower-sun", "sand", "dome", 6.5, 10, { seed: 3, tall: 330, name: "the Tower of the Sun", tiles: tiles(5, 8, 3, 2), look: "The Tower of the Sun, its dome gilded so that it hurts to look at it at noon." }),
    towerAt("ss-tower-spear", "sand", "dome", 23.5, 10, { seed: 6, tall: 300, name: "the Spear Tower", tiles: tiles(22, 8, 3, 2), look: "The Spear Tower, with a spear of gilded steel on its top, a hundred feet above the sea." }),
    // Flowers along the walks, in the Martell colors.
    ...roses(b, "ss-bed-a", 3, 12, 7, 1, "flame"),
    ...roses(b, "ss-bed-b", 20, 12, 7, 1, "flame"),
    ...roses(b, "ss-bed-c", 12, 13, 1, 5, "gold"),
    ...roses(b, "ss-bed-d", 17, 13, 1, 5, "gold"),
    ...roses(b, "ss-bed-e", 12, 25, 1, 4, "red"),
    ...roses(b, "ss-bed-f", 17, 25, 1, 4, "red"),
    fountain("ss-fountain", 15, 22.6, tiles(13, 21, 4, 2), "A fountain of pink marble. The water is cool, which in Dorne is the same as saying it is precious."),
    urn("ss-urn-1", 10, 19, 3),
    urn("ss-urn-2", 19, 19, 4),
    urn("ss-urn-3", 10, 23, 5),
    urn("ss-urn-4", 19, 23, 6),
    seatFor("ss-chair", chair("tb-doran", { style: "painted", col: "#b9783a" }), [21, 11], [[21, 11]], "Prince Doran's chair, with wheels on it. He does not like to talk about the wheels."),
    put("ss-jars", barrels(2, 4), 26, 11, { block: [[26, 11]], look: "Jars of blood-orange juice, sweating in the shade." }),
    seatFor("ss-bench-1", STONE_BENCH, [7, 18.2], [[7, 18]], poolLook),
    seatFor("ss-bench-2", STONE_BENCH, [22, 18.2], [[22, 18]], poolLook),
    seatFor("ss-bench-3", STONE_BENCH, [7, 29], [[7, 29]], poolLook),
    seatFor("ss-bench-4", STONE_BENCH, [22, 29], [[22, 29]], poolLook),
    flowers("ss-fl-1", 4, 19, 1),
    flowers("ss-fl-2", 25, 19, 2),
    flowers("ss-fl-3", 9, 19, 3),
    flowers("ss-fl-4", 20, 19, 4),
    flowers("ss-fl-5", 4, 29, 5),
    flowers("ss-fl-6", 25, 29, 6),
  ];
  const ways = courtWays("ss", c, null, SS_C);
  const people: Person[] = [
    { id: "oberyn", name: "Prince Oberyn Martell", look: L.oberyn, at: [17, 20], facing: 2, arm: "spear", colors: MARTELL, talk: "oberyn" },
    { id: "ellaria", name: "Ellaria Sand", look: L.ellaria, at: [18, 22], facing: 2, talk: "ellaria" },
    { id: "obara", name: "Obara Sand", look: L.obara, at: [8, 21], facing: 3, arm: "spear", colors: MARTELL, talk: "obara" },
    { id: "doran", name: "Prince Doran Martell", look: L.doran, at: [21, 11], facing: 0, pose: "sit", perch: { lap: 20, ground: 0 }, talk: "doran" },
    { id: "hotah", name: "Areo Hotah", look: L.hotah, at: [23, 11], facing: 2, arm: "axe", says: ["Hotah serves. Hotah protects. Hotah does not talk about it.", "The prince is resting. Speak softly, or speak somewhere else."] },
    { id: "ss-guard-1", name: "A Dornish spearman", look: L.dornishGuard, at: [13, 28], facing: 0, arm: "spear", shield: true, colors: MARTELL, says: ["Northerner? Drink water. More than that. More than that.", "Swim if you like. Mind the children; they bite harder than the snakes."] },
    { id: "ss-guard-2", name: "A Dornish spearman", look: L.dornishGuard, at: [16, 28], facing: 0, arm: "spear", shield: true, colors: MARTELL, says: ["Prince Oberyn is by the fountain. If he offers you wine, look at the cup first.", "Dorne was never conquered. Not by the dragons, not by anybody. We married them instead."] },
  ];
  return {
    id: "sunspear",
    name: "The Water Gardens",
    region: "Sunspear, Dorne",
    theme: "italian",
    summery: true,
    salt: 47,
    cols: SS_C,
    rows: SS_R,
    terrain: b.t,
    waters: POOLS.map((p, i) => ({ kind: "pond" as const, id: p.id, cx: p.x + p.w / 2, cy: p.y + p.h / 2, rx: p.w / 2, ry: p.h / 2, seed: 30 + i, reflect: "sky" as const, formal: true })),
    outside: "hills",
    ambience: { mood: "day" },
    sounds: { water: 0.5, crickets: 0.4, birds: 0.3 },
    arrivals: { gate: ways.arrivals.gate },
    exits: ways.exits,
    pieces,
    trees: [
      ...grove("lemon", [[12, 18], [17, 18], [12, 24], [17, 24], [3, 10], [26, 9]], "ss-lemon"),
      ...grove("cypress", [[2, 13], [2, 18], [2, 24], [2, 29], [27, 13], [27, 18], [27, 24], [27, 29]], "ss-cypress"),
      ...grove("olive", [[6, 23], [23, 23], [3, 7], [9, 7], [20, 7], [26, 6]], "ss-olive"),
    ],
    people,
    beasts: [],
  };
}

// ---------------------------------------------------------------------------------------------
// Storm's End

const SE_C = 28;
const SE_R = 30;
const SE_EARTH = [{ pts: [[4.5, 20.5], [8.5, 20.5]] as const, width: 4.2 }];

function stormsEnd(): Place {
  const c = court({ id: "se", stone: "granite", cols: SE_C, rows: SE_R, keepX: 14, gateX: 14, keepName: "Storm's End", keepEnter: "se-in", corners: "crenel", seed: 9, tall: 190 });
  const { b } = c;
  // The great drum towers either side of the keep.
  b.rect(6, 9, 3, 3, "C");
  b.rect(19, 9, 3, 3, "C");
  // The walk from the gate to the keep, worn hollow; the yard's trodden earth; heather in the corners.
  b.rect(13, 12, 2, 16, "p");
  b.rect(9, 13, 10, 2, "p");
  for (const t of SE_EARTH) b.stroke(t.pts, t.width, "d");
  b.oval(23.5, 15, 2.6, 2, "m");
  b.oval(3.5, 26, 2.2, 1.6, "m");
  b.oval(24, 26.5, 2.5, 1.5, "l");
  b.oval(18, 27, 2, 1, "l");

  const pieces: Piece[] = [
    ...flying(c, "se", "granite", 9, BARATHEON),
    towerAt("se-drum-w", "granite", "crenel", 7.5, 12, { seed: 4, tall: 420, name: "the drum tower", tiles: tiles(6, 9, 3, 3), look: "A drum tower a hundred feet high, its stones laid so close a knife won't go between them. They say the first Storm King built it with the help of a child of the forest. They say a great many things in the Stormlands." }),
    towerAt("se-drum-e", "granite", "crenel", 20.5, 12, { seed: 7, tall: 420, name: "the drum tower", tiles: tiles(19, 9, 3, 3), look: "The east tower. On a clear day you can see Tarth from the top. There are no clear days." }),
    brazier("se-brz-1", 10, 16, "An iron brazier, guttering in the wind off the bay."),
    brazier("se-brz-2", 17, 16, "An iron brazier, guttering in the wind off the bay."),
    brazier("se-fire", 21, 19, "A fire much too big for its brazier, burning with no smoke at all. The red woman watches it as if it were talking to her."),
    put("se-rack", WEAPON_RACK, 3, 17, { block: [[3, 17], [4, 17]], look: "Practice swords, and one long staff with a blue ribbon tied round the grip." }),
    put("se-dummy", DUMMY, 8, 18, { look: "A practice dummy with the stuffing coming out. Brienne has been at it." }),
    put("se-well", WELL, 17, 21, { look: "The castle well, cut down through the rock to fresh water. In the siege it was the only thing in Storm's End that didn't run out." }),
    put("se-woodpile", WOODPILE, 10, 22, { block: [[10, 22], [11, 22]], look: "Driftwood and oak for the braziers. The wind gets through everything here, even the woodpile." }),
    put("se-cart", CART, 21, 24, { block: [[21, 24], [22, 24]], look: "A cart full of onions. Somebody at Storm's End is very fond of onions, and will tell you why if you ask." }),
    put("se-sacks", SACKS, 23, 24, { look: "More onions." }),
    put("se-hay", HAY, 25, 17, { block: [[25, 17]], look: "Hay for the horses, weighted down with stones. The last load that wasn't is somewhere in Shipbreaker Bay." }),
    put("se-barrels", barrels(3, 6), 25, 22, { block: [[25, 22], [26, 22]], look: "Salt pork, salt fish, and a barrel marked ONIONS in a careful hand." }),
    put("se-crates", crates(4), 3, 23, { look: "Crates of crossbow bolts. Storm's End does not intend to be surprised twice." }),
    put("se-statue", KING_STATUE, 9, 12, { look: "Durran Godsgrief, the first Storm King, who took a god's daughter to wife and had his castle thrown down seven times for it. The eighth one stayed up." }),
    rock("se-rock-1", 25, 13, 2),
    rock("se-rock-2", 2, 13, 3),
    rock("se-rock-3", 18, 25, 4),
    fern("se-fern-1", 7, 25, 2),
    fern("se-fern-2", 22, 13, 3),
    flowers("se-fl-1", 24, 15, 2),
    flowers("se-fl-2", 4, 26, 3),
    flowers("se-fl-3", 19, 27, 4),
  ];
  const ways = courtWays("se", c, "stormsend-hall", SE_C);
  const people: Person[] = [
    { id: "davos", name: "Ser Davos Seaworth", look: L.davos, at: [20, 25], facing: 3, talk: "davos" },
    { id: "cressen", name: "Maester Cressen", look: L.cressen, at: [11, 14], facing: 0, talk: "cressen" },
    { id: "brienne", name: "Brienne of Tarth", look: L.brienne, at: [6, 21], facing: 3, arm: "sword", shield: true, colors: TARTH, talk: "brienne" },
    { id: "melisandre", name: "The red woman", look: L.melisandre, at: [22, 18], facing: 2, talk: "melisandre" },
    { id: "se-guard-1", name: "A Baratheon guardsman", look: L.stormGuard, at: [12, 26], facing: 0, arm: "spear", shield: true, colors: BARATHEON, says: ["Storm's End has never fallen. Not to the Tyrells, not to the sea, not to anybody.", "Lord Stannis is in the round hall. He has been in the round hall since dawn. He is always in the round hall."] },
    { id: "se-guard-2", name: "A Baratheon guardsman", look: L.stormGuard, at: [15, 26], facing: 0, arm: "spear", shield: true, colors: BARATHEON, says: ["Mind the red woman. She looks at you like she's reading something written on your face.", "The siege? My father ate rats. He'll tell you about it. He tells everyone about it."] },
  ];
  return {
    id: "stormsend",
    name: "Storm's End",
    region: "The Stormlands",
    month: 10,
    theme: "moor",
    salt: 53,
    cols: SE_C,
    rows: SE_R,
    terrain: b.t,
    waters: [],
    trails: SE_EARTH,
    outside: "cliffs",
    ambience: { mood: "dusk" },
    sounds: { wind: 0.9, water: 0.25, fire: 0.2 },
    arrivals: ways.arrivals,
    exits: ways.exits,
    pieces,
    trees: grove("oak", [[24, 11], [3, 11], [26, 19], [2, 20]], "se-oak"),
    people,
    beasts: [],
  };
}

const stormsEndHall = (): Place =>
  lordsHall({
    id: "stormsend-hall",
    name: "The Round Hall",
    region: "Storm's End",
    salt: 59,
    out: { to: "stormsend", arrive: "fromHall", name: "the hall doors" },
    colors: BARATHEON,
    floor: "flag",
    wall: "stone",
    hearth: true,
    rug: "kilim",
    aisle: "statues",
    window: 5,
    mood: "hall",
    sounds: { fire: 0.6, wind: 0.5 },
    looks: {
      seat: "The seat of the Storm Kings: black oak, stag-horns, and no cushion. Lord Stannis does not use it. He stands.",
      banner: "The crowned stag of Baratheon, black on gold.",
      hearth: "A fire built for a storm. The wind comes down the chimney and argues with it.",
    },
    people: [
      { id: "stannis", name: "Lord Stannis Baratheon", look: L.stannis, at: [7, 5], facing: 0, arm: "sword", colors: BARATHEON, talk: "stannis" },
      { id: "penrose", name: "Ser Cortnay Penrose", look: L.penrose, at: [4, 6], facing: 3, arm: "sword", colors: BARATHEON, says: ["I hold Storm's End for Lord Stannis. I held it against the Tyrells for a year. I am told that was very brave. It was mostly very hungry.", "Lord Stannis is a just man. He is not a warm one. You will want a cloak in here."] },
      { id: "se-hall-guard-1", name: "A Baratheon guardsman", look: L.stormGuard, at: [4, 15], facing: 0, arm: "spear", shield: true, colors: BARATHEON, says: ["Speak plainly to Lord Stannis. He hates flourishes. He hates a lot of things."] },
      { id: "se-hall-guard-2", name: "A Baratheon guardsman", look: L.stormGuard, at: [10, 15], facing: 0, arm: "spear", shield: true, colors: BARATHEON, says: ["Lord Stannis does not smile. I have served him nine years. Once, I think, nearly."] },
    ],
  });

// ---------------------------------------------------------------------------------------------
// Dragonstone

const DS_C = 28;
const DS_R = 30;
const DS_QUAY = 21;
const DS_SEA = 24;

function dragonstone(): Place {
  const c = court({
    id: "ds",
    stone: "black",
    cols: DS_C,
    rows: DS_R,
    keepX: 14,
    keepName: "Dragonstone",
    keepLook: "The doors of Dragonstone, under a stone dragon whose open mouth is the arch you walk through. The castle was raised by Valyrian sorcery, and nobody has ever explained the stone. It is warm to the touch.",
    front: false,
    sideTo: DS_QUAY,
    corners: "crenel",
    seed: 11,
  });
  const { b } = c;
  // The quay along the bottom, and the sea below it.
  b.rect(0, DS_QUAY, DS_C, DS_SEA - DS_QUAY, "p");
  b.rect(0, DS_SEA, DS_C, DS_R - DS_SEA, "w");
  // The walk from the quay up to the keep.
  b.rect(13, 12, 2, DS_QUAY - 12, "p");
  b.rect(10, 13, 8, 2, "p");
  // Black stone breaking through the turf, and rough grass.
  b.oval(4, 14.5, 1.6, 1.2, "R");
  b.oval(25, 10.5, 1.4, 1.6, "R");
  b.oval(6, 19, 2.6, 1.3, "l");
  b.oval(24, 19.5, 2.4, 1.2, "l");
  b.oval(5, 8.5, 2.6, 1.6, "l");

  const pieces: Piece[] = [
    ...c.pieces,
    stand("ds-dragon", DRAGON, 21.5, 17.2, {
      name: "the dragon",
      tiles: tiles(19, 15, 6, 2),
      scene: "ds-dragon",
      smoke: DRAGON_SMOKE,
      lights: [{ dx: DRAGON_SMOKE.dx + 6, dy: DRAGON_SMOKE.dy + 10, r: 110, color: [255, 140, 70], strength: 0.45, glow: 0.35 }],
    }),
    stand("ds-cog", cog(TARGARYEN, 2), 6.5, 27, { name: "the boat", tiles: tiles(3, 25, 7, 3), enter: "road" }),
    brazier("ds-brz-1", 10, 15, "A fire bowl carved like a dragon's head. The fire comes out of its mouth, which seems to be the theme of the place."),
    brazier("ds-brz-2", 17, 15, "A fire bowl carved like a dragon's head."),
    banner("ds-banner-1", TARGARYEN, 6, 12, "The three-headed dragon of Targaryen, red on black. Fire and Blood."),
    banner("ds-banner-2", TARGARYEN, 25, 13, "The three-headed dragon of Targaryen, red on black. Fire and Blood.", 2),
    put("ds-statue-1", KING_STATUE, 9, 12, { look: "A stone dragon on a pillar, wings half open. There are hundreds on the walls, and gargoyles among them, and none of them look friendly." }),
    put("ds-statue-2", KING_STATUE, 18, 12, { look: "A Valyrian knight in black stone. His face has been worn smooth by four hundred years of wind." }),
    put("ds-rack", WEAPON_RACK, 3, 17, { block: [[3, 17], [4, 17]], look: "Arakhs, curved like a crescent moon, racked beside straight Westerosi steel. The Dothraki think the straight ones are funny." }),
    put("ds-barrels", barrels(3, 8), 11, 22, { block: [[11, 22], [12, 22]], look: "Barrels of pitch, a long way from the dragon. Somebody thought about that." }),
    put("ds-crates", crates(7), 22, 22, { look: "Crates of dragonglass, black and sharp, dug out of the island's caves. Nobody is quite sure what it's for." }),
    put("ds-sacks", SACKS, 24, 22, { look: "Grain for the garrison, and a very great deal of mutton for something else." }),
    rock("ds-rock-1", 2, 19, 11),
    rock("ds-rock-2", 26, 14, 12),
    rock("ds-rock-3", 11, 19, 13),
    rock("ds-rock-4", 23, 9, 14),
    rock("ds-rock-5", 26, 20, 15),
    rock("ds-rock-6", 8, 10, 16),
    rock("ds-rock-7", 19, 19, 17),
    fern("ds-fern-1", 7, 13, 5),
    fern("ds-fern-2", 21, 10, 6),
    fern("ds-fern-3", 16, 19, 7),
  ];
  const people: Person[] = [
    { id: "daenerys", name: "Daenerys Targaryen", look: L.daenerys, at: [17, 18], facing: 2, colors: TARGARYEN, talk: "daenerys" },
    { id: "barristan", name: "Ser Barristan Selmy", look: L.barristan, at: [15, 17], facing: 0, arm: "sword", shield: true, colors: QUEENSGUARD, talk: "barristan" },
    { id: "missandei", name: "Missandei", look: L.missandei, at: [11, 17], facing: 3, talk: "missandei" },
    { id: "rakharo", name: "Rakharo", look: L.rakharo, at: [6, 16], facing: 3, arm: "sword", talk: "rakharo" },
    { id: "ds-guard-1", name: "One of the Unsullied", look: L.unsullied, at: [12, 12], facing: 0, arm: "spear", shield: true, says: ["This one guards the door.", "This one does not fear the dragon. This one is careful of it."] },
    { id: "ds-guard-2", name: "One of the Unsullied", look: L.unsullied, at: [15, 12], facing: 0, arm: "spear", shield: true, says: ["The queen is in the yard, with the dragon. Walk slowly. Do not run. It likes things that run."] },
    { id: "ds-fisher", name: "A fisherman", look: L.fisher, at: [9, 22], facing: 0, says: ["I'll wait. Right here, by the boat, as far from that thing as a man can stand.", "My grandfather saw the last dragons die. He said the world got bigger after. I think it was nicer smaller."] },
  ];
  return {
    id: "dragonstone",
    name: "Dragonstone",
    region: "Blackwater Bay",
    month: 9,
    theme: "harbour",
    salt: 61,
    cols: DS_C,
    rows: DS_R,
    terrain: b.t,
    waters: [{ kind: "sea", id: "ds-sea", y0: DS_SEA, seed: 13, casts: [] }],
    seaFrom: { left: DS_SEA, right: DS_SEA },
    outside: "sea",
    ambience: { mood: "dusk" },
    sounds: { wind: 0.6, water: 0.6, fire: 0.2 },
    arrivals: { quay: { tx: 6, ty: DS_QUAY, facing: 1 } },
    exits: [{ id: "road", to: "@road", tiles: [[4, DS_SEA - 1], [5, DS_SEA - 1], [6, DS_SEA - 1], [7, DS_SEA - 1]], name: "the boat", arrive: "quay" }],
    pieces,
    trees: grove("hawthorn", [[3, 9], [24, 7], [8, 20]], "ds-thorn"),
    people,
    beasts: [],
  };
}

// ---------------------------------------------------------------------------------------------

export const SOUTH: Record<string, Place> = {
  highgarden: highgarden(),
  bloodygate: bloodyGate(),
  sunspear: sunspear(),
  stormsend: stormsEnd(),
  "stormsend-hall": stormsEndHall(),
  dragonstone: dragonstone(),
};
