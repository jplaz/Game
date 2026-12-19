/*
 * Dressing her cottage outside: string lights or bunting along the eaves, a wreath on the front
 * door, a garland around it, candles or paper stars in the windows, lanterns by the step. She
 * chooses them from Decorate, in her garden (the Cottage button, or a tap on the cottage itself):
 * every one of them free, at any time of year, as often as she likes, and taken down again just as
 * easily. Nothing needs them and nothing counts them; they're only for the look of the place (and
 * the lights, for the evenings).
 */

/** The places on the front of the cottage where something can go. */
export type TrimSpot = "eaves" | "door" | "frame" | "windows" | "step";

/** What can go in each place, in the order they're offered. */
export const TRIMS = {
  eaves: {
    name: "Along the eaves",
    choices: { lights: "String lights", colorlights: "Colored lights", bunting: "Bunting", fir: "A fir garland", flowers: "A wildflower garland" },
  },
  door: {
    name: "On the door",
    choices: { flowers: "A flower wreath", holly: "A holly wreath", heart: "A willow heart", lavender: "Dried lavender" },
  },
  frame: {
    name: "Around the door",
    choices: { fir: "Fir and berries", lights: "Little lights", roses: "Climbing roses" },
  },
  windows: {
    name: "In the windows",
    choices: { candles: "Candles", stars: "Paper stars", wreaths: "Little wreaths" },
  },
  step: {
    name: "By the step",
    choices: { lanterns: "Lanterns", pumpkins: "Pumpkins", firs: "Little fir trees" },
  },
} as const;

export const TRIM_SPOTS = Object.keys(TRIMS) as TrimSpot[];
export type TrimChoice<S extends TrimSpot = TrimSpot> = S extends TrimSpot ? keyof (typeof TRIMS)[S]["choices"] & string : never;
/** What's on the cottage now: a choice for each place, or nothing there. */
export type Trims = { [S in TrimSpot]?: TrimChoice<S> };

/** The choices for a place, in order. */
export const trimChoices = <S extends TrimSpot>(spot: S): TrimChoice<S>[] => Object.keys(TRIMS[spot].choices) as TrimChoice<S>[];

/** A choice's name ("String lights"). */
export const trimName = <S extends TrimSpot>(spot: S, choice: TrimChoice<S>): string => (TRIMS[spot].choices as Record<string, string>)[choice] ?? "";

const isChoice = (spot: TrimSpot, choice: unknown): boolean => typeof choice === "string" && Object.hasOwn(TRIMS[spot].choices, choice);

type HasTrims = { trims?: Trims };

/** What's on her cottage now (only what can be there: anything else is left off). */
export function trimsOf(s: HasTrims): Trims {
  const t = s.trims;
  if (!t || typeof t !== "object") return {};
  const out: Record<string, string> = {};
  for (const spot of TRIM_SPOTS) {
    const c = (t as Record<string, unknown>)[spot];
    if (isChoice(spot, c)) out[spot] = c as string;
  }
  return out as Trims;
}

/** Whether anything's on the cottage at all. */
export const dressed = (s: HasTrims): boolean => Object.keys(trimsOf(s)).length > 0;

/**
 * Put this up in that place on the cottage (or, for null, take down what's there): free, and as
 * often as she likes. The save as it was when nothing would change.
 */
export function dressCottage<S extends HasTrims>(s: S, spot: TrimSpot, choice: string | null): S {
  if (!TRIM_SPOTS.includes(spot) || (choice !== null && !isChoice(spot, choice))) return s;
  const now = trimsOf(s);
  if ((now[spot] ?? null) === choice) return s;
  const next: Record<string, string> = { ...now };
  if (choice === null) delete next[spot];
  else next[spot] = choice;
  const out: S = { ...s };
  if (Object.keys(next).length) out.trims = next as Trims;
  else delete out.trims;
  return out;
}

/** Where it is, for the words: "along the eaves", "on the door". */
const WHERE: Record<TrimSpot, string> = { eaves: "along the eaves", door: "on the door", frame: "around the door", windows: "in the windows", step: "by the step" };
/** Where a place is on the cottage, as it reads in a sentence ("along the eaves"). */
export const trimPlace = (spot: TrimSpot): string => WHERE[spot];

/** What's said once it's taken down. */
const BARE: Record<TrimSpot, string> = {
  eaves: "The eaves are bare again.",
  door: "Nothing on the door now.",
  frame: "Nothing around the door now.",
  windows: "The windows are clear again.",
  step: "Nothing by the step now.",
};

/** "String lights along the eaves now." / "The eaves are bare again." */
export function trimSays(spot: TrimSpot, choice: string | null): string {
  if (choice === null || !isChoice(spot, choice)) return BARE[spot];
  return `${trimName(spot, choice as TrimChoice<typeof spot>)} ${WHERE[spot]} now.`;
}

/** The ones that glow once it's getting dark. */
const LIT: { [S in TrimSpot]?: readonly TrimChoice<S>[] } = { eaves: ["lights", "colorlights"], frame: ["lights"], windows: ["candles"], step: ["lanterns"] };
export const glows = (spot: TrimSpot, choice: string | undefined): boolean => choice !== undefined && ((LIT[spot] ?? []) as readonly string[]).includes(choice);
