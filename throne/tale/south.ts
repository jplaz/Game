/*
 * The south and the east: Highgarden (Lord Tarly's longsword, Lady Olenna's tongue, and six
 * hundred wagons of corn gone north under grey canvas), the Bloody Gate (Bronze Yohn, Ser Lyn and
 * his sword, a clansman who has seen grey men on the high road), the Water Gardens (the Red Viper,
 * his daughter, and a prince whose ravens come late), Storm's End (Lord Stannis and the onion
 * knight's fingers, and an old maester with a grey link in his sleeve), and Dragonstone (a queen,
 * her champion, and something warm asleep on a rock).
 */
import type { Actor } from "../actors";
import type { Place } from "../place";
import type { Tale } from "../realm";
import type { Save } from "../save";
import type { Scene, Story } from "../story";
import { bout, holder, holds, lad, living, turn } from "./common";

/** Somebody with something on their mind: "?" until you've heard it. */
const clue = (id: string) => (s: Save) => (s.flags[`heard:${id}`] ? null : "?");
/** One of the nine: "!" until their sigil is yours. */
const nine = (sigil: string) => (s: Save) => (s.sigils.includes(sigil) ? null : "!");

// ---------------------------------------------------------------------------------------------
// Highgarden

const tarly = holder({
  sigil: "rose",
  house: "tyrell",
  level: 19,
  arm: "longsword",
  hello: [
    "Randyll Tarly. I hold the Rose Sigil for Lord Mace, who would hold it himself if he could be trusted not to put it down somewhere.",
    "You will have heard I am hard. I am. The Reach is soft, and somebody has to be the stone in the peach.",
    "My terms are simple. Steel, on this lawn, no tricks and no speeches. If you are standing when I have finished, the rose is yours.",
  ],
  ready: "Longswords. I will not go easy, and I will not go slow.",
  win: [
    "...Hm. Again, and I would have had you. But there is no again in war, and you know it. Good.",
    "The Rose Sigil. Lady Olenna will say she knew you would. She says that about everything, afterwards.",
    "Storm's End is east along the Kingswood road, and Dorne is south over the Boneway. Lord Stannis is like me, except that nobody likes him. Prince Oberyn is nothing like me, and everybody does. Neither of those is a compliment.",
  ],
  lose: "Get up. You dropped your guard to the left three times. The fourth time I stopped counting. Come back when you have stopped doing it.",
  after: [
    "Storm's End, or Sunspear. Go to Stannis first if you want to be told the truth, and to Oberyn first if you want to enjoy yourself.",
    "Dickon tells me you beat him too. Good. It will do him good, once the bruises go down.",
    "Six hundred wagons of our corn went north-east in the autumn, under grey canvas. Lord Mace sold it. I would have hanged the buyers. Lady Olenna counted them; ask her.",
    "Dragonstone, they say, has something on it that breathes fire. I don't believe it. I would like to be there when it's proved, with a crossbow.",
  ],
  gold: 2300,
});

const dickon = bout({
  key: "dickon",
  level: 14,
  arm: "sword",
  shield: true,
  hello: "Dickon Tarly. Father says I should fight anybody who'll have me, and lose to nobody. I manage the first half. A bout?",
  again: "Again? Father's watching. Try to make me look good. Not too good; he'll notice.",
  win: "Seven hells. Don't tell Father. He'll know anyway. He always knows.",
  lose: "Ha! Father, did you see? ...He didn't see.",
  gold: 240,
});

const olenna: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:olenna")) {
    await st.say(a, "So you're the rider. Sit, if you like. There isn't room. I'm told you collect sigils. At my age one collects grudges; they keep better, and nobody comes to take them off you.");
    await st.say(a, "Lord Tarly holds the rose for us. He is the only man in the Reach who can be trusted to hold anything without dropping it, sniffing it, or selling it to somebody.");
    const c = await st.choose(["Selling it?", "What do you know about grey wagons?", "Your roses are lovely"], undefined, a);
    if (c === 2) {
      await st.say(a, "They are, aren't they. Four thousand of them, and every one with better manners than my son's bannermen. Now ask me what you came to ask.");
    }
    await st.say(a, "In the autumn, men in grey came up the Mander with letters of credit nobody could fault, and bought six hundred wagonloads of our grain. My son sold it to them. He was very pleased. He is always very pleased right before something terrible happens.");
    await st.say(a, "Six hundred wagons. Nobody needs that much corn, unless they know something about the winter that the rest of us don't. Or unless they mean to be the only ones with any when it comes.");
    await st.say(a, "They went north-east, toward the kingsroad, and no device on any of them. If you find out who they are, do tell me. I'd so like to send them something.");
    st.set("heard:olenna");
    return;
  }
  await st.say(a, turn(st, "olenna", [
    "Still here? Go and hit something. Tarly's on the lawn, looking for a reason.",
    "My son thinks the grey men were merchants. My son thinks the sun comes up because he's awake.",
    "King's Landing is a sewer with a throne in it. You'll end up there; everyone does. Take a cloak, and something to hold over your nose.",
    "Margaery likes you. That should worry you. Margaery likes everyone she might need later.",
    "Stannis Baratheon is the only honest man in the Seven Kingdoms. That's why nobody can stand him.",
  ]));
};

const margaery: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "margaery", [
    "Margaery Tyrell. You must be the rider. Grandmother's been looking forward to you; she's run out of people to be rude to.",
    "Highgarden feeds half the realm. Half the realm never remembers that, until the harvest fails. Then they remember us very fondly.",
    "Grandmother counted the grey wagons as they went down the road. She counts everything. She'll tell you, if you sit with her. She likes you; I can tell, because she hasn't stopped talking.",
    `Ride carefully, ${lad(st)}. The south is warmer than the North, and the knives are smaller. That doesn't make them less sharp.`,
  ]));
};

const singer: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("hg-song")) {
    await st.say(a, "A sigil-rider! I could make you a song. Something with a chorus. For a small consideration, a very small one, I could put your name in the chorus.");
    const c = await st.choose([{ text: "A song, then", note: "25 gold" }, "Not today"]);
    if (c === 1) {
      await st.say(a, "Not today. They always say not today. And then they die in a ditch, unsung, and whose fault is that?");
      return;
    }
    if (st.s.gold < 25) {
      await st.say(a, "Ah. I see. Well, I'll sing it anyway, and you'll owe me. Everybody owes me. It's the only thing a singer can be sure of.");
    } else st.gold(-25);
    st.set("hg-song");
    await st.tell("He finds a note, loses it, finds a better one, and sings.");
    await st.say(a, "Oh, {name} rode down from the cold country, with snow still caught in the mane...");
    await st.say(a, "...and the lords of the south laid their sigils down, and the roses came out in the rain.");
    await st.say(a, "It needs work. They all need work. But you'll hear it in a tavern in Oldtown inside a year, and they'll get your name wrong. That's how you know you've made it.");
    return;
  }
  await st.say(a, turn(st, "hg-singer", [
    "I'm working on a second verse. In the second verse you die. Don't take it personally; it scans.",
    "Lady Olenna hates my singing. She says so, loudly, all the way through. I've never had a better audience.",
    "I sang for the grey men when they came through, the ones buying corn. Not one of them clapped. Not one of them smiled. Men who don't like music are planning something.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// The Bloody Gate

const royce = holder({
  sigil: "falcon",
  house: "arryn",
  level: 16,
  arm: "sword",
  shield: true,
  hello: [
    "Yohn Royce, of Runestone. My armor is bronze, and older than your house, and covered in runes that are meant to keep me safe. They have kept the Royces safe for a thousand years, give or take a Royce.",
    "Lady Lysa will not open the gate, and will not see you. She gave me the Falcon Sigil to keep because she trusts nobody else with it. She does not trust me either, but somebody had to hold it.",
  ],
  ready: "Sword and shield, here on the road, in front of the gate. My knights will watch. Try not to make it embarrassing for either of us.",
  win: [
    "Well fought. My grandfather's runes are less use than I was told. Don't tell him; he's in the crypt at Runestone, and he would be insufferable about it even there.",
    "Take the falcon, with my respect, which is harder to win.",
    "The high road goes back down to the Riverlands. Highgarden is south of them, Storm's End south and east, and King's Landing is wherever you were going in the end.",
  ],
  lose: "Back down the road with you, and get your wind back. The gate has been here a thousand years. It can wait for you a while longer.",
  after: [
    "Highgarden, if you haven't been. Lord Tarly holds the rose there, and holds it like a man holding a sword, because he is.",
    "Lady Lysa's maester has had nothing from the Wall in a year. He says the Watch has stopped writing. The Watch has never stopped writing. They write the way other men breathe.",
    "Mind the clansmen on the way down. They won't trouble a rider who beat me. Probably. Ride as if they might.",
  ],
  gold: 2000,
});

const corbray = bout({
  key: "corbray",
  level: 12,
  arm: "sword",
  shield: true,
  hello: "Ser Lyn Corbray. This is Lady Forlorn: Valyrian steel, and older than your kingdom. She wants to meet you. Shall I introduce you?",
  again: "Back for Lady Forlorn? She remembers you. She remembers everybody. She's very old.",
  win: "Hm. Lady Forlorn says she let you win. Lady Forlorn is a liar. So am I.",
  lose: "There. Now you've met her. Most people only meet her once.",
  gold: 200,
});

const clansman: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:clansman")) {
    await st.say(a, "Stone Crow. Don't reach for your sword, lowlander. If I wanted your horse, you'd be walking.");
    const c = await st.choose(["What do you want, then?", { text: "Pay him to talk", note: "40 gold" }, "Walk on"], undefined, a);
    if (c === 2) {
      await st.say(a, "Walk, then. Walk careful. The mountains have long memories, and short tempers.");
      return;
    }
    if (c === 1) {
      if (st.s.gold >= 40) {
        st.gold(-40);
        await st.say(a, "Ha. Lowlanders and their silver. Fine. Silver talks; so can I.");
      } else await st.say(a, "That's not forty. That's not anything. Keep it; I'll talk anyway. Nobody up here listens to me.");
    }
    await st.say(a, "Men in grey on the high road. Not knights; they don't ride like knights, and they don't fight. They go up to the Eyrie and down again, every new moon, with letters in oilcloth.");
    await st.say(a, "We stopped one, for his horse. He had grey iron rings on every finger and a satchel of letters with the Watch's black wax on them. Every one opened, and sealed again with grey over the black.");
    await st.say(a, "Our wise woman burned the lot. She said they stank of ravens, and that a man who reads another man's letters will read his bones next. I liked him less after that. I liked her more.");
    st.set("heard:clansman");
    return;
  }
  await st.say(a, turn(st, "clansman", [
    "The grey men still come. They pay the clans to look the other way now. The clans take the silver and look exactly where they please.",
    "The knights up there think the mountains are theirs because they built a wall across them. The mountains don't know about the wall.",
    "Go on, lowlander. Bronze Yohn's waiting for you to try him. He waits for everybody.",
  ]));
};

const raven: Scene = async (st) => {
  await st.tell(turn(st, "bg-raven", [
    "A raven on the rocks below the wall, a ring of grey iron on its leg. It looks at the gate, and then at you, and decides you are the less interesting of the two.",
    "The raven hops up the stones toward the gate, as if it has an appointment at the Eyrie, and you don't.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// The Water Gardens

const oberyn = holder({
  sigil: "viper",
  house: "martell",
  level: 22,
  arm: "spear",
  hello: [
    "Oberyn Martell. You've come all this way through the heat in all that wool. I admire it. I also pity it.",
    "You want the Viper Sigil. Of course you do. Everybody wants something from Dorne, and nobody ever wants to come here to get it.",
  ],
  test: async (st, a) => {
    if (st.has("oberynAsked")) return true;
    await st.say(a, "Before we dance, a question. Everybody in the Seven Kingdoms knows what happened to my sister Elia, in King's Landing, at the end of the war. Tell me who you think did it.");
    const c = await st.choose(["The knight who held the sword", "The lord who gave the order", "I don't know"], undefined, a);
    if (c === 0) await st.say(a, "The hand that held the sword. Yes. But a sword never decided anything in its life.");
    else if (c === 1) {
      await st.say(a, "Yes. Say that louder in King's Landing and see how long you remain a sigil-rider. I'd come and watch.");
      st.standing("martell", 4);
    } else await st.say(a, "Honest. Most people pretend. I like you a little less for it, and trust you a great deal more.");
    st.set("oberynAsked");
    return true;
  },
  ready: "The spear, then, here by the water where everyone can see. I will try very hard not to kill you. It's so tedious, explaining it afterwards.",
  win: [
    "Ha! Oh, that was good. That was very good. I have not been put on my back like that since... well. Since last night, but that was different.",
    "The Viper Sigil is yours. Wear it somewhere people can see it, and watch how they look at you. That's the best part of a viper.",
    "Storm's End is the other side of the Dornish Marches, and Dragonstone is beyond it, over the water. They say the girl there has a dragon. They say a lot of things. I hope it's true; it would be so nice to be surprised.",
  ],
  lose: "Up, up. You fought like a northerner: bravely, and in a straight line. Come back when you've learned to curve.",
  after: [
    "Storm's End next? Give Stannis my regards. He'll hate them. He hates all regards on principle.",
    "Dragonstone, then King's Landing. Bring me back something from the Red Keep. A Lannister would be nice. Any of them.",
    "My brother is worried about his ravens. My brother is always worried. This time I think he's right, and I hate that.",
    "Swim before you go. Everybody should swim in the Water Gardens once. Even northerners. Especially northerners; it's the only time you'll be warm.",
  ],
  gold: 2600,
});

const obara = bout({
  key: "obara",
  level: 17,
  arm: "spear",
  hello: "Obara Sand. My father's eldest, and his worst-tempered. You want to fight him? Fight me first, and see if you still want to.",
  again: "Again? Good. I was getting bored, and when I'm bored I find somebody to hit anyway.",
  win: "Huh. You're better than you look. You'd almost have to be.",
  lose: "Down you go. Don't get up too fast; the ground's the coolest thing in Dorne.",
  gold: 300,
});

const ellaria: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "ellaria", [
    "Ellaria Sand. Oberyn's. Or he's mine; we've never decided, and we've never needed to.",
    "He'll try to make you angry when you fight him. Don't let him. Angry people fight like Lannisters, and Lannisters lose to him.",
    "Have some wine. No? Wise. Have some water, then. Nobody in Dorne poisons water. It's far too precious.",
    "The prince his brother sits in that chair every day, watching the children in the pools, and thinking. He thinks so hard that sometimes I can hear it.",
  ]));
};

const doran: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:doran")) {
    await st.say(a, "Doran Martell, Prince of Dorne. Forgive me for not standing. My feet have made other arrangements.");
    await st.say(a, "I like to watch the children in the pools. The high-born and the low, all in the same water. It's the only place in the realm where nobody can tell which is which. Let me tell you something, since you've come so far.");
    await st.say(a, "When the Watch writes to Sunspear, the letter goes to King's Landing first. It always has; the Grand Maester's ravens fly from there. But this year every letter from the Wall has come a month late, with its seal pressed twice.");
    await st.say(a, "My maester noticed. My maester is a man who notices things, which is why I keep him. He wrote to the Citadel about it, and the Citadel wrote back and told him to notice less.");
    await st.say(a, "Somebody is reading the Watch's letters before the rest of us, rider, and deciding when we may have them. I would like to know who. I am a patient man. I would not like to be patient about this.");
    st.set("heard:doran");
    return;
  }
  await st.say(a, turn(st, "doran", [
    "My brother will fight you whether you're ready or not. Be ready.",
    "Patience is a weapon, rider. It's the only one that gets sharper with age.",
    "The ravens came late again this week. Seal pressed twice. I've started keeping them in a box. It is getting to be a large box.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// Storm's End

/** Lord Stannis's question: the smuggler who saved Storm's End. */
async function judgment(st: Story, a: Actor): Promise<boolean> {
  if (st.has("stannisJudged")) return true;
  await st.say(a, "When the Tyrells held this castle under siege, we were down to rats and boot leather. One night a smuggler ran their blockade with a boat full of onions and salt fish, and we lived to see it lifted.");
  await st.say(a, "He had been a smuggler twenty years before that night. A thief of the king's customs. Tell me: what did a just lord owe him?");
  const c = await st.choose(["A knighthood", "His fingers", "A knighthood, and his fingers", "Nothing: he saved you"], undefined, a);
  if (c === 2) {
    await st.say(a, "Yes. A good act does not wash out a bad one, nor a bad one a good. Each has its own reward.");
    await st.say(a, "He has lands on Cape Wrath now, and a knight's spurs, and the ends of four fingers fewer. He keeps the bones in a little bag round his neck, for luck. I have never understood that. I do not need to.");
    st.set("stannisJudged");
    st.standing("baratheon", 4);
    return true;
  }
  if (c === 0) await st.say(a, "And the twenty years of thieving? Gone, because he happened to be useful one night? Usefulness is not justice. Think again, and come back when you have.");
  else if (c === 1) await st.say(a, "And let the man who saved Storm's End go unrewarded? A lord who will not reward service will not have it for long. Think again.");
  else await st.say(a, "Nothing. You would let a debt go both ways at once and call it mercy. I do not forget, rider. Not the good, and not the bad. Think again.");
  return false;
}

const stannis = holder({
  sigil: "stag",
  house: "baratheon",
  level: 23,
  arm: "sword",
  hello: [
    "Stannis Baratheon. You want the Stag Sigil. My brother Robert would have given it to you for a song and a skin of wine, and called you a fine fellow, and forgotten your name by morning.",
    "I am not my brother. I give nothing I have not weighed. So you will weigh something for me first.",
  ],
  test: judgment,
  ready: "Swords, then. Here, in my hall. I do not hold back, and I do not expect you to.",
  win: [
    "...So. You have earned it. I will not pretend to be glad. I am not a man who pretends.",
    "The Stag Sigil. Do not lose it. I would take that personally.",
    "Dragonstone is a day across the bay. There is a girl there with a dragon, who thinks the realm is hers by blood. Blood. As if that settled anything.",
  ],
  lose: "You fought well enough to lose. That is not good enough. Come back when it is.",
  after: [
    "Dragonstone, if you mean to finish this. Take a boat from the coast, and a cloak; the girl's guards will not hand you either.",
    "King's Landing, in the end. Every road in this kingdom ends there, and so does most of what is wrong with it.",
    "Cressen tells me nothing, lately. He is old. I have told him so. He did not like it.",
    "Ser Davos says I should thank you. I have given you the sigil. That is the thanks.",
  ],
  gold: 2800,
});

const davos: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:davos")) {
    await st.say(a, "Davos Seaworth. Ser Davos, these days, which still makes my wife laugh.");
    await st.say(a, "You'll be going in to Lord Stannis. He'll ask you something before he lets you near that sigil. He always asks something. Lord Stannis likes a question with one right answer, and a man who can find it.");
    await st.say(a, "In the siege I brought the onions in. He knighted me for it. Then he took the ends of these four fingers, for the twenty years of smuggling before. A good deed doesn't wash out a bad one, he said, nor a bad one a good.");
    await st.say(a, "I keep the bones in a bag round my neck. For luck. Odd sort of luck, I grant you. But I'm still here, and most of the men I smuggled with aren't.");
    st.set("heard:davos");
    return;
  }
  await st.say(a, turn(st, "davos", [
    "He's a hard man, my lord. Hard and fair. You can't have the one without the other with him, and I wouldn't trade either.",
    "Onions. Never underestimate an onion. They kept five hundred men alive for a month, and they'll make a lord cry, which nothing else can.",
    "Old Cressen's been strange this autumn. Looks at the ravens like they owe him money. You might ask him why. Gently; he's old.",
  ]));
};

const cressen: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:cressen")) {
    await st.say(a, "Maester Cressen. I have served House Baratheon for fifty years, and taught three of its sons their letters. Two of them listened.");
    await st.say(a, "You are the rider. I have wanted to tell somebody this, and you are going places where it might do some good. Look.");
    await st.tell("From his sleeve he takes a single link of chain, on a cord: not gold, not silver, not any of the metals of his order. Grey iron.");
    await st.say(a, "It came from the Citadel in the spring, by raven, with an order. Letters from the Wall are to go on to King's Landing unopened, and are not to be read to Lord Stannis. Read, file, do not act. Wear this, and you will be told more.");
    await st.say(a, "I have not worn it. I have not told my lord, either. In fifty years I have never had an order not to show my lord a letter, and I find I am too old, and too frightened, to know which of those two is the cowardice.");
    await st.say(a, "Take that to King's Landing with you. Somebody there wears this link around his neck, and keeps the king's ravens. I would very much like to know his name, and I would very much like not to be the one who says it.");
    st.set("heard:cressen");
    return;
  }
  await st.say(a, turn(st, "cressen", [
    "I keep it in my sleeve still. I take it out at night and look at it. It does not get any lighter.",
    "The red woman watches me. She knows, I think. She knows a great many things, and is very pleased about all of them.",
    "Lord Stannis is a hard man to love, and an easy one to serve. I have done both, badly. Go well.",
  ]));
};

const brienne = bout({
  key: "brienne",
  level: 18,
  arm: "sword",
  shield: true,
  hello: "Brienne, of Tarth. Lord Stannis lets me train in his yard. His men don't like it. I don't need them to. A bout?",
  again: "Again. Good. Don't hold back because I'm a woman. Everyone tries that once.",
  win: "...Well fought. Truly. I'll be better next time. You will be too, I expect. That's how it's meant to work.",
  lose: "Yield. Good. Get up. Your feet were wrong. Your heart wasn't.",
  gold: 340,
});

const melisandre: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:melisandre")) {
    await st.say(a, "I have seen you in the flames, rider. For a year I have seen you there. A rider, and a road, and at the end of the road a warm room with no windows, and an old man in it, counting.");
    await st.say(a, "There is a chain in the fire, too. Not gold, not silver. Grey. It runs from the Wall to the sea, and every link of it is a letter that nobody was allowed to read.");
    const c = await st.choose(["Who is the old man?", "I don't believe in your flames"], undefined, a);
    if (c === 0) await st.say(a, "The flames show what they show. He wears a great many chains, and only one of them is grey. He keeps birds. He is very warm, and he is always cold.");
    else await st.say(a, "No? The flames believe in you. That will have to be enough for both of us.");
    st.set("heard:melisandre");
    return;
  }
  await st.say(a, turn(st, "melisandre", [
    "The night is dark, rider, and the winter will be darker. Someone is counting on that.",
    "Lord Stannis does not believe in my god. My god does not mind. My god is patient, and very hot.",
    "Your beast watches the fire. Beasts always do. They remember what it is for.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// Dragonstone

/** The queen's question, and then her champion. */
const daenerys: Scene = async (st, a) => {
  if (!a) return;
  const whelp = living(st.s).find((b) => b.kind === "whelp");
  if (holds(st.s, "dragon")) {
    await st.say(a, turn(st, "after:dragon", [
      "King's Landing, then. My family built that city, and the throne in it, out of swords and dragonfire. Go and see who is sitting on it now. Tell me if they look comfortable.",
      "Ser Barristan says you fight like a man who learned in the snow. He means it kindly. I think.",
      whelp ? `Look after ${whelp.name}. Dragons remember who fed them. They remember everything.` : "If you ever find a dragon's egg, rider, keep it warm. Warmer than you think. Then warmer than that.",
      "Missandei says the Watch's letters come late, sealed over in grey. Somebody in that city thinks they can choose what the realm knows. My family thought that too, once. Ask them how it ended.",
    ]));
    return;
  }
  if (!st.has("met:dragon")) {
    await st.say(a, "I am Daenerys Stormborn, of House Targaryen. Most people stop at the name. They see him first, and then they stop talking altogether.");
    await st.say(a, "You have come for the Dragon Sigil. My family held this rock for three hundred years before anybody had heard of your sigils. We will see if you can hold it for one afternoon.");
    if (whelp?.with) {
      await st.tell(`${whelp.name} has gone very still at your side, staring at the dragon on its rock. The dragon opens one eye. Something passes between them that is older than either of you.`);
      await st.say(a, "A whelp. You ride with a dragon whelp, and nobody told me? What is its name?");
      await st.me(`${whelp.name}.`);
      await st.say(a, `${whelp.name}. Good. A dragon should have a name it can be proud of. He has been watching ${whelp.name} since you stepped off the boat.`);
      st.standing("targaryen", 5);
    } else if (whelp) {
      await st.say(a, `Missandei tells me you keep a dragon whelp, and that you left it behind. ${whelp.name}, she says. Never leave a dragon behind, rider. It is the one thing they never forgive.`);
    }
    st.set("met:dragon");
  }
  if (!st.has("dsStood")) {
    const third = whelp?.with ? `Let ${whelp.name} go to him first` : living(st.s).some((b) => b.with) ? "With {beast} beside me" : "Look him in the eye";
    const c = await st.choose(["Kneel", "Stand", third], "Tell me, before anything: how would you stand before my dragon?", a);
    if (c === 0) {
      await st.say(a, "Kneel. Everyone kneels. He does not care. Kneeling people are simply lower down, and easier for him to reach.");
      st.set("dsStood", "kneel");
    } else if (c === 1) {
      await st.say(a, "Stand. Good. My family had three hundred years of men kneeling to us, and most of them were standing up inside. I would rather see it on the outside.");
      st.set("dsStood", "stand");
      st.standing("targaryen", 3);
    } else if (whelp?.with) {
      await st.tell(`${whelp.name} goes across the yard on stiff little legs, all the way to the black rock, and sits down in front of the dragon. The dragon lowers his head until his eye is as big as ${whelp.name}, and breathes out, very gently. ${whelp.name} breathes back. A puff of smoke, no bigger than a pipe's.`);
      await st.say(a, "Oh. Oh, look at that. He likes it. He doesn't like anything. He doesn't like me, most days.");
      st.set("dsStood", "whelp");
      st.standing("targaryen", 6);
    } else if (living(st.s).some((b) => b.with)) {
      await st.say(a, "You would stand beside your beast in front of a dragon. That is either love or very bad judgment. In my family we never could tell them apart.");
      st.set("dsStood", "beast");
      st.standing("targaryen", 3);
    } else {
      await st.say(a, "In the eye. Nobody does that. The last man who did it was a horse lord, and he was my husband, and he was not afraid of anything. It did not end well for him. It was magnificent, while it lasted.");
      st.set("dsStood", "eye");
      st.standing("targaryen", 3);
    }
  }
  const sb = st.actor("barristan");
  if (!sb) return;
  await st.say(a, "I do not fight duels myself. I have a champion for that. Ser Barristan Selmy served five kings in the Kingsguard, and has decided, at his age, to serve a queen. Beat him, and the Dragon Sigil is yours.");
  await st.say(sb, "Sword and shield, rider, in the yard, by the queen's leave. I am an old man. Do not let that make you careless. It has made a great many men careless, and most of them are dead.");
  const c = await st.choose(["I'm ready", "Not yet"]);
  if (c === 1) {
    await st.say(a, "Then go and be ready. We will be here. He will be here. He is always here.");
    return;
  }
  st.arm_foe(sb, 24, "sword", true);
  const r = await st.fight([sb], { duel: true });
  sb.team = "none";
  sb.down = false;
  sb.hp = sb.maxHp;
  if (r === "won") {
    await st.say(sb, "...Well struck. I have been beaten by better, but not lately, and not by many. Your Grace, I yield.");
    await st.say(a, "Ser Barristan has never yielded to anybody. You should be very proud, or very afraid. The Dragon Sigil is yours.");
    st.sigil("dragon");
    st.gold(3000);
    st.standing("targaryen", 10);
    await st.say(a, "King's Landing, then. Every road goes there in the end. Mine too, one day. I hope you're still standing when I arrive.");
  } else if (r === "lost") await st.say(sb, "Up, rider. You fought bravely. I have seen bravery die on its feet more times than I can count. Learn, and come back.");
  else await st.say(sb, "Yielded? No shame in it. The shame is in the ones who never do. Come back when you're ready.");
};

const barristan: Scene = async (st, a) => {
  if (!a) return;
  if (!holds(st.s, "dragon")) {
    await st.say(a, turn(st, "barristan", [
      "The queen will ask you something before she lets me fight you. Answer it honestly. She has heard every kind of flattery there is, in every language Missandei speaks, which is all of them.",
      "I served King Aerys. I served King Robert. I have served worse men than either, and one better. Talk to the queen, rider. It's her sigil, not mine. I only keep it sharp.",
    ]));
    return;
  }
  await st.say(a, turn(st, "barristan-after", [
    "You fought well. I would not say so if it were not true. I am too old to lie, and I was never any good at it.",
    "King's Landing. I spent forty years in that city. Watch the Red Keep's stairs, and the men who smile on them.",
    "The ravens, the queen tells me, come late, and sealed over in grey. In my day the Grand Maester kept the king's ravens. I wonder who keeps them now.",
  ]));
};

const missandei: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("heard:missandei")) {
    await st.say(a, "Missandei. I speak for the queen, when she wishes me to, in whichever tongue is needed. There are nineteen. The Common Tongue is the hardest; everybody in it says less than they mean.");
    await st.say(a, "A raven came for the queen in the summer, from the Wall. It was a year late. The ink had gone brown. The seal was the Watch's black wax, but somebody had lifted it with a warm knife, and sealed it again over the top in grey.");
    await st.say(a, "Under the grey, in a maester's small hand, two words: Not yet. The queen has asked me to read them to her eleven times. She does not like being told not yet.");
    st.set("heard:missandei");
    return;
  }
  await st.say(a, turn(st, "missandei", [
    "The queen is kinder than she sounds, and more dangerous than she looks. Both of those are useful.",
    "Valar morghulis, they say in Braavos. All men must die. And the answer is: valar dohaeris. All men must serve. I have done both, nearly.",
    "The grey seal had nothing pressed into it. No device. Whoever they are, they are proud of not being anybody.",
  ]));
};

const rakharo = bout({
  key: "rakharo",
  level: 19,
  arm: "sword",
  hello: "Rakharo, bloodrider of the queen. In the Dothraki sea we fight from the saddle. Here there are no horses, only rocks and this wet. I will fight you on my feet. It will be enough.",
  again: "Again? Good. A Dothraki who does not fight every day forgets which end of the arakh is which.",
  win: "Ha! You fight like a horse lord with no horse. That is a great compliment. Mostly.",
  lose: "Down! The grass would have been softer, rider. There is no grass here. I am sorry for you.",
  gold: 360,
});

/** The dragon on its rock. */
const dragon: Scene = async (st) => {
  const whelp = living(st.s).find((b) => b.kind === "whelp" && b.with);
  if (whelp && !st.has("ds-whelp-met")) {
    st.set("ds-whelp-met");
    await st.tell(`The dragon lifts his head as you come near, and looks past you, at ${whelp.name}. ${whelp.name} looks back. Neither of them blinks for a long time.`);
    await st.tell(`At last the dragon lays his head down again, and the rock under him ticks as it warms. ${whelp.name} trots back to your heel looking very pleased with itself.`);
    return;
  }
  await st.tell(turn(st, "ds-dragon", [
    "The dragon is asleep on his rock, or pretending. Steam rises off him in the rain. The stone under him is too hot to touch, and so, you suspect, is he.",
    "One eye opens. It is the colour of a forge fire, and as big as your head, and it looks at you the way you would look at a sheep. Then it closes again.",
    "He breathes out, slowly, and the air goes wavy in front of him. Somewhere in the yard a guard takes three steps back without being told.",
    holds(st.s, "dragon") ? "He does not open his eyes, but his tail moves, a little, as you go by. You choose to believe it is a greeting." : "The queen says he does not eat people. She says it in the voice of somebody who has had to say it before.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// Coming into each place, the first time

const WELCOME: Readonly<Record<string, string>> = {
  highgarden: "Highgarden: white walls, and inside them more roses than there are people in the North. The air is so warm and sweet it's very nearly rude. Somewhere a man is shouting at somebody about their footwork.",
  bloodygate: "The high road narrows to a pass between walls of rock, with a cold stream down the middle, and at the top of it a wall and a gate that nobody has ever forced. Banners of sky blue, and a great many crossbows.",
  sunspear: "The Water Gardens, a morning's ride from Sunspear: pink marble, clear pools, lemon trees, and a heat that comes up off the stone like a hand pressed flat on your chest.",
  stormsend: "Storm's End, on its cliff over Shipbreaker Bay: one great wall, one great keep, and a wind that has been trying to knock both of them down for seven thousand years.",
  dragonstone: "Dragonstone, black and wet and crawling with stone dragons. And in the yard, curled on a rock and steaming gently in the rain, one that isn't stone.",
};

const welcome = (id: string): Scene => async (st) => {
  await st.wait(0.5);
  await st.tell(WELCOME[id]!);
};

function arriveSouth(st: Story, place: Place, first: boolean): boolean {
  if (first && WELCOME[place.id]) {
    void st.run(`${place.id}-hello`);
    return true;
  }
  return false;
}

export const TALE: Tale = {
  scenes: {
    tarly,
    dickon,
    olenna,
    margaery,
    "hg-singer": singer,
    royce,
    corbray,
    clansman,
    "beast:bg-raven": raven,
    oberyn,
    obara,
    ellaria,
    doran,
    stannis,
    davos,
    cressen,
    brienne,
    melisandre,
    daenerys,
    barristan,
    missandei,
    rakharo,
    "ds-dragon": dragon,
    ...Object.fromEntries(Object.keys(WELCOME).map((id) => [`${id}-hello`, welcome(id)])),
  },
  marks: {
    tarly: nine("rose"),
    royce: nine("falcon"),
    oberyn: nine("viper"),
    stannis: nine("stag"),
    daenerys: nine("dragon"),
    olenna: clue("olenna"),
    clansman: clue("clansman"),
    doran: clue("doran"),
    davos: (s) => (s.sigils.includes("stag") ? null : clue("davos")(s)),
    cressen: clue("cressen"),
    melisandre: clue("melisandre"),
    missandei: clue("missandei"),
  },
  arrive: arriveSouth,
};
