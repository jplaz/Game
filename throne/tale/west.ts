/*
 * The West: Millford burned and emptied, Wren's count, the corn under the hill and the man in
 * grey who keeps it; Ser Jaime and the Lion Sigil in the Golden Gallery; Yara Greyjoy, the
 * iron price, and the Kraken Sigil on the quay at Pyke.
 */
import type { Place } from "../place";
import type { Tale } from "../realm";
import type { Scene, Story } from "../story";
import { RIVER_LOOKS } from "../areas/riverlands";
import { bout, holder, leave, turn } from "./common";

const crow: Scene = async (st) => {
  await st.tell(turn(st, "west-crow", ["A crow on a burned rafter, very pleased with itself.", "The crow has found the one sack of corn they missed, and is not sharing."]));
};

// ---------------------------------------------------------------------------------------------
// Millford

const wrenMillford: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("sawTheBurning")) {
    await st.say(a, turn(st, "wren-wait", ["The working's up the hill. I'll come in behind you. I'm not brave, I'm just tired of not knowing.", "Go on. I want to see their faces when somebody finally counts it all."]));
    return;
  }
  await st.tell("A girl sits on the well's edge with a slate on her knee, writing. She doesn't look up.");
  await st.say(a, "Thirty-eight. Thirty-nine. Forty. That's the last of it. Forty loads out of our mill, and I counted every one onto their wagons myself, because the man paying asked me to.");
  await st.say(a, "Wren. I'm Wren. You're not one of them, are you. They don't wear colours.");
  const c = await st.choose(["Who were they?", "What happened here?", "Where did the wagons go?"]);
  if (c === 0) await st.say(a, "Men in grey. They paid for the corn in new silver, every sack. Then they came back at night for the silver, and they brought torches, and they told us to walk. So we walked.");
  else if (c === 1) await st.say(a, "They emptied it first. That's the thing. Nobody burns a village after they've emptied it, unless they want it to look like nobody emptied it.");
  else await st.say(a, "Up the hill. Into the old working, where the gold ran out a hundred years ago. Forty loads went in. Nothing's come out.");
  await st.say(a, "There's no gold in that hill. There's our corn. I'd like to see it. I'd like somebody with a sword to see it first.");
  st.set("sawTheBurning");
  st.ui.toast("The old working is up the hill, behind the village.", "Millford");
};

/** In the hill: the corn, the grey link, and the man who keeps them. */
const intoTheHill: Scene = async (st) => {
  const g = st.game;
  await st.wait(0.4);
  await st.tell("Twenty paces in, the working stops smelling of rock and starts smelling of a granary.");
  const wren = st.spawn({ id: "wren-hill", name: "Wren", look: RIVER_LOOKS.wren, at: [6.5, 15], facing: 1 });
  await st.walk(wren, 7, 13);
  await st.say(wren, "You took your time. I've been to the end of it and back twice. Look at it. Look at all of it.");
  await st.tell("Sacks, stacked to the roof of every gallery, dry and sound and marked in chalk. Over the stores, nailed to a pit prop, one link of chain: not gold, not silver. Grey iron.");
  await st.say(wren, "Ours are the ones with the millwheel. The rest came from every village between here and the Golden Tooth. I've been counting.");
  const c = await st.choose(["Carry it back to the villages", "Burn it where it stands", "Leave it. Let them think nobody knows"], "What becomes of it?");
  st.set("hillChoice", ["returned", "burned", "left"][c]!);
  const grey = st.spawn({ id: "grey-hill", name: "A man in grey", look: RIVER_LOOKS.grey, at: [6.5, 3.8], facing: 0, arm: "sword" });
  await st.walk(grey, 6.5, 7);
  st.face(grey, g.me);
  await st.say(grey, "This is held for the winter, by people who can count, against people who cannot. Walk out, and forget the way.");
  st.arm_foe(grey, 13, "sword", true);
  const r = await st.fight([grey]);
  if (r !== "won") {
    st.remove("wren-hill");
    st.remove("grey-hill");
    if (r === "lost") await st.carriedOff();
    return;
  }
  await st.tell("He goes down without a sound, the way he seems to have done everything else.");
  leave(st, [grey], false);
  if (c === 0) {
    await st.say(wren, "Back where it came from. Every sack. I'll get the carters; they owe me, and they're more frightened of me than of anybody in grey.");
    st.standing("tully", 6);
    st.standing("lannister", -8);
  } else if (c === 1) {
    await st.tell("The working burns for three days. You can see the smoke from Lannisport. Nobody who held it for the winter is going to eat it now. Nobody else is, either.");
    st.standing("lannister", -4);
    st.standing("stark", -4);
  } else {
    await st.say(wren, "Leave it? All right. Let them think it's safe. Let them come back for it. I'll be counting who does.");
    st.standing("lannister", 4);
  }
  await st.say(wren, "Lords burn corn. Lords steal it. Nobody I ever heard of kept it. Whoever these are, they can read, and they're getting ready for a very long winter.");
  await st.say(wren, "The carters drink at the inn at the Crossroads, and carters hear everything. Find me there.");
  st.remove("wren-hill");
  st.set("hill");
  st.s.xp += 50;
  st.ui.toast("Wren will be waiting at the Crossroads Inn.", "The old working");
};

const millfordHello: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell("Millford, on the gold road: a mill, a dozen houses, a well. All of it burned, and none of it recently enough to still be smoking. Except it is.");
};

// ---------------------------------------------------------------------------------------------
// Lannisport

const addam = bout({
  key: "addam",
  level: 15,
  arm: "sword",
  shield: true,
  hello: "Ser Addam Marbrand. Ser Jaime will want to know if you're worth his time. Shall we find out?",
  again: "Again? You have the look of somebody who learns. That's rarer than courage.",
  win: "Well done. Go and lose to Jaime now; it's the custom.",
  lose: "Not today. Ser Jaime would have been unkind. I am merely accurate.",
  gold: 260,
});

const captain: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "captain", [
    "The Lady Joanna, out of Lannisport, wine for Pyke and anything else that pays. When you want to sail, tell the map. I'll pray; you pay.",
    "The ironborn don't sink merchant cogs any more. Not since Lord Balon's last rebellion. Mostly. I pray on the mostly.",
    "A grey cog went out of here in the summer, low in the water, no name on her stern. The harbourmaster asked her master what she carried. He said: the future. Then he paid the harbour dues in new silver.",
  ]));
};

const jaime = holder({
  sigil: "lion",
  house: "lannister",
  level: 18,
  arm: "longsword",
  hello: [
    "A sigil-rider. How exciting. We've had three this year. One of them is still in the infirmary, and one of them is a septon now.",
    "You've come a long way to be disappointed. Tell me, before we start: do you know what they call me in King's Landing?",
  ],
  test: async (st, a) => {
    const c = await st.choose(["Kingslayer", "Ser Jaime", "I don't care what they call you"], undefined, a);
    if (c === 0) await st.say(a, "Honest. I like honest. It's so rare in this family that we keep it in a cabinet.");
    else if (c === 1) await st.say(a, "Polite. Polite is how people talk to me just before they put a knife in. Keep your hands where I can see them.");
    else await st.say(a, "Oh, good. Neither do I. Nobody believes that, but it's true.");
    return true;
  },
  ready: "The Lion Sigil is on my belt. Come and take it, if you can. Nobody can. But do come.",
  win: [
    "Well. That's never happened. Well, it's happened once. I was twelve.",
    "Take it. Father will be furious. That's almost worth losing for.",
    "Pyke is a week by sea from the harbour; the Lady Joanna sails when you tell her to. And Highgarden's down the Ocean Road. Tell Lord Tarly I said hello. He'll hate that.",
  ],
  lose: "You'll do better next time. That's what I tell everyone. It's usually a lie.",
  after: [
    "Back already? Don't tell me you've lost it. Father would never let me hear the end of it, and he'd never let you hear anything at all.",
    "My sister rules King's Landing. Well. My father rules it. My sister thinks she does. You'll meet her. Bring a shield.",
    "The grey men on the gold road? Not ours. We burn villages in red. Nobody in this family has ever been ashamed of a colour.",
  ],
  gold: 2200,
});

// ---------------------------------------------------------------------------------------------
// Pyke

const yara = holder({
  sigil: "kraken",
  house: "greyjoy",
  level: 20,
  arm: "axe",
  hello: [
    "A greenlander on Pyke. Brave, or lost. Usually lost.",
    "You want the Kraken Sigil. Everybody wants something from the ironborn, and nobody ever wants to pay the iron price for it.",
  ],
  test: async (st, a) => {
    const c = await st.choose(["Pay the iron price", { text: "Pay the gold price", note: "she won't take it" }, "Ask about the grey ships"], undefined, a);
    if (c === 1) {
      await st.say(a, "Gold? Gold is for greenlanders and Lannisters. We pay the iron price, or we don't pay. Try again when you mean it.");
      return false;
    }
    if (c === 2) {
      await st.say(a, "Grey ships. We took one off Fair Isle in the summer: a fat cog, no name, low in the water. Corn, and nothing else, all the way to the keel.");
      await st.say(a, "Her crew had grey links on cords round their necks. They went over the side rather than talk. I respect that, a little. Then I sold the corn.");
      st.set("yaraGrey");
    }
    return true;
  },
  ready: "The iron price, then. On the quay, with the sea watching. If you go in, I'm not pulling you out.",
  win: [
    "Ha! You fight like an ironborn with manners. It's a horrible combination. Take the kraken.",
    "What is dead may never die. But it can lose a duel on its own quay, apparently. Don't tell my father.",
  ],
  lose: "Dry yourself off, greenlander. You'll be back. You have the look.",
  after: [
    "Come back with a ship of your own and I'll take you reaving. You'd hate it. You'd be good at it.",
    "My father sits in the Seastone Chair and waits for the world to come to him. I'd rather go to the world, axe first.",
    "The grey cog's corn fed Pyke through the spring. Somebody was keeping it for the winter. Somebody's winter is going to be hungrier than they planned.",
  ],
  gold: 2400,
});

const reaver = bout({
  key: "reaver",
  level: 16,
  arm: "axe",
  shield: true,
  hello: "A greenlander with a sword! Want to see how we fight on Pyke? It's like how you fight, but wetter.",
  again: "Again? You're not dead yet. Let's fix that. Ha! Joking. Mostly.",
  win: "Ow. Good. Go and fight Yara. I want to watch.",
  lose: "Ha! Into the sea with you. No? Fine. Next time.",
  gold: 280,
});

const priest: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "priest", ["What is dead may never die.", "The Drowned God takes us all. Some of us he gives back. You, greenlander, he hasn't decided about."]));
  const c = await st.choose(["Be drowned, a little", "No, thank you"]);
  if (c === 0) {
    await st.tell("He pushes your head under the sea and holds it there until the cold goes through you like a sword, and lets you up gasping. You feel, astonishingly, much better.");
    st.heal();
    st.ui.toast("You and your beasts are rested.", "Drowned");
  } else await st.say(a, "Hm. The Drowned God is patient. He has all the water in the world.");
};

// ---------------------------------------------------------------------------------------------

function arriveWest(st: Story, place: Place, first: boolean): boolean {
  if (place.id === "working" && st.has("sawTheBurning") && !st.has("hill")) {
    void st.run("into-the-hill");
    return true;
  }
  if (place.id === "goldroad" && first) {
    void st.run("millford-hello");
    return true;
  }
  return false;
}

export const TALE: Tale = {
  scenes: {
    "wren-millford": wrenMillford,
    "into-the-hill": intoTheHill,
    "millford-hello": millfordHello,
    addam,
    captain,
    jaime,
    yara,
    reaver,
    priest,
    "beast:m-raven": crow,
  },
  marks: {
    "wren-millford": (s) => (!s.flags.sawTheBurning ? "!" : null),
    jaime: (s) => (!s.sigils.includes("lion") ? "!" : null),
    yara: (s) => (!s.sigils.includes("kraken") ? "!" : null),
    captain: () => "?",
  },
  arrive: arriveWest,
};
