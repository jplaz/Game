/*
 * The Riverlands: the Crossroads Inn (Masha Heddle's beds, the carters, a singer, and Wren with
 * her tallies once she's come out of the hill), Riverrun (Lady Catelyn's question, the
 * Blackfish's sword, Little Bird who sells what she hears, a maester whose ravens never come
 * home), and the Whispering Cave (the roost, and what the Watch has been writing all year).
 */
import type { Tale } from "../realm";
import type { Scene, Story } from "../story";
import { bout, holds, turn } from "./common";

const corvid: Scene = async (st) => {
  await st.tell(turn(st, "river-raven", ["The raven watches you sidelong, and hops a little further off.", 'The raven has a ring on its leg. Grey iron. "Not yet," it says. "Not yet."', "The raven looks at your hands, sees nothing in them, and loses interest."]));
};

// ---------------------------------------------------------------------------------------------
// The Crossroads

const carter: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "x-carter", [
    "Corn to King's Landing, turnips to Riverrun, and nothing at all from the North. Not a cart, not a bird.",
    "Grey wagons on the gold road this summer, a hundred of them, no device on any. Paid in silver, and paid well, and nobody asked what for.",
    "You want gossip, go inside. Masha knows everything that happens on this road before it happens.",
  ]));
};

const hedge = bout({
  key: "wendel",
  level: 9,
  arm: "sword",
  shield: true,
  hello: "Ser Wendel, at your service, which is cheap. A bout? I need the practice, and so, forgive me, do you.",
  again: "Back for another? I've been practising. On the stable boy, mostly.",
  win: "Well struck! I shall tell everyone I lost to a sigil-rider. It sounds better than the truth, which is that I always lose.",
  lose: "Ha! Don't tell anyone. Nobody would believe you.",
  gold: 120,
});

const masha: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "masha", [
    "Masha Heddle. Beds upstairs, ale down here, and if you're going to bleed, bleed outside.",
    "A sigil-rider, is it? The last one through here owed me for a week. I hope you ride better than he paid.",
    "You'll be wanting the gossip. Everybody wants the gossip. The gossip is: no ravens from the North all year, and the corn's going somewhere, and it's not my kitchen.",
  ]));
  const c = await st.choose([{ text: "A bed for the night", note: "50 gold: rest, and a day passes" }, { text: "Bandages", note: "3 for 150 gold" }, "Nothing, thank you"]);
  if (c === 0) {
    if (st.s.gold < 50) return st.say(a, "Not for nothing, love. There's the stable, if you're not proud.");
    st.gold(-50);
    st.s.day = (st.s.day ?? 1) + 1;
    await st.tell("A lumpy bed, a thin blanket, and the best sleep you've had since Winterfell.");
    st.heal();
    st.ui.toast("You and your beasts are rested.", "A night at the inn");
  } else if (c === 1) {
    if (st.s.gold < 150) return st.say(a, "Not for nothing.");
    st.gold(-150);
    st.give("bandage", 3, "3 bandages");
  }
};

const carters: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("hill") && !st.has("carters")) {
    await st.say(a, "Wren's been asking after you. In the corner, with her tallies. Go on, she won't bite. She'll count you, though.");
    return;
  }
  await st.say(a, turn(st, "inn-carters", [
    "We go round by the Twins now. Longer road, but you come out the other end of it.",
    "Silver for the corn, cash on the cart, no questions. Best price I ever had. I'd like to know who's paying it, and I'd like never to meet them.",
    "There's a cave on the Riverlands road the birds fly into. Ask anyone. Nobody'll tell you, but ask.",
  ]));
};

const singer: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("song")) {
    st.set("song");
    await st.tell("He tunes his harp, which does not need it, and sings, which does.");
    await st.say(a, "Oh, the wolf went south and the trout went west, and the lion lay down in the sun...");
    await st.say(a, "...and the ravens flew and the ravens flew, and they never came home, not one.");
    await st.say(a, "Not one of mine. I heard it in a tavern in Saltpans. Nobody would tell me who wrote it.");
    return;
  }
  await st.say(a, turn(st, "singer", ["I'll sing your song one day, sigil-rider. Give me something to rhyme with.", "Every song about the North ends badly. That's how you know it's about the North."]));
};

/** The carters, and Wren with her tallies: where the birds go. */
const wren: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("carters")) {
    await st.tell("Wren is in the corner with a cup she hasn't touched, and a tally scratched into the table with a knife.");
    await st.say(a, "You came. Good. Sit. They talk more when there's two of us.");
    await st.say(a, "The grey wagons don't only go into hills. The carters say no raven has come down the kingsroad from the North in a year. Not one.");
    await st.say("inn-carter-1", "There's a cave on the Riverlands road. The birds fly into it and they don't fly out. We call it the Whispering Cave, and we go the long way round.");
    await st.say(a, "I'd go and look myself, but I've been lucky once this year already. You're the one with the sword.");
    const c = await st.choose(["I'll go", "Why do you care so much?", "Who's paying for it all?"]);
    if (c === 1) await st.say(a, "Forty loads went out of our mill. I counted them onto the wagons myself, because the man paying asked me to. Then they burned the village. I like to finish counting things.");
    else if (c === 2) await st.say(a, "Somebody who can read, and count, and pays in new silver. That isn't any lord I ever heard of.");
    await st.say(a, "The Riverlands road, between the Twins and Riverrun. Mind the cages, if there are cages. Something tells me there are cages.");
    st.set("carters");
    st.ui.toast("The Whispering Cave is on your map.", "The Riverlands road");
    return;
  }
  if (st.has("roost") && !st.has("wrenRoost")) {
    st.set("wrenRoost");
    await st.say(a, "Cages. Hundreds of them. I knew it. And letters from the Wall, and somebody writing NOT YET on the back. That's not a thief. That's a clerk.");
    await st.say(a, "A clerk who decides when the realm gets to read its own letters. I'd like to meet him. I'd like to count his teeth.");
    return;
  }
  await st.say(a, turn(st, "wren", [
    "Forty loads out of our mill. I've got it all written down. When this is done, it goes back. Every sack.",
    "I can't fight. I can count, and I never forget a number. You'd be surprised how much trouble that makes for people.",
    "Ride careful. The grey men don't shout. That's how you know them.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// Riverrun

const catelyn: Scene = async (st, a) => {
  if (!a) return;
  if (holds(st.s, "trout")) {
    await st.say(a, turn(st, "catelyn", [
      "The gold road runs west to Lannisport, and Ser Jaime holds the Lion Sigil there. Do not let him make you laugh. It is how he gets inside your guard.",
      "Bronze Yohn keeps the Bloody Gate for my sister, and the Falcon Sigil with it. He is an honest man. They are the hardest kind to beat.",
      "There is smoke on the gold road, at Millford. My father's bannermen say it is nothing. My father's bannermen say everything is nothing.",
      "If you see my husband before I do, tell him the river is high, and his letters are not coming. He will know what I mean.",
    ]));
    return;
  }
  if (st.has("blackfishBeaten")) {
    await st.say(a, "My uncle says you'll do. He has said that about four people in fifty years, and one of them was my father.");
    await st.say(a, "Family, duty, honour. You have shown me the second and the third. Ride well, and I will believe in the first.");
    st.sigil("trout");
    st.gold(1600);
    st.standing("tully", 12);
    await st.say(a, "The gold road runs west to Lannisport. Ser Jaime holds the Lion Sigil, and Bronze Yohn the Falcon at the Bloody Gate. And there is smoke over Millford, on the gold road. Somebody should look.");
    st.ui.toast("Millford, Lannisport and the Bloody Gate are on your map.", "The roads open");
    return;
  }
  if (st.has("catelynAsked")) {
    await st.say(a, "My uncle is in the yard. He is the one who is not smiling.");
    return;
  }
  await st.say(a, "You are Ned's rider. He wrote to me about you. It was the only letter I have had from the North since the spring, and it came by a pedlar.");
  await st.say(a, "My father is dying upstairs, my brother thinks the realm is a tourney, and my sister will not open her gates. I have no patience left for riders. Answer me one thing.");
  const c = await st.choose(["Family", "Duty", "Honour"], "Family, duty, honour: our words. If you could keep only one, which would it be?", a);
  if (c === 0) {
    await st.say(a, "Family. Yes. When everything else is gone, it is the only thing that is still standing next to you.");
    st.standing("tully", 6);
  } else if (c === 1) await st.say(a, "Duty. That is Ned's answer. I married it. It is cold to sleep beside, but it does not leave.");
  else await st.say(a, "Honour. Honour is a fine thing to be buried with. I would rather you came back alive.");
  await st.say(a, "Words are cheap, and the Trout Sigil is not. My uncle will see what your arm is worth. You will find him in the yard. He is the one who is not smiling.");
  st.set("catelynAsked");
};

const blackfish: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("blackfishBeaten")) {
    await st.say(a, turn(st, "blackfish", [
      "Go on back to my niece. She doesn't like to be kept waiting, and I don't like to be the one she's waiting on.",
      "You lead with your shoulder. Stop it. The next man who sees it won't be as kind as me.",
      "A fish doesn't go looking for the hook. Remember that, in King's Landing.",
    ]));
    return;
  }
  if (!st.has("catelynAsked")) {
    await st.say(a, turn(st, "blackfish-early", ["Brynden Tully. My niece holds the sigil, and my niece decides who I cross swords with. Go and see her.", "I don't duel strangers. I've outlived most of the strangers who wanted to."]));
    return;
  }
  await st.say(a, "Catelyn sent you. Of course she did. She always sends me the ones she likes.");
  const c = await st.choose(["Let's begin", "Not yet"]);
  if (c === 1) return st.say(a, "Wise. Most men who are not yet ready say they are.");
  const r = await st.duel(a, 15, { arm: "longsword" });
  if (r === "won") {
    await st.say(a, "Hm. Not bad. Not good either, but not bad, and I've seen good, and good is mostly dead.");
    await st.say(a, "Go back to her. Tell her I said you'll do. Use those words. She'll know.");
    st.set("blackfishBeaten");
  } else if (r === "lost") await st.say(a, "Up. You fight like a man who's never been beaten. That's mended now, at least.");
  else await st.say(a, "Yielding is no shame. Dying is worse. Come back when you're ready.");
};

const desmond = bout({
  key: "desmond",
  level: 11,
  arm: "sword",
  shield: true,
  hello: "Ser Desmond Grell, master-at-arms. Thirty years teaching Tullys to keep their guards up. A bout, rider?",
  again: "Again? Good. Guard up. Higher. That is not higher.",
  win: "Well done. Better than Ser Edmure, but don't tell him I said so. Actually, do.",
  lose: "Guard up next time. I did tell you.",
  gold: 160,
});

const edmure = bout({
  key: "edmure",
  level: 12,
  arm: "sword",
  hello: "Edmure Tully, heir to Riverrun. My sister thinks I'm a fool. Cross swords with me and I'll show you a Tully who isn't.",
  again: "Another bout? I nearly had you. I'm sure I nearly had you.",
  win: "Well. That was the warm-up. My sister is not to hear of it.",
  lose: "Ha! Tell my sister. Tell everyone. Tell my uncle twice.",
  gold: 200,
});

const vyman: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("vymanTold")) {
    await st.say(a, "Twelve ravens north since the spring, and not one back. I have bred birds for forty years, rider. Birds do not simply stop coming home.");
    await st.say(a, "Somebody is catching them. Somebody who knows the roads they fly.");
    const c = await st.choose(["Who knows the roads?", "Could it be the weather?"]);
    if (c === 0) {
      await st.say(a, "Maesters. Only maesters. We breed them and train them and send them, and we are the only ones who could catch them.");
      await st.say(a, "There is a link some of us were offered, at the Citadel. Not gold, not silver, not iron. Grey. It is on no list of the metals. I refused it. I have wondered ever since what I refused.");
    } else await st.say(a, "Weather does not take twelve birds and leave the thirteenth's road clear. No. Not the weather.");
    st.set("vymanTold");
    return;
  }
  await st.say(a, turn(st, "vyman", ["I sent another bird north this morning. I have stopped writing anything in them that I would mind being read.", "Lord Hoster asks for you sometimes, when he wakes. He thinks you are his brother.", "Grey. On no list of the metals. I keep coming back to that."]));
};

const littleBird: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("hole") && !st.has("birdHome")) {
    st.set("birdHome");
    await st.say(a, "You came for me. Nobody comes for anybody. I didn't know what to say, so I'll say this: anything you want to know, from now on, it's free.");
    return;
  }
  await st.say(a, turn(st, "bird-hello", ["Little Bird. I sit on the water stairs and people say things in front of me, because I'm nobody. Fifty silver, and I'll tell you what they said.", "Fifty for a secret. It's cheap. Secrets are expensive later."]));
  const free = st.has("birdHome");
  const c = await st.choose([free ? "What have you heard?" : { text: "Pay her", note: "50 gold" }, "Not now"]);
  if (c === 1) return;
  if (!free) {
    if (st.s.gold < 50) return st.say(a, "No silver, no secrets. That's the rule. I didn't make it, but I keep it.");
    st.gold(-50);
  }
  const s = st.s;
  const news = !holds(s, "trout")
    ? "Lady Catelyn won't give the sigil to anyone her uncle hasn't put on their back. He's in the yard every morning. Watch his shoulder: he drops it before he lunges."
    : !s.flags.hill
      ? "There's smoke over Millford on the gold road, and grey wagons went in before the smoke. Nobody burns a village after they've emptied it. Unless they want it to look like nobody emptied it."
      : !s.flags.carters
        ? "The girl from Millford is at the Crossroads Inn, drinking with the carters. Carters hear everything. She knows it."
        : !s.flags.roost
          ? "The Whispering Cave, on the Riverlands road. The carters won't go near it. I would, if I were you, and I'm glad I'm not."
          : !s.flags.greyLetter
            ? "Somebody's been asking what you look like. A man in good boots. He paid me more than you do. I told him you were taller."
            : !s.flags.hole
              ? "The man in good boots waits by the milestone on the kingsroad. He smiles too much. People who smile too much have already decided."
              : "The chain and the book. Everybody in the Red Keep knows whose seal that is. Nobody thinks it means anything. That's the trick of it.";
  await st.say(a, news);
};

// ---------------------------------------------------------------------------------------------
// The Whispering Cave

const keeper: Scene = async (st, a) => {
  if (!a) return;
  await st.tell("The whispering is not the wind. It is wings, hundreds of them, folding and shifting in the dark above you.");
  await st.say(a, "Mind the cages. A startled bird forgets its road, and these have been taught a very particular road.");
  await st.say(a, "You'll be wondering about the letters. They are not stolen. They are filed. The realm is not ready to read them, and a letter read too early is a panic.");
  await st.say(a, "When the time is right, they will be delivered. All of them. To whoever is left.");
  const c = await st.choose(["Take the letters", "Open every cage", "Burn the roost"], "A year of letters from the Wall, and not one of them ever arrived.");
  st.set("roostChoice", ["letters", "cages", "burned"][c]!);
  await st.say(a, "Then I am afraid you will have to be filed as well.");
  st.arm_foe(a, 14, "staff", false);
  const r = await st.fight([a], { flee: false });
  if (r === "won") {
    await st.tell("When it is over, the only sound in the cave is the birds.");
    st.remove(a.id);
    if (c === 0) {
      await st.tell("You take the letters, all of them: a saddlebag full of the Watch's black wax, opened and closed again in grey.");
      st.give("watch-letters", 1, "The Watch's letters");
      st.standing("stark", 10);
    } else if (c === 1) {
      await st.tell("You open the cages one by one. The ravens go out past you in a black river, and turn north, every one of them, as if they had been waiting.");
      st.standing("stark", 6);
      st.standing("tully", 4);
    } else {
      await st.tell("The wicker goes up like kindling. You get the birds out first. Most of them. The letters burn with the roost.");
      st.standing("stark", 4);
    }
    await st.tell("The top letter is in a small, careful hand, signed Harmune, Maester at Eastwatch-by-the-Sea. It says what Luwin's raven said, at greater length, eleven months before it.");
    await st.tell("Every one is addressed to a lord. Every one is endorsed on the back in grey ink with the same two words: NOT YET.");
    st.set("roost");
    st.s.xp += 60;
  } else if (r === "lost") await st.carriedOff();
};

const roostArrive = (st: Story, first: boolean) => {
  if (!first) return false;
  void st.run("roost-hello");
  return true;
};
const roostHello: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell(st.has("carters") ? "Wings, in the dark, hundreds of them. And somewhere at the back of the cave, a lamp, and a man writing." : "Wings in the dark overhead, and the smell of feathers and old paper. The cave goes back further than the light does.");
};
const whisperHello: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell("The Riverlands road, and no birdsong in the hedges at all. Up the hill, the mouth of a cave, and ravens going in and out of it like bees.");
};

export const TALE: Tale = {
  scenes: {
    "x-carter": carter,
    "x-hedge": hedge,
    masha,
    "inn-carters": carters,
    singer,
    wren,
    catelyn,
    blackfish,
    desmond,
    edmure,
    vyman,
    "little-bird": littleBird,
    keeper,
    "roost-hello": roostHello,
    "whispering-hello": whisperHello,
    "beast:x-raven": corvid,
    "beast:wr-raven-1": corvid,
    "beast:wr-raven-2": corvid,
    "beast:rc-raven-1": corvid,
    "beast:rc-raven-2": corvid,
  },
  marks: {
    catelyn: (s) => (!s.sigils.includes("trout") && (!s.flags.catelynAsked || s.flags.blackfishBeaten) ? "!" : null),
    blackfish: (s) => (s.flags.catelynAsked && !s.flags.blackfishBeaten ? "!" : null),
    wren: (s) => (!s.flags.carters || (s.flags.roost && !s.flags.wrenRoost) ? "!" : null),
    vyman: (s) => (!s.flags.vymanTold ? "?" : null),
    "little-bird": (s) => (s.flags.hole && !s.flags.birdHome ? "!" : "?"),
    keeper: () => "!",
    masha: () => "?",
  },
  arrive: (st, place, first) => {
    if (place.id === "roost") return roostArrive(st, first);
    if (place.id === "whispering-road" && first) {
      void st.run("whispering-hello");
      return true;
    }
    return false;
  },
};
