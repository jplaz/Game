/*
 * The realm: every place there is, the stops on the road between them and which of them you've
 * heard of, the road itself (the map, travel.ts: you pick where, the days go by, sometimes the
 * road has something to say), and the whole tale put together from its parts.
 */
import type { Exit } from "../bloom/content/areas/types";
import type { Place } from "./place";
import type { Save } from "./save";
import type { Book, Guide, Scene, Story } from "./story";
import { BY_SEA, days, openMap, type Stop, type StopId } from "./travel";
import { WALL } from "./areas/wall";
import { WALL_TALE, wallGuide } from "./tale/wall";
import { WINTERFELL } from "./areas/winterfell";
import { RIVERLANDS } from "./areas/riverlands";
import { WEST } from "./areas/west";
import { SOUTH } from "./areas/south";
import { CROWN } from "./areas/crown";
import { BOOK as NORTH } from "./scenes";
import { holds } from "./tale/common";
import { TALE as RIVER_TALE } from "./tale/riverlands";
import { TALE as WEST_TALE } from "./tale/west";
import { TALE as SOUTH_TALE } from "./tale/south";
import { TALE as CROWN_TALE } from "./tale/crown";

/** Every place in the realm, by id. */
export const WORLD: Readonly<Record<string, Place>> = { ...WALL, ...WINTERFELL, ...RIVERLANDS, ...WEST, ...SOUTH, ...CROWN };

/** A part of the tale (a region's scenes, who has something to say, its gates, its arrivals). */
export type Tale = {
  scenes: Readonly<Record<string, Scene>>;
  marks?: Readonly<Record<string, (s: Save) => "!" | "?" | null>>;
  gates?: Book["gates"];
  /** As you come into a place: true if it started something (then nothing else does). */
  arrive?: (st: Story, place: Place, first: boolean) => boolean;
};

const count = (s: Save) => s.sigils.length;

type StopInfo = {
  id: StopId;
  name: string;
  region: string;
  note: string;
  /** Where the road lets you down, and where in it. */
  place: string;
  arrive: string;
  /** Said on the way. */
  road: string;
  known: (s: Save) => boolean;
  done?: (s: Save) => boolean;
};

export const STOPS: readonly StopInfo[] = [
  { id: "castleblack", name: "Castle Black", region: "The Wall", note: "A ranger is missing. Seek Warden Rusk in the western tower.", place: "castleblack", arrive: "road", road: "Past the last farms of the Gift, a blue line rises until it fills the sky. The wind brings the sound of a chain turning.", known: (s) => holds(s, "wolf") || Boolean(s.flags.crowned || s.flags.wallService), done: (s) => Boolean(s.flags.wallWon) },
  { id: "winterfell", name: "Winterfell", region: "The North", note: "Home. Lord Eddard's hall, the godswood, the yard.", place: "wolfswood", arrive: "south", road: "North, up the kingsroad, through the Neck and the bogs, until the snow starts lying and does not stop.", known: () => true, done: (s) => holds(s, "wolf") },
  { id: "crossroads", name: "The Crossroads Inn", region: "The Riverlands", note: "Where the kingsroad meets the river road. Carters, gossip, and a bed for the night.", place: "crossroads", arrive: "road", road: "Down the kingsroad, through the Neck on the causeway, past Moat Cailin's broken towers and the Twins.", known: () => true, done: (s) => Boolean(s.flags.carters) },
  { id: "riverrun", name: "Riverrun", region: "The Riverlands", note: "House Tully's seat, where the rivers meet. Lady Catelyn holds the Trout Sigil.", place: "riverrun", arrive: "gate", road: "The river road west, through fields gone to seed and villages with their doors shut.", known: () => true, done: (s) => holds(s, "trout") },
  { id: "whispering", name: "The Whispering Cave", region: "The Riverlands road", note: "The carters go the long way round it. The ravens fly in and do not fly out.", place: "whispering-road", arrive: "road", road: "The Riverlands road, quiet, and then much too quiet: no birds in the hedges at all.", known: (s) => Boolean(s.flags.carters), done: (s) => Boolean(s.flags.roost) },
  { id: "goldroad", name: "Millford", region: "The gold road", note: "A village on the gold road, near the Golden Tooth. There has been smoke over it for a week.", place: "goldroad", arrive: "road", road: "West along the gold road, toward the Golden Tooth. The smoke is visible a day before the village is.", known: (s) => holds(s, "trout"), done: (s) => Boolean(s.flags.hill) },
  { id: "lannisport", name: "Lannisport", region: "The Westerlands", note: "The harbour under Casterly Rock. Ser Jaime holds the Lion Sigil.", place: "lannisport", arrive: "road", road: "The gold road over the hills to the sea, and the Rock rising out of it like a sleeping lion.", known: (s) => holds(s, "trout"), done: (s) => holds(s, "lion") },
  { id: "pyke", name: "Pyke", region: "The Iron Islands", note: "Towers on sea stacks, rope bridges, longships. Yara Greyjoy holds the Kraken Sigil.", place: "pyke", arrive: "quay", road: "Out of Lannisport on a fat merchant cog whose master will not stop praying, through grey seas to grey rocks.", known: (s) => holds(s, "lion"), done: (s) => holds(s, "kraken") },
  { id: "highgarden", name: "Highgarden", region: "The Reach", note: "Roses, fountains, and the fattest lands in the realm. Lord Tarly holds the Rose Sigil.", place: "highgarden", arrive: "gate", road: "The Ocean Road south, and then the Rose Road, through orchards and fields of gold that go on for days.", known: (s) => holds(s, "lion") || count(s) >= 3, done: (s) => holds(s, "rose") },
  { id: "vale", name: "The Bloody Gate", region: "The Vale of Arryn", note: "The only way into the Vale. Bronze Yohn Royce holds the Falcon Sigil.", place: "bloodygate", arrive: "road", road: "East into the Mountains of the Moon, on a high road where the clansmen watch you from the rocks.", known: (s) => holds(s, "trout"), done: (s) => holds(s, "falcon") },
  { id: "stormsend", name: "Storm's End", region: "The Stormlands", note: "A drum tower no storm has ever brought down. Lord Stannis holds the Stag Sigil.", place: "stormsend", arrive: "gate", road: "South-east through the Kingswood and down to Shipbreaker Bay, with the wind getting up the whole way.", known: (s) => count(s) >= 4, done: (s) => holds(s, "stag") },
  { id: "sunspear", name: "Sunspear", region: "Dorne", note: "The Water Gardens, lemons and heat. Prince Oberyn holds the Viper Sigil.", place: "sunspear", arrive: "gate", road: "Over the Red Mountains by the Boneway, and down into a heat that the North does not have a word for.", known: (s) => count(s) >= 4, done: (s) => holds(s, "viper") },
  { id: "dragonstone", name: "Dragonstone", region: "Blackwater Bay", note: "A black castle on a black island, and something on it that breathes fire. The Dragon Sigil.", place: "dragonstone", arrive: "quay", road: "Out across Blackwater Bay on a fishing boat whose crew will not look at the island, and will not say why.", known: (s) => count(s) >= 5, done: (s) => holds(s, "dragon") },
  { id: "kingsroad", name: "The Milestone", region: "The kingsroad", note: "A day north of King's Landing, where the kingsroad runs past the robbers' hole.", place: "kingsroad", arrive: "road", road: "Down the kingsroad, through the Kingswood, where the old outlaws used to stop the carts.", known: (s) => Boolean(s.flags.greyLetter), done: (s) => Boolean(s.flags.hole) },
  { id: "kingslanding", name: "King's Landing", region: "The Crownlands", note: "The Red Keep, the Iron Throne, the Grand Maester's hall. Every road ends here.", place: "kingslanding", arrive: "gate", road: "The kingsroad to the gates of King's Landing. You smell the city long before you see it.", known: (s) => count(s) >= 4 || Boolean(s.flags.hole), done: (s) => Boolean(s.flags.crowned) },
];
const stopOf = (id: string) => STOPS.find((x) => x.id === id);

/** Which stop each place is part of (for the road out of it). */
const HERE: Record<string, StopId> = {
  castleblack: "castleblack",
  wolfswood: "winterfell",
  crossroads: "crossroads",
  riverrun: "riverrun",
  "whispering-road": "whispering",
  goldroad: "goldroad",
  lannisport: "lannisport",
  pyke: "pyke",
  highgarden: "highgarden",
  bloodygate: "vale",
  stormsend: "stormsend",
  sunspear: "sunspear",
  dragonstone: "dragonstone",
  kingsroad: "kingsroad",
  kingslanding: "kingslanding",
};

// ---------------------------------------------------------------------------------------------
// The road: the map, the days, and what happens on the way

type RoadEvent = { id: string; when?: (s: Save) => boolean; run: (st: Story) => Promise<void> };
const ROAD_EVENTS: readonly RoadEvent[] = [
  {
    id: "cart",
    run: async (st) => {
      await st.tell("A cart on its side in the ditch, a wheel off, and a family of smallfolk standing round it with everything they own.");
      const c = await st.choose([{ text: "Help them right it", note: "half a day" }, { text: "Give them silver", note: "200 gold" }, { text: "Ride on" }]);
      if (c === 0) {
        await st.tell("It takes all of you and half the afternoon. The mother presses a heel of bread on you and will not hear no.");
        st.heal();
      } else if (c === 1) {
        if (st.s.gold < 200) await st.tell("You find you have less in your purse than you thought, and ride on feeling worse than if you had not looked.");
        else {
          st.gold(-200);
          await st.tell("They do not thank you. They look at the silver as if it might be taken back. You ride on.");
          st.standing("tully", 3);
        }
      } else await st.tell("You ride on. Behind you somebody starts to cry, and then stops.");
    },
  },
  {
    id: "wagons",
    when: (s) => Boolean(s.flags.hill),
    run: async (st) => {
      await st.tell("Grey wagons on the road ahead, six of them, heavy, with grey canvas over the loads and no device on any of them. The drivers do not look at you as they pass.");
      await st.tell("The wheels leave ruts deep enough to stand in. Corn, then. A great deal of it, going somewhere nobody is meant to know about.");
    },
  },
  {
    id: "septon",
    run: async (st) => {
      await st.tell("A begging brother walking the road barefoot, with a bowl and a staff and a great many opinions about the weather.");
      await st.say("A begging brother", "Winter is coming, they say in the North. Here we say the harvest was good. One of us is wrong, and I do not think it is the North.");
      if (st.s.gold >= 20) {
        const c = await st.choose([{ text: "Fill his bowl", note: "20 gold" }, { text: "Ride on" }]);
        if (c === 0) {
          st.gold(-20);
          await st.say("A begging brother", "The Seven keep you. And if they are busy, which they usually are, keep yourself.");
        }
      }
    },
  },
  {
    id: "outlaws",
    run: async (st) => {
      await st.tell("Three men step out onto the road with bows, and one of them asks very politely for your purse.");
      const c = await st.choose(["Draw on them", { text: "Pay the toll", note: "150 gold" }, "Talk your way past"]);
      if (c === 0) {
        await st.tell("You put your hand to your sword and your heels to your horse at the same moment. They decide, all three, that there will be easier purses on the road today.");
        st.s.xp += 30;
      } else if (c === 1) {
        st.gold(-Math.min(150, st.s.gold));
        await st.tell("They count it, twice, and wave you on with great courtesy.");
      } else {
        const lord = String(st.get("houseName") ?? "your house");
        await st.tell(`You tell them you ride for ${lord}, with nine sigils to win and every lord in the realm watching. They look at each other, and then at the trees, and then they are not there.`);
      }
    },
  },
  {
    id: "raven-road",
    run: async (st) => {
      await st.tell("A raven, dead at the side of the road. Its leg has a ring on it, grey iron, and the ring has been filed to fit.");
      st.set("sawTheRing");
    },
  },
  {
    id: "knight",
    run: async (st) => {
      await st.tell("A hedge knight with a dented helm and a horse older than he is, camped by a stream. He offers you half his trout.");
      await st.say("A hedge knight", "A sigil-rider! I tilted at Lannisport once. Lost. I lost at Highgarden too, and at Storm's End, and twice at King's Landing. You learn more from losing. Not much more.");
      st.heal();
    },
  },
];

async function roadEvent(st: Story) {
  const s = st.s;
  const fresh = ROAD_EVENTS.filter((e) => !s.flags[`road:${e.id}`] && (!e.when || e.when(s)));
  if (!fresh.length || Math.random() > 0.45) return;
  const e = fresh[Math.floor(Math.random() * fresh.length)]!;
  st.set(`road:${e.id}`);
  await e.run(st);
}

/** Out on the road: the map, where to, the days on the way, and in at the other end. */
export async function ride(st: Story, here: StopId): Promise<boolean | { to: string; arrive: string }> {
  const s = st.s;
  const stops: Stop[] = STOPS.filter((x) => x.id === here || x.known(s)).map((x) => ({ id: x.id, name: x.name, region: x.region, note: x.id === "castleblack" ? wallGuide(s) ?? x.note : x.note, done: x.done?.(s) ?? false }));
  const root = document.getElementById("ui") ?? document.body;
  const to = await openMap(root, { stops, here });
  if (!to || to === here) return false;
  const stop = stopOf(to)!;
  const n = days(here, to);
  s.day = (s.day ?? 1) + n;
  const sea = BY_SEA.includes(to) || BY_SEA.includes(here);
  await st.tell(stop.road);
  await roadEvent(st);
  st.ui.toast(`${n} ${n === 1 ? "day" : "days"} ${sea ? "at sea" : "on the road"}.`, stop.name);
  s.flags[`been:${to}`] = true;
  return { to: stop.place, arrive: stop.arrive };
}

const roadGate = async (st: Story, _e: Exit) => {
  // (A place the map doesn't name rides out from the last place it does: nobody is ever shut in.)
  const here = HERE[st.game.place.id] ?? (st.s.flags.lastStop as StopId | undefined) ?? "winterfell";
  return ride(st, here);
};

/** Where you're carried if you're beaten, from each place: the nearest bed (place:arrival). */
const REST: Record<string, string> = {
  ...Object.fromEntries(Object.keys(WALL).map(id => [id, "watchhall:door"])),
  yard: "turret:bed",
  chamber: "turret:bed",
  hall: "turret:bed",
  keep: "turret:bed",
  turret: "turret:bed",
  godswood: "turret:bed",
  wolfswood: "turret:bed",
  crossroads: "inn:bed",
  inn: "inn:bed",
  "whispering-road": "inn:bed",
  roost: "inn:bed",
  goldroad: "inn:bed",
  working: "inn:bed",
  riverrun: "riverrun-hall:door",
  "riverrun-hall": "riverrun-hall:door",
  lannisport: "rock-hall:door",
  "rock-hall": "rock-hall:door",
  pyke: "pyke:quay",
  highgarden: "highgarden:gate",
  bloodygate: "bloodygate:road",
  sunspear: "sunspear:gate",
  stormsend: "stormsend:gate",
  "stormsend-hall": "stormsend:gate",
  dragonstone: "dragonstone:quay",
  kingsroad: "kingslanding:gate",
  "robbers-hole": "kingslanding:gate",
  kingslanding: "kingslanding:gate",
  "throne-room": "kingslanding:gate",
  pycelle: "kingslanding:gate",
};

// ---------------------------------------------------------------------------------------------
// The whole tale

const TALES: readonly Tale[] = [WALL_TALE, RIVER_TALE, WEST_TALE, SOUTH_TALE, CROWN_TALE];

// ---------------------------------------------------------------------------------------------
// Where the tale stands (the menu's Tale page)

/** Who holds each sigil, where, and which stop on the road that is. */
const HELD: Record<string, { by: string; at: string; stop: StopId; opens: string }> = {
  wolf: { by: "Lord Eddard Stark", at: "the Great Keep at Winterfell", stop: "winterfell", opens: "" },
  trout: { by: "Lady Catelyn Stark", at: "Riverrun", stop: "riverrun", opens: "" },
  falcon: { by: "Bronze Yohn Royce", at: "the Bloody Gate, in the Vale", stop: "vale", opens: "once you hold the Trout Sigil" },
  lion: { by: "Ser Jaime Lannister", at: "Lannisport, under the Rock", stop: "lannisport", opens: "once you hold the Trout Sigil" },
  rose: { by: "Lord Randyll Tarly", at: "Highgarden", stop: "highgarden", opens: "once you hold the Lion Sigil, or any three" },
  kraken: { by: "Yara Greyjoy", at: "Pyke, by ship from Lannisport", stop: "pyke", opens: "once you hold the Lion Sigil" },
  viper: { by: "Prince Oberyn Martell", at: "the Water Gardens at Sunspear", stop: "sunspear", opens: "once you hold four sigils" },
  stag: { by: "Lord Stannis Baratheon", at: "Storm's End", stop: "stormsend", opens: "once you hold four sigils" },
  dragon: { by: "Ser Barristan Selmy, for his queen", at: "Dragonstone, by boat", stop: "dragonstone", opens: "once you hold five sigils" },
};

/** The next step on the Grey Chain (and before it, on the way out of Winterfell). */
function nextStep(s: Save): string {
  const f = s.flags;
  const n = s.sigils.length;
  if (f.crowned === "throne") return "The tale is told: you sit the Iron Throne. The realm is yours to ride, and to keep.";
  if (f.crowned === "hand") return "The tale is told: you wear the Hand's chain. The realm is yours to ride, and to mend.";
  if (f.crowned) return "The tale is told: you laid the sigils down and rode north. The realm is yours to ride.";
  if (!f.heardTheRaven) return "Go down into the yard. Something has come from the Wall, and everyone is talking about it.";
  if (!f.rider) return "Climb to Maester Luwin's turret. He has a rider in mind, and it is you.";
  if (!holds(s, "wolf")) return "Lord Eddard is in the Great Keep. Win the Wolf Sigil from him, and his leave to ride south.";
  if (!f.joryBeaten) return "Jory keeps the south gate. Get past him, and the Wolfswood and the road south are open.";
  if (!holds(s, "trout")) return "Take the road south, out of the Wolfswood, to Riverrun. Lady Catelyn holds the Trout Sigil.";
  if (!f.hill) {
    return f.sawTheBurning
      ? "Wren is waiting at the hill above Millford. Go into the working, and see what the grey wagons were loading."
      : "Ride the gold road west to Millford, where the smoke has been rising for a week.";
  }
  if (!f.carters) return "Wren has gone ahead to the Crossroads Inn. Find her in the corner, with her tallies.";
  if (!f.roost) return "Find the Whispering Cave on the Riverlands road, where the ravens fly in and don't fly out.";
  if (!f.greyLetter) return "Ride on from the cave. Word of what you found there will travel faster than you do.";
  if (!f.offered) return "The grey letter names the Milestone on the kingsroad, a day north of King's Landing. Somebody will be waiting.";
  if (!f.birdTaken) return "You took the grey gold. Ride on: it will not be the last you hear of the man in good boots.";
  if (!f.hole) return "Little Bird has been taken. She is in the robbers' hole by the Milestone, on the kingsroad.";
  if (!f.metTheSpider) return "In King's Landing, Lord Varys has been wanting a word. He walks the yard of the Red Keep.";
  if (!f.chainEnd && n < 9) return "Varys points you to the Grand Maester's warm room, through the maesters' hall in the Red Keep.";
  if (n < 9) return `Win the rest of the nine sigils: you hold ${n}. The throne room opens to nine.`;
  return "Nine sigils. Ride to King's Landing, and go into the throne room.";
}

function guide(s: Save): Guide {
  const where: Record<string, string> = {};
  for (const [id, h] of Object.entries(HELD)) {
    if (holds(s, id)) continue;
    const stop = stopOf(h.stop);
    where[id] = !stop || stop.known(s) ? `${h.by}, at ${h.at}.` : `Not on your map yet: it opens ${h.opens}.`;
  }
  const f = s.flags;
  let also: string | undefined;
  if (s.sigils.length >= 4 && f.rider && !f.recalled && !f.crowned) also = "Maester Luwin may have something to tell you, if you are ever back in his turret at Winterfell.";
  else if (holds(s, "trout") && !f.vymanTold) also = "Maester Vyman at Riverrun has been counting ravens. He would like someone to tell.";
  return { now: nextStep(s), also, wall: wallGuide(s), atWall: Boolean(WALL[s.place]), where };
}

export const REALM_BOOK: Book = {
  scenes: Object.assign({}, NORTH.scenes, ...TALES.map((t) => t.scenes)),
  marks: Object.assign({}, NORTH.marks, ...TALES.map((t) => t.marks ?? {})),
  gates: Object.assign({}, NORTH.gates, ...TALES.map((t) => t.gates ?? {}), {
    road: roadGate,
    "wolfswood-south": async (st: Story, e: Exit) => {
      if (!holds(st.s, "wolf")) {
        await st.tell("The road runs on south, out of the trees, toward the Neck. But Lord Eddard has not sent you yet: win the Wolf Sigil from him first, and ride with his leave.");
        return false;
      }
      return roadGate(st, e);
    },
  }),
  arrive: (st, place, first) => {
    const rest = REST[place.id];
    if (rest) st.s.flags.restAt = rest;
    const stop = HERE[place.id];
    if (stop) st.s.flags.lastStop = stop;
    if (st.running) return;
    for (const t of TALES) if (t.arrive?.(st, place, first)) return;
    return NORTH.arrive?.(st, place, first);
  },
  sigils: NORTH.sigils,
  guide,
};
