/*
 * The tale, as far as it goes: Winterfell at the end of summer, Old Nan's stories, a raven from
 * the Wall with three words on it, Maester Luwin's rider and the beast that rides with them, the
 * yard's duels, Lord Eddard's judgment, and the road south through the Wolfswood.
 */
import { lookIs } from "../bloom/art/character";
import type { Actor } from "./actors";
import { STARK } from "./art/castle";
import { bearing, type Arm, type Colors } from "./art/garb";
import { BOLTON, GREYJOY, LOOKS, TULLY } from "./areas/winterfell";
import { KIND, type BeastKind } from "./pack";
import type { Save } from "./save";
import type { Book, Scene, Story } from "./story";
import type { Choice } from "./ui";

// ---------------------------------------------------------------------------------------------
// The nine sigils, and the houses a rider may ride for

export const SIGILS = [
  { id: "wolf", name: "The Wolf Sigil", house: "Stark" },
  { id: "trout", name: "The Trout Sigil", house: "Tully" },
  { id: "falcon", name: "The Falcon Sigil", house: "Arryn" },
  { id: "lion", name: "The Lion Sigil", house: "Lannister" },
  { id: "rose", name: "The Rose Sigil", house: "Tyrell" },
  { id: "kraken", name: "The Kraken Sigil", house: "Greyjoy" },
  { id: "viper", name: "The Viper Sigil", house: "Martell" },
  { id: "stag", name: "The Stag Sigil", house: "Baratheon" },
  { id: "dragon", name: "The Dragon Sigil", house: "Targaryen" },
] as const;

type House = { id: string; name: string; seat: string; words: string; colors: Colors; allies: readonly string[]; rivals: readonly string[]; sworn: string };
export const HOUSES: readonly House[] = [
  { id: "stark", name: "Stark", seat: "Winterfell", words: "Winter is Coming", colors: STARK, allies: ["tully"], rivals: ["lannister", "bolton"], sworn: "You are of the North, and the North remembers." },
  { id: "tully", name: "Tully", seat: "Riverrun", words: "Family, Duty, Honour", colors: TULLY, allies: ["stark"], rivals: ["lannister", "greyjoy"], sworn: "Family first, then duty, then honour. In that order, always." },
  { id: "lannister", name: "Lannister", seat: "Casterly Rock", words: "Hear Me Roar", colors: { field: "#a3262d", charge: "#e6c25e", sigil: "lion" }, allies: ["bolton"], rivals: ["stark", "tully", "martell"], sworn: "A Lannister pays his debts. See that you can afford yours." },
  { id: "baratheon", name: "Baratheon", seat: "Storm's End", words: "Ours is the Fury", colors: { field: "#d8a92a", charge: "#231b14", sigil: "stag" }, allies: [], rivals: ["greyjoy"], sworn: "The stag does not ask leave. Neither will you." },
  { id: "tyrell", name: "Tyrell", seat: "Highgarden", words: "Growing Strong", colors: { field: "#3f7f45", charge: "#e8d27a", sigil: "rose" }, allies: ["lannister"], rivals: ["greyjoy"], sworn: "Growing strong takes patience. You have none, so learn some." },
  { id: "martell", name: "Martell", seat: "Sunspear", words: "Unbowed, Unbent, Unbroken", colors: { field: "#d46f22", charge: "#b8231f", sigil: "sun" }, allies: [], rivals: ["lannister"], sworn: "Dorne was never conquered. Carry yourself accordingly." },
  { id: "greyjoy", name: "Greyjoy", seat: "Pyke", words: "We Do Not Sow", colors: GREYJOY, allies: [], rivals: ["tully", "tyrell", "baratheon"], sworn: "What is dead may never die. Pay the iron price and mean it." },
  { id: "bolton", name: "Bolton", seat: "the Dreadfort", words: "Our Blades are Sharp", colors: BOLTON, allies: ["lannister"], rivals: ["stark"], sworn: "A flayed man holds no secrets. Neither will your enemies." },
];

/** Ride under a house's colors: on your cloak and shield, and in how the realm looks at you. */
function swear(st: Story, h: House) {
  const s = st.s;
  s.house = h.id;
  s.colors = h.colors;
  bearing(s.look, h.colors);
  st.game.me.colors = h.colors;
  st.set("houseName", `House ${h.name}`);
  st.set("seat", h.seat);
  st.set("words", h.words);
  s.standing[h.id] = Math.max(s.standing[h.id] ?? 0, 70);
  for (const x of h.allies) s.standing[x] = Math.max(s.standing[x] ?? 0, 30);
  for (const x of h.rivals) s.standing[x] = Math.min(s.standing[x] ?? 0, -40);
  st.ui.update(s);
}

// ---------------------------------------------------------------------------------------------
// Little helpers

/** The next of someone's lines (they go round). */
function turn(st: Story, key: string, lines: readonly string[]) {
  const n = Number(st.get(`n:${key}`) ?? 0);
  st.set(`n:${key}`, n + 1);
  return lines[n % lines.length]!;
}
const lad = (st: Story) => (lookIs(st.s.look) === "man" ? "lad" : "lass");
const living = (s: Save) => s.beasts.filter((b) => b.alive);

/** Off they go (bandits who've had enough): away, and gone. */
function leave(st: Story, list: readonly Actor[], run = true) {
  const g = st.game;
  for (const a of list) {
    a.team = "none";
    a.down = false;
    if (run) {
      const tx = Math.floor(a.x / 44) + (a.x < g.me.x ? -7 : 7);
      const ty = Math.floor(a.y / 44) + 3;
      g.walkTo(a, tx, ty);
    }
    const fade = () => {
      a.alpha -= 0.025;
      if (a.alpha > 0) requestAnimationFrame(fade);
      else g.actors = g.actors.filter((x) => x !== a);
    };
    setTimeout(fade, run ? 900 : 300);
  }
}

/** A bout in the yard: anyone who'll cross blades with you for the practice of it. */
function bout(o: { key: string; level: number; arm: Arm; shield?: boolean; hello: string; again: string; win: string; lose: string; gold?: number; need?: (st: Story) => string | null }): Scene {
  return async (st, a) => {
    if (!a) return;
    const won = st.has(`won:${o.key}`);
    const not = o.need?.(st);
    if (not) {
      await st.say(a, not);
      return;
    }
    await st.say(a, won ? o.again : o.hello);
    const c = await st.choose(["A bout, then", "Another time"]);
    if (c === 1) return;
    const r = await st.duel(a, o.level, { arm: o.arm, shield: o.shield });
    if (r === "won") {
      await st.say(a, o.win);
      if (!won) {
        st.set(`won:${o.key}`);
        if (o.gold) st.gold(o.gold);
      }
    } else if (r === "lost") await st.say(a, o.lose);
    else await st.say(a, "Had enough? Fair. Come back with your wind.");
  };
}

// ---------------------------------------------------------------------------------------------
// The chamber: Old Nan

const opening: Scene = async (st) => {
  await st.wait(0.7);
  await st.tell("Winterfell, at the end of a long summer. There is snow on the wind anyway.");
  await st.say("nan", "In the long night, the cold came down and the sun hid its face for a generation.");
  await st.say("nan", "The Others rode dead horses, and what they killed got up again and walked behind them.");
  const c = await st.choose(["And then what happened?", "It's only a story, Nan."], undefined, "nan");
  if (c === 0) await st.say("nan", "Then the last hero went looking for the children of the forest, with a sword and a dog and a dozen friends. The dog died first. They always do.");
  await st.say("nan", "You think it is a story. Everyone thinks it is a story, right up until it is not.");
  await st.say("nan", "Go on with you. Maester Luwin has had a face on him since the birds came in this morning, and it's you he'll be wanting, I shouldn't wonder.");
  st.set("opened");
  st.ui.toast("Tap the ground to walk there, and people to talk to them. The stair down is at the bottom of the room.", "How to play");
};

const nan: Scene = async (st, a) => {
  if (!st.has("opened")) return opening(st, a);
  await st.say(
    a ?? "nan",
    turn(st, "nan", [
      "When the snows fall and the white winds blow, the lone wolf dies, but the pack survives. Keep your beasts close, child.",
      "The Others hate iron and fire and anything warm. Keep a fire lit.",
      "Have you been down in the crypts? Mind the kings. They don't like being looked at.",
      "My Brandon used to bring me lemon cakes. Or was that another Brandon. There have been so many Brandons.",
    ]),
  );
};

// ---------------------------------------------------------------------------------------------
// The yard: the raven

const raven: Scene = async (st) => {
  const g = st.game;
  await st.wait(0.9);
  const luwin = st.spawn({ id: "luwin-yard", name: "Maester Luwin", look: LOOKS.luwin, at: [35, 14], facing: 2 });
  await st.tell("Somebody is crossing the yard too fast for a man his age: a chain of many metals, robes gathered up in one fist, and in the other a scrap of paper held out in front of him like it is hot.");
  await st.walk(luwin, 29, 13, 110);
  st.face(luwin, g.me);
  await st.say(luwin, "From the Wall. It came to my own birds, not the Citadel's, and it is signed by a man I buried a rumour about last winter.");
  await st.say(luwin, "Three words. THEY ARE COMING. No number, no name, nothing a lord could act on, which is what frightens me about it.");
  const c = await st.choose(["A frightened man in the cold", "Somebody wants us looking north", "I believe it"], "What do you make of it?");
  if (c === 0) {
    await st.say(luwin, "Perhaps. Frightened men in the cold are the only kind the Wall has left.");
    st.standing("stark", -8);
  } else if (c === 1) {
    await st.say(luwin, "Perhaps. And while we look north, who is looking south? You have a nasty mind. Keep it.");
    st.standing("lannister", 6);
    st.standing("stark", -6);
  } else {
    await st.say(luwin, "So do I. Gods help me, so do I.");
    st.standing("stark", 12);
  }
  await st.say(luwin, "The Citadel wrote to every castle in the realm a year ago. Letters from the Wall are to be read, filed, and not acted on. I filed the last one. I am not filing this.");
  await st.say(luwin, "Come up to my turret. I would rather say the rest of it out of the wind.");
  st.set("heardTheRaven");
  void st.walk(luwin, 33, 13, 100).then(() => st.remove("luwin-yard"));
  st.ui.toast("Maester Luwin's turret is the tall one on the east side of the yard.", "Where to");
};

// ---------------------------------------------------------------------------------------------
// The turret: Maester Luwin, the rider, and your beast

const luwin: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("rider")) {
    await st.say(
      a,
      turn(st, "luwin", [
        st.s.sigils.includes("wolf") ? "The Wolf Sigil. One of nine. The other eight will not come so easily, and none of them are in the North." : "Lord Eddard is in the Great Keep. He will not give you his sigil for asking, but he may for a fight.",
        "If a beast of yours is hurt in a fight, call it back to you before it is too late. A beast that falls is gone. The gods do not give them back.",
        "Bandages are cheap and blood is not. Vayon Poole keeps a store of both in the Great Hall.",
        "I have written to the Citadel. They will write back in a month to tell me I should not have written.",
      ]),
    );
    return;
  }
  await st.say(a, "There you are. Somebody wants a rider for the long roads, and every other candidate is either too old or too well connected to risk.");
  await st.say(a, "Nobody south of the Neck will move for three words and a stranger. Give them nine sigils, one from each great house, and they will move for anything you like.");
  const why = await st.choose(["I'll ride", "Why me?"]);
  if (why === 1) await st.say(a, "Because you listen to Old Nan's stories and you do not laugh. And because Lord Eddard asked me who I would send, and I said your name before I had thought about it.");

  const h = await st.choose(
    HOUSES.map((x): Choice => ({ text: `House ${x.name}`, note: `${x.words} · ${x.seat}` })),
    "A rider carries a house's colours. Whose will you carry?",
    a,
  );
  const house = HOUSES[h]!;
  swear(st, house);
  await st.say(a, house.id === "stark" ? "Grey and white, then. Moat Cailin first, and Riverrun beyond it." : `${house.name} colours, then. Lord Eddard will not mind: a rider who is not a Stark may be listened to where a Stark would not. Moat Cailin first, all the same. Every road south goes through it.`);
  await st.tell(house.sworn);

  await st.say(a, "And you will not ride alone. Three creatures came into my keeping this winter, and each of them needs somebody.");
  const k = await st.choose(
    [
      { text: "Snowpup", note: "A Wolfswood pup. Stubborn, quick, and loyal past sense." },
      { text: "Emberling", note: "A dragon the size of a cat. It has already burnt two tapestries." },
      { text: "Riverfry", note: "A Trident trout. Placid until it is not." },
    ],
    "Which will you take?",
    a,
  );
  const kind: BeastKind = (["pup", "whelp", "fry"] as const)[k]!;
  await st.say(a, ["He has bitten everyone in this tower but me. Hold out your hand. Slowly.", "Mind your sleeves. And your eyebrows.", "It lives in that bowl, and it will fight anything that looks at the bowl. Carry it carefully."][k]!);
  const rec = await st.newBeast(kind);
  await st.say(a, `${rec.name}. Good. Beasts with names live longer: somebody bothers to call them back.`);
  await st.say(a, "Take these, too.");
  st.give("raven scroll", 1, "Maester Luwin's raven scroll");
  st.give("bandage", 3, "3 bandages");
  st.give("sigil banner", 1, "Sigil banners");
  st.set("rider");
  await st.say(a, "Jory has the south gate. He will want to see you hold a blade before he lets you out of it, and he is right to. Ask Ser Rodrik for a lesson in the yard first.");
  await st.say(a, `And look after ${rec.name}. Tap on a beast of yours to see to it, or to ask it to stay somewhere. Two can ride with you.`);
  st.ui.toast(`${rec.name} rides with you. If a beast falls in a fight, it is gone for good.`, "Your beast");
};

// ---------------------------------------------------------------------------------------------
// The yard's people

/** Jory at the south gate: the first real test. */
async function joryDuel(st: Story, a: Actor): Promise<boolean> {
  await st.say(a, "Lord Eddard will not send a rider south who cannot hold a blade. Humour me.");
  await st.say(a, "Captain of the guard. If you can pass me, the road south is yours.");
  const c = await st.choose(["Draw steel", "Not yet"]);
  if (c === 1) {
    await st.say(a, "Ser Rodrik will give you a lesson in the yard if you ask. Then come back.");
    return false;
  }
  const r = await st.duel(a, 6, { arm: "sword", shield: true });
  if (r === "won") {
    await st.say(a, "Well struck. Take my spare blade. You have more use for it than I do.");
    st.arm("sword", "An iron sword");
    st.give("stark signet", 1, "The Stark signet");
    st.set("joryBeaten");
    await st.say(a, "The road's yours. Mind the Wolfswood after dark.");
    return true;
  }
  await st.say(a, "Again, when you have your wind back. The road will keep.");
  return false;
}
const jory: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("rider")) {
    await st.say(a, st.has("heardTheRaven") ? "Maester Luwin wants you up in his turret. Go on." : "Maester Luwin was looking for you. Went past me like his robes were on fire. Go on.");
    return;
  }
  if (st.has("joryBeaten")) {
    await st.say(a, turn(st, "jory", ["The road's yours. Mind the Wolfswood after dark.", "Bring that sword back with you. I'll want it sharpened.", "Lord Eddard asked how you did. I said well. Don't make a liar of me."]));
    return;
  }
  await joryDuel(st, a);
};

const rodrik: Scene = async (st, a) => {
  if (!a) return;
  const first = !st.has("n:rodrik");
  st.set("n:rodrik", 1);
  await st.say(a, first ? "Blunted steel, and I will still put you in the dirt. Guard up." : "Again? Good. Guard up.");
  if (first) await st.say(a, "Strike is quick. Thrust is slow, but it goes through a guard. And raise your guard just as my blow comes, not before. That turns it aside, and leaves me open.");
  const c = await st.choose(["Guard up", "Later, Ser Rodrik"]);
  if (c === 1) {
    await st.say(a, "The yard will be here.");
    return;
  }
  const r = await st.duel(a, 3, { arm: "sword", shield: true, lesson: true });
  if (r === "won") {
    await st.say(a, st.has("rodrikLesson") ? "Better again. Go and bother somebody your own size." : "Better. Your feet finally caught up with your hands.");
    st.set("rodrikLesson");
  } else await st.say(a, "Practise the parry. Everything else follows from it.");
};

const theon = bout({
  key: "theon",
  level: 9,
  arm: "sword",
  hello: "Ward of Winterfell, same as you. Only I'm better at this. Watch.",
  again: "Again? You enjoy losing more than anyone I know. Apart from Robb.",
  win: "Lucky. Do not tell Robb.",
  lose: "Told you. Ironborn, remember. We do not sow.",
  gold: 300,
  need: (st) => (st.has("rider") ? null : "Off to see the maester? Everyone's always off to see the maester."),
});
const robb = bout({
  key: "robb",
  level: 12,
  arm: "sword",
  hello: "My father says a lord should never ask a man to do what he will not. So: me first.",
  again: "Grey Wind thinks you cheated last time. Grey Wind is not always right.",
  win: "Whatever you find down there, send a raven. I will come.",
  lose: "Father will want to hear about that one. Not from me.",
  gold: 500,
  need: (st) => (st.has("rider") ? null : "Father's been in the Great Keep all morning with Maester Luwin. Something's come from the Wall."),
});
const hallis = bout({
  key: "hallis",
  level: 10,
  arm: "spear",
  shield: true,
  hello: "No one walks into the Great Keep unchallenged. Not even you. Fancy proving it?",
  again: "Back for more? The keep's door isn't going anywhere.",
  win: "Pass, then. You would have anyway.",
  lose: "Not today.",
  gold: 300,
});
const torrhen = bout({
  key: "torrhen",
  level: 11,
  arm: "spear",
  shield: true,
  hello: "Cold morning for a challenge. Good. It sharpens things.",
  again: "Still cold. Still sharp.",
  win: "Sharp enough.",
  lose: "Come back when it's warmer. It's never warmer.",
  gold: 400,
});

const crow: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, "The Night's Watch is always looking for good men. And bad ones, mostly. Take the black?");
  const c = await st.choose(["Yes", "No"]);
  if (c === 0) await st.say(a, `Good ${lad(st)}. Wrong answer, but good ${lad(st)}.`);
  else await st.say(a, "Aye. Nobody does, until they do.");
};

const mikken: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "mikken", ["Mikken. I make what you hit people with, and what you hide behind while they hit you back.", "Back again? Mind the sparks.", "The castle wants horseshoes, nails, and arrowheads, and all of them yesterday."]));
  const s = st.s;
  const opts: { text: string; note?: string; v: string }[] = [];
  if (!s.shield) opts.push({ text: "A shield in your colours", note: "600 gold · blocks take less out of you", v: "shield" });
  if (s.arm !== "longsword") opts.push({ text: "A castle-forged longsword", note: st.has("joryBeaten") ? "1,800 gold · hits harder" : "Once Jory has seen you hold a blade", v: "longsword" });
  opts.push({ text: "Just looking", v: "no" });
  const c = await st.choose(opts.map(({ text, note }) => ({ text, note })));
  const v = opts[c]!.v;
  if (v === "shield") {
    if (s.gold < 600) return st.say(a, "Six hundred. I don't do favours, I do shields.");
    st.gold(-600);
    s.shield = true;
    st.game.me.shield = true;
    st.ui.toast("A shield, painted in your colours.", "Made");
    await st.say(a, "Hold it like you mean it. A shield held like an apology gets you killed.");
  } else if (v === "longsword") {
    if (!st.has("joryBeaten")) return st.say(a, "Beat Jory first. I'm not making a castle-forged blade for somebody who can't hold the one they've got.");
    if (s.gold < 1800) return st.say(a, "Eighteen hundred, and it's cheap at that.");
    st.gold(-1800);
    st.arm("longsword", "A castle-forged longsword");
    await st.say(a, "Two hands when you need them. One when you don't. Bring it back nicked and I'll know what you've been doing.");
  }
};

const farlen: Scene = async (st, a) => {
  if (!a) return;
  const alive = living(st.s);
  if (st.has("rider") && alive.length < 2) {
    await st.say(a, alive.length ? "One beast's not much on the long roads. One of my bitches whelped a fortnight back. I'd let a pup go to a good home for three hundred." : "No beast at your heel? That's no way to ride. One of my bitches whelped a fortnight back. Three hundred, and he's yours.");
    const c = await st.choose([{ text: "Take a hound pup", note: "300 gold" }, { text: "Not now" }]);
    if (c === 0) {
      if (st.s.gold < 300) return st.say(a, "Come back with the coin.");
      st.gold(-300);
      await st.newBeast("hound");
      await st.say(a, "Feed him before you feed yourself, and he'll die for you. Try not to let him.");
    }
    return;
  }
  await st.say(a, turn(st, "farlen", ["The hounds like you. That's either a good sign or you've got sausage in your pocket.", "Thirty hounds, and every one of them thinks it's the clever one.", "Lord Eddard's direwolf won't come near the kennels. The hounds won't go near it either. Suits everyone."]));
};

// ---------------------------------------------------------------------------------------------
// The Great Hall

const poole: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "poole", ["Vayon Poole, steward. If you need a bed, a horse, or bandages, I have all three, and I'll thank you not to bleed on the rushes.", "Bandages? I keep a store. The yard goes through them like bread."]));
  const c = await st.choose([{ text: "Bandages", note: "3 for 150 gold" }, { text: "Nothing, thank you" }]);
  if (c === 0) {
    if (st.s.gold < 150) return st.say(a, "Not for nothing, I'm afraid.");
    st.gold(-150);
    st.give("bandage", 3, "3 bandages");
  }
};

const guest: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("guestMet")) {
    await st.say(a, turn(st, "guest", ["Still asking about ravens?", "I am only passing through. So, I think, are you."]));
    return;
  }
  await st.say(a, "You have not seen me. I have not seen you.");
  await st.say(a, "I am told you ask a great many questions about ravens. I would stop.");
  const c = await st.choose(["Who are you?", "Is that a threat?", "Say nothing"]);
  if (c === 0) await st.say(a, "Nobody you need to remember. There is a chain around this realm, grey and very old, and some of us are only links in it.");
  else if (c === 1) await st.say(a, "It is advice. The threats come later, from people less polite than me.");
  else await st.tell("The guest watches you a while longer, then goes back to his ale.");
  st.set("guestMet");
};

// ---------------------------------------------------------------------------------------------
// The Great Keep: Lord Eddard

const eddard: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("rider")) {
    await st.say(a, "Maester Luwin tells me he has a rider in mind. Go and hear him out, and then come back to me.");
    return;
  }
  if (st.s.sigils.includes("wolf")) {
    await st.say(a, turn(st, "eddard", ["Ride to Riverrun. Catelyn holds the Trout Sigil, and she is a harder judge than I am.", "The man who passes the sentence should swing the sword. Remember that, wherever you ride.", "Winter is coming. Ride before it does."]));
    return;
  }
  await st.say(a, "Winter is coming, and it does not care how ready you are. Show me you are anyway.");
  const c = await st.choose(["I'm ready, my lord", "Not yet"]);
  if (c === 1) {
    await st.say(a, "Then go and get ready. Rodrik, Jory, Theon, my son: the yard has teachers enough.");
    return;
  }
  const wolf = st.actor("ned-wolf");
  st.arm_foe(a, 15, "longsword", false);
  const foes = [a];
  if (wolf) {
    st.arm_foe(wolf, 12);
    foes.push(wolf);
  }
  const r = await st.fight(foes, { duel: true });
  if (wolf) {
    wolf.team = "none";
    wolf.down = false;
    wolf.hp = wolf.maxHp;
  }
  if (r === "won") {
    await st.say(a, "The wolf yields. You have earned the Wolf Sigil, and the road south with it.");
    st.sigil("wolf");
    st.gold(1500);
    await st.say(a, "Ride to Riverrun. Catelyn holds the Trout Sigil, and she is a harder judge than I am.");
  } else await st.say(a, "Not yet, then. There is no shame in it. Come back when the yard has taught you more.");
};

// ---------------------------------------------------------------------------------------------
// The godswood

const septa: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "septa", ["Stand before a heart tree and you may feel watched. You are.", "I keep the Seven, child. But I come here too. Don't tell the High Septon.", "The pool never freezes. Lord Eddard cleans his sword in it, after."]));
};

const heartTree: Scene = async (st) => {
  await st.tell("The heart tree's face is long and sorrowful, carved so deep that the red sap has run from its eyes like tears, and frozen there.");
  const c = await st.choose(["Kneel and pray", "Leave it be"]);
  if (c === 0) {
    await st.tell("You kneel in the snow. The old gods do not answer, as far as anyone has ever been able to tell. You feel better anyway.");
    st.heal();
    st.ui.toast("You and your beasts are rested.", "The old gods");
  }
};

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
const cairn: Scene = async (st) => {
  const gone = st.s.beasts.filter((b) => !b.alive);
  await st.tell("A cairn of grey stones under the sentinel pines, with frost in every gap.");
  for (const b of gone) await st.tell(`${b.name}, ${KIND[b.kind].name.toLowerCase()}. Fell to ${b.fell?.to ?? "a foe"}, on the ${ordinal(b.fell?.day ?? 1)} day.`);
};

// ---------------------------------------------------------------------------------------------
// The Wolfswood

const hunter: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("towerDone")) {
    await st.say(a, turn(st, "hunter", ["I'm raising the pups. Lord Eddard says I'm soft. Lord Eddard's right.", "Stay on the road after dark. The wolves aren't the worst thing out here any more."]));
    return;
  }
  if (st.has("towerBurned")) {
    await st.say(a, "It's done. I don't want to talk about it.");
    return;
  }
  if (st.has("towerAsked")) {
    await st.say(a, "The broken tower's east of the road, in the clearing. Look first. Please.");
    return;
  }
  await st.say(a, "Harwin. I hunt for the castle, when there's anything left to hunt.");
  await st.say(a, "There's a broken tower east of the road. Nobody goes up there since autumn. We hear it at night.");
  await st.say(a, "The lads want to burn it out. I want somebody to look first.");
  const c = await st.choose(["I'll look first", "Burn it out"]);
  if (c === 0) {
    st.set("towerAsked");
    await st.say(a, "Gods keep you. It's off the road to the east, in the clearing. You can't miss it. Well. You can, but don't.");
  } else {
    st.set("towerBurned");
    await st.tell("By evening there is black smoke above the trees east of the road, a smell like a tannery, and then nothing at all.");
    await st.say(a, "There. It's done. Here's the bounty the castle put on it. I hope you sleep.");
    st.gold(400);
    st.standing("stark", -14);
  }
};

const brokenTower: Scene = async (st) => {
  if (st.has("towerBurned")) {
    await st.tell("Smoke-black stones, and a smell that has not gone. Whatever was in there is not any more.");
    return;
  }
  if (st.has("towerDone")) {
    await st.tell("The straw under the broken stair is cold now. Somebody has left a haunch of venison by the door anyway.");
    return;
  }
  if (!st.has("towerAsked")) {
    await st.tell("A broken tower in a clearing, its top fallen in. Something has been dragging bones in and out of the doorway.");
    return;
  }
  await st.tell("Inside, in the straw under the broken stair, a she-wolf lies dead with a stag's antler in her throat.");
  await st.tell("Five pups are pressed against her, grey and blind and hungry. One of them has its eyes open, and it is looking straight at you.");
  st.set("towerDone");
  st.standing("stark", 14);
  const c = await st.choose(["Take the pup with its eyes open", "Leave them for Harwin to raise"]);
  if (c === 0) {
    await st.newBeast("pup");
    await st.tell("It is very small and very warm, and it bites your thumb hard enough to draw blood. Then it goes to sleep in your cloak.");
  } else await st.tell("You fetch Harwin. He takes all five, wrapped in his cloak, and for a long time he does not say anything at all.");
};

const bandits: Scene = async (st) => {
  if (st.has("bandits")) return;
  const b1 = st.actor("bandit-1");
  const b2 = st.actor("bandit-2");
  if (!b1 || !b2) return;
  const me = st.game.me;
  st.face(b1, me);
  st.face(b2, me);
  st.emote(b1, "!", "#b0402c");
  await st.say(b1, "Purse or throat. Choose quickly, it is cold.");
  const c = await st.choose([{ text: "Throw them your purse", note: "500 gold" }, { text: "Throat, then" }, { text: "Run for it" }]);
  if (c === 0) {
    st.gold(-Math.min(500, st.s.gold));
    await st.say(b2, "Wise. Off you go, and don't come back this way.");
    st.set("bandits", "paid");
    leave(st, [b1, b2]);
    return;
  }
  if (c === 2) {
    await st.tell("You run. They don't follow far: it is cold, and you are not worth it yet.");
    delete st.s.flags["trig:bandits"];
    const [tx, ty] = st.game.myTile();
    st.game.walkTo(me, tx, ty - 5);
    return;
  }
  st.arm_foe(b1, 4, "axe", false);
  st.arm_foe(b2, 5, "spear", false);
  const r = await st.fight([b1, b2], { flee: true });
  if (r === "won") {
    await st.say(b2, "Enough! Take the road, it is not worth my life.");
    await st.tell("The bandits are beaten and at your mercy.");
    const m = await st.choose(["Spare them", "Finish it"]);
    if (m === 0) {
      await st.tell("You let them live. They will remember which of you decided that.");
      st.standing("stark", 8);
      st.set("bandits", "spared");
      leave(st, [b1, b2]);
    } else {
      await st.tell("You finish it. They do not get up.");
      st.standing("stark", -22);
      st.set("bandits", "killed");
      leave(st, [b1, b2], false);
    }
    await st.tell("Their purse is lighter than yours was. Still.");
    st.gold(250);
  } else if (r === "lost") await st.carriedOff();
  else {
    await st.tell("You get clear. They don't follow far.");
    for (const b of [b1, b2]) b.team = "none";
    delete st.s.flags["trig:bandits"];
  }
};

const outrider: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("outrider")) {
    await st.say(a, "Gods keep you. I mean it.");
    return;
  }
  await st.say(a, "You are the rider out of {seat}. Turn back.");
  await st.say(a, "There are men on this road who are not taking tolls any more. They are taking whatever they like.");
  const c = await st.choose(["I'm going on", "What did you see?"]);
  if (c === 1) await st.say(a, "Burnt holdfasts. A whole village walked off into the snow and left their doors open. And tracks going north that weren't made by any boot I know.");
  await st.say(a, "Then keep your steel where your hand is. Gods keep you.");
  st.set("outrider");
};

const wolfswoodHello: Scene = async (st) => {
  await st.wait(0.6);
  await st.tell("The Wolfswood: old pines, deep snow, and the road south running through it like a thread.");
};

// ---------------------------------------------------------------------------------------------
// Beasts that aren't yours

const greyWind: Scene = async (st) => {
  await st.tell(turn(st, "greywind", ["Robb's direwolf watches you with eyes like molten gold. He lets you scratch his ruff, once, and then he has had enough of you.", "Grey Wind yawns, enormously, and goes back to watching Robb."]));
};
const eddardsWolf: Scene = async (st) => {
  await st.tell("Lord Eddard's direwolf lies by the high seat, white as old snow. Its eyes follow you all the way across the room.");
};
const corvid: Scene = async (st) => {
  await st.tell(turn(st, "raven", ['The raven tilts its head at you. "Corn," it says. "Corn."', "The raven looks at your hands, sees nothing in them, and loses interest.", 'The raven says something that sounds very like "Winter".']));
};

// ---------------------------------------------------------------------------------------------
// The book

export const BOOK: Book = {
  scenes: {
    opening,
    nan,
    raven,
    luwin,
    jory,
    rodrik,
    theon,
    robb,
    hallis,
    torrhen,
    crow,
    mikken,
    farlen,
    poole,
    guest,
    eddard,
    septa,
    "heart-tree": heartTree,
    cairn,
    hunter,
    "broken-tower": brokenTower,
    bandits,
    outrider,
    "wolfswood-hello": wolfswoodHello,
    "beast:greywind": greyWind,
    "beast:ned-wolf": eddardsWolf,
    "beast:raven-1": corvid,
    "beast:raven-t": corvid,
    "beast:raven-g": corvid,
  },
  marks: {
    nan: (s) => (!s.flags.opened ? "!" : null),
    luwin: (s) => (!s.flags.rider ? "!" : null),
    jory: (s) => (s.flags.rider && !s.flags.joryBeaten ? "!" : null),
    rodrik: (s) => (s.flags.rider && !s.flags.rodrikLesson ? "?" : null),
    eddard: (s) => (s.flags.joryBeaten && !s.sigils.includes("wolf") ? "!" : null),
    hunter: (s) => (!s.flags.towerAsked && !s.flags.towerBurned ? "?" : null),
    guest: (s) => (!s.flags.guestMet ? "?" : null),
    farlen: (s) => (s.flags.rider && living(s).length === 0 ? "!" : null),
    outrider: (s) => (!s.flags.outrider ? "?" : null),
  },
  gates: {
    "to-south": async (st) => {
      if (st.has("joryBeaten")) return true;
      const j = st.actor("jory");
      if (!j) return true;
      st.face(j, st.game.me);
      if (!st.has("rider")) {
        await st.say(j, st.has("heardTheRaven") ? "Maester Luwin wants you up in his turret first. Go on." : "Maester Luwin's looking for you. Go on.");
        return false;
      }
      return joryDuel(st, j);
    },
    "wolfswood-south": async (st) => {
      await st.tell("The road runs on south, out of the trees, toward Moat Cailin and the Neck, and Riverrun beyond.");
      st.ui.banner("The tale goes on", "Moat Cailin and the south are still being written");
      await st.tell("This is as far as the tale goes for now. Winterfell is behind you, and the Wolfswood is yours to roam.");
      return false;
    },
  },
  arrive: (st, place, first) => {
    if (st.running) return;
    if (place.id === "chamber" && !st.has("opened")) void st.run("opening");
    else if (place.id === "yard" && st.has("opened") && !st.has("heardTheRaven")) void st.run("raven");
    else if (first && place.id === "wolfswood") void st.run("wolfswood-hello");
  },
  sigils: SIGILS,
};
