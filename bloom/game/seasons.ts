/*
 * Seasons. Unless she picks one, the garden follows the real calendar where they live, with
 * each season beginning at its solstice or equinox (winter on about the 21st of December, not
 * the 1st): blossom in spring, autumn colours in October, white frosty mornings at the end of
 * autumn, and snow in winter: lying deep from the solstice (the paths swept), patchy as it thaws
 * toward spring, with snow showers now and then. Each month has its own look. Nothing she grows
 * is ever harmed by a season: it is only how the estate looks, and the weather that passes over it.
 *
 * The hemisphere comes from the phone's time zone, worked out on the phone; it is never
 * saved or sent anywhere, and she can change it in the settings.
 */
import { hash, rng } from "../engine/core";

export type Season = "spring" | "summer" | "autumn" | "winter";
/** As in real life, or one season to stay in. */
export type SeasonChoice = "real" | Season;
export const SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"];

export type SeasonLook = {
  season: Season;
  phase: "early" | "mid" | "late";
  /** The month (in the northern hemisphere's calendar) this look belongs to, 0 = January. */
  month: number;
  /** For caches of painted things: one per look. */
  key: string;
  /** Deciduous trees: 0 bare … 1 in full leaf. */
  leaf: number;
  /** 0 green … 1 fully turned to autumn colours. */
  turn: number;
  /** Blossom on the fruit trees and the hawthorn. */
  blossom: number;
  /** Red apples on the apple trees (all year but while they're in blossom). */
  fruit: boolean;
  /** Snow lying on the ground and on things (0 none … 1 deep). */
  snow: number;
  /** A white rime of frost on the grass and on the tops of things. */
  frost: number;
  /** Fallen leaves on the grass. */
  litter: number;
};

type Look = Omit<SeasonLook, "month" | "key">;
const MONTHS: readonly Look[] = [
  /* Jan */ { season: "winter", phase: "mid", leaf: 0, turn: 0, blossom: 0, fruit: true, snow: 0.95, frost: 0, litter: 0 },
  /* Feb */ { season: "winter", phase: "late", leaf: 0, turn: 0, blossom: 0, fruit: true, snow: 0.45, frost: 0.3, litter: 0 },
  /* Mar */ { season: "spring", phase: "early", leaf: 0.3, turn: 0, blossom: 0.35, fruit: false, snow: 0, frost: 0.2, litter: 0 },
  /* Apr */ { season: "spring", phase: "mid", leaf: 0.75, turn: 0, blossom: 1, fruit: false, snow: 0, frost: 0, litter: 0 },
  /* May */ { season: "spring", phase: "late", leaf: 1, turn: 0, blossom: 0.45, fruit: false, snow: 0, frost: 0, litter: 0 },
  /* Jun */ { season: "summer", phase: "early", leaf: 1, turn: 0, blossom: 0, fruit: true, snow: 0, frost: 0, litter: 0 },
  /* Jul */ { season: "summer", phase: "mid", leaf: 1, turn: 0, blossom: 0, fruit: true, snow: 0, frost: 0, litter: 0 },
  /* Aug */ { season: "summer", phase: "late", leaf: 1, turn: 0.08, blossom: 0, fruit: true, snow: 0, frost: 0, litter: 0 },
  /* Sep */ { season: "autumn", phase: "early", leaf: 1, turn: 0.35, blossom: 0, fruit: true, snow: 0, frost: 0, litter: 0.2 },
  /* Oct */ { season: "autumn", phase: "mid", leaf: 0.85, turn: 0.85, blossom: 0, fruit: true, snow: 0, frost: 0, litter: 0.6 },
  /* Nov */ { season: "autumn", phase: "late", leaf: 0.35, turn: 1, blossom: 0, fruit: true, snow: 0, frost: 0.45, litter: 1 },
  /* Dec */ { season: "winter", phase: "early", leaf: 0, turn: 1, blossom: 0, fruit: true, snow: 1, frost: 0, litter: 0 },
];
/** A season she picks shows it at its fullest. */
const HEART: Record<Season, number> = { spring: 3, summer: 6, autumn: 9, winter: 0 };

export function lookOfMonth(month: number): SeasonLook {
  const m = ((Math.floor(month) % 12) + 12) % 12;
  return { ...MONTHS[m]!, month: m, key: `m${m}` };
}

/** The look of the garden today: the real season where they live, or the one she chose. */
export function seasonLook(choice: SeasonChoice | undefined, when: Date, south: boolean): SeasonLook {
  if (choice && choice !== "real") return lookOfMonth(HEART[choice]);
  return lookOfMonth(lookMonth(when) + (south ? 6 : 0));
}

/**
 * Which month's look a day has: each look runs from about the 21st, so the seasons turn at the
 * solstices and equinoxes (the 1st to the 20th of December is still late autumn; winter begins
 * on the 21st, spring on the 21st of March, and so on).
 */
export function lookMonth(when: Date): number {
  const m = when.getMonth();
  return when.getDate() >= 21 ? m : (m + 11) % 12;
}

/** "late autumn", "midwinter", "spring"… */
export function seasonName(look: Pick<SeasonLook, "season" | "phase">): string {
  if (look.phase === "mid") return look.season === "summer" ? "midsummer" : look.season === "winter" ? "midwinter" : look.season;
  return `${look.phase} ${look.season}`;
}

const SOUTH = [/^Australia\//, /^Antarctica\//, /^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate|Norfolk|Rarotonga|Tahiti)$/, /^America\/(Argentina\/.*|Buenos_Aires|Santiago|Montevideo|Asuncion|Sao_Paulo|La_Paz|Lima|Punta_Arenas|Cordoba|Mendoza|Campo_Grande|Cuiaba|Porto_Velho)$/, /^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka|Blantyre|Lubumbashi)$/, /^Indian\/(Mauritius|Reunion|Antananarivo)$/, /^Atlantic\/Stanley$/];
/** Whether a time zone is in the southern hemisphere (where the seasons are the other way round). */
export function southernZone(zone: string | undefined): boolean {
  return Boolean(zone && SOUTH.some((re) => re.test(zone)));
}
/** The phone's own time zone (nothing is sent anywhere). */
export function phoneZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Weather: the same for everyone on a given day and hour, from the season (no location).

export type Weather = {
  /** Each from 0 (none) to 1. */
  rain: number;
  snow: number;
  mist: number;
  leaves: number;
  petals: number;
};
export const CLEAR: Weather = { rain: 0, snow: 0, mist: 0, leaves: 0, petals: 0 };

function dayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** What the sky is doing over the estate at this hour. */
export function weatherAt(look: SeasonLook, when: Date): Weather {
  const day = dayNumber(when);
  const hour = when.getHours();
  const today = rng(hash(day, 71))();
  const thisHour = rng(hash(day, hour, 73))();
  const morning = hour >= 5 && hour < 10;
  const w: Weather = { ...CLEAR };
  switch (look.season) {
    case "spring":
      if (today < 0.35 && thisHour < 0.38) w.rain = 0.6;
      if (look.blossom > 0.2 && !w.rain) w.petals = look.blossom;
      if (today > 0.8 && morning) w.mist = 0.4;
      break;
    case "summer":
      if (today < 0.15 && thisHour < 0.3) w.rain = 0.5;
      break;
    case "autumn":
      w.leaves = Math.min(1, look.leaf * look.turn * 1.5 + look.litter * 0.3);
      if (today < 0.3 && thisHour < 0.4) w.rain = 0.4;
      if (today > 0.55 && hour >= 5 && hour < 11) w.mist = 0.6;
      break;
    case "winter":
      // Now and then a snow shower (a cold, soft rain instead, once it's thawing), and misty mornings.
      if (today < 0.35 && thisHour < 0.45) {
        if (look.snow >= 0.5) w.snow = 0.45;
        else w.rain = 0.35;
      }
      if (today > 0.6 && hour >= 6 && hour < 11) w.mist = 0.45;
      break;
  }
  return w;
}

/** In a few words, for the sundial. */
export function weatherWords(w: Weather, look: Pick<SeasonLook, "season">): string | null {
  if (w.snow) return "Snow is falling.";
  if (w.rain) return look.season === "spring" ? "A spring shower is passing over." : look.season === "summer" ? "A warm summer shower is passing over." : "A soft rain is falling.";
  if (w.mist) return "There's mist over the garden.";
  if (w.leaves > 0.3) return "Leaves are drifting down.";
  if (w.petals > 0.3) return "Blossom petals are drifting on the breeze.";
  return null;
}
