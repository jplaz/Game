/*
 * A place in Westeros: Bloom's area (the ground's terrain, painted the same way), and what
 * stands on it, who's about, the ways out, and how it feels (light, snow, sounds).
 */
import type { Tile } from "../bloom/engine/core";
import type { SpriteDef } from "../bloom/engine/sprites";
import type { AreaDef, AreaSounds, Arrival, Exit, Outside, TreeKind } from "../bloom/content/areas/types";
import type { Facing, Look, Perched } from "../bloom/art/character";
import type { Arm, Colors } from "./art/garb";
import type { Save } from "./save";

/** A light in the scene, measured from the anchor of what carries it. */
export type Glow = { dx: number; dy: number; r: number; color?: readonly [number, number, number]; strength?: number; glow?: number };

/** Something standing in a place: a building, a prop, a piece of furniture. */
export type Piece = {
  id: string;
  name?: string;
  sprite: SpriteDef;
  /** Its anchor (where it stands on the ground), in world units. */
  x: number;
  y: number;
  /** The tiles it stands on (nobody walks through them). */
  tiles: readonly Tile[];
  /** Painted flat on the ground (a rug, a dais): under everyone. */
  flat?: boolean;
  /** Drawn against the back wall, behind everything in the room. */
  wall?: boolean;
  /** Hung up high (a chandelier): drawn over everyone. */
  over?: boolean;
  lights?: readonly Glow[];
  /** A fire burning on it (a brazier, a hearth, the forge), from its anchor: where, how wide, how tall. */
  fire?: { dx: number; dy: number; w: number; h: number };
  /** Smoke rising from it (a chimney, the forge's flue), from its anchor. */
  smoke?: { dx: number; dy: number };
  /** What a tap on it says. */
  look?: string;
  /** A tap on it runs this scene instead. */
  scene?: string;
  /** Its door is the way out by this exit. */
  enter?: string;
  /** Shown only while this holds. */
  when?: (s: Save) => boolean;
};

/** A tree (Bloom's), at a tile. */
export type Tree = { id: string; kind: TreeKind; tx: number; ty: number };

/** Somebody in a place. */
export type Person = {
  id: string;
  name: string;
  look: Look;
  /** Where they stand, in tiles (fractions allowed). */
  at: readonly [number, number];
  facing?: Facing;
  /** Where they walk between, in tiles; they pause at each. */
  route?: readonly (readonly [number, number])[];
  pose?: "sit" | "stand";
  /** Sitting up on something (a bench, a stool): see Bloom's Perched. */
  perch?: Perched;
  /** What they carry: shown in their hand, and what they fight with. */
  arm?: Arm;
  shield?: boolean;
  colors?: Colors;
  /** The scene that runs when you talk to them (else they say `says`). */
  talk?: string;
  says?: readonly string[];
  /** Hostile: they come for you on sight (a wolf, a bandit). */
  foe?: string;
  /** Here only while this holds. */
  when?: (s: Save) => boolean;
};

/** An animal in a place: a direwolf, a wolf, a deer, a raven. */
export type Beast = {
  id: string;
  kind: "wolf" | "direwolf" | "deer" | "raven" | "hound" | "bear";
  at: readonly [number, number];
  /** Roams this far from where it starts (tiles), or stays put. */
  roam?: number;
  foe?: string;
  name?: string;
  coat?: "grey" | "white" | "black" | "brown";
  when?: (s: Save) => boolean;
};

export type Ambience = {
  /** How the light falls here. */
  mood?: "day" | "cold" | "dusk" | "night" | "shade" | "hall" | "chamber" | "crypt";
  /** Snow falling (0..1). */
  snow?: number;
  /** Steam rising from hot pools here (tiles). */
  steam?: readonly (readonly [number, number])[];
};

export type Place = AreaDef & {
  /** Where this place is, for the place card ("Winterfell", "The North"). */
  region: string;
  /**
   * The month it looks like out of doors here (0 = January: the North's deep snow, which is
   * what a place without one gets). South of the Neck it is autumn, and summer in the far south.
   */
  month?: number;
  arrivals: Readonly<Record<string, Arrival>>;
  exits: readonly Exit[];
  pieces: readonly Piece[];
  trees?: readonly Tree[];
  people: readonly Person[];
  beasts?: readonly Beast[];
  outside: Outside;
  ambience?: Ambience;
  sounds?: AreaSounds;
  /** Said once, the first time you come here. */
  welcome?: string;
  /** Scenes that run when you step on these tiles (once each, unless the scene says otherwise). */
  triggers?: readonly { tiles: readonly Tile[]; scene: string }[];
};
