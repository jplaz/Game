/*
 * The end of the road: a letter in grey wax, the man in good boots at the milestone and his
 * price, Little Bird in the robbers' hole, the Spider in the Red Keep, the Grand Maester in his
 * warm rooms (and the three ways the Chain can end), Maester Luwin recalled to the Citadel, and
 * the throne room, where the nine are received, the queen names her champion, and the rider
 * decides what nine sigils are for.
 */
import type { Actor } from "../actors";
import type { Place } from "../place";
import type { Tale } from "../realm";
import { days } from "../travel";
import type { Scene, Story } from "../story";
import { CROWN_LOOKS } from "../areas/crown";
import { RIVER_LOOKS } from "../areas/riverlands";
import { bout, leave, turn } from "./common";

/** Where a letter can find you: out in the open, at a place on the road. */
const OUTDOORS = new Set(["riverrun", "crossroads", "lannisport", "pyke", "highgarden", "bloodygate", "stormsend", "sunspear", "dragonstone", "kingslanding", "goldroad", "yard"]);

const corvid: Scene = async (st) => {
  await st.tell(turn(st, "crown-raven", ["A raven with a grey ring on its leg watches you go by, and then watches the door you came out of.", 'The raven says, very clearly, "Not yet." Then it eats something unspeakable.']));
};

// ---------------------------------------------------------------------------------------------
// The letter, the milestone, the price

const greyLetter: Scene = async (st) => {
  await st.wait(0.6);
  await st.tell("There is a letter pinned to your saddle that was not there this morning, sealed in grey wax with nothing pressed into it.");
  await st.tell("You have been to the roost. That was unkind to a great many birds. Come to the milestone on the kingsroad, a day north of King's Landing, and hear a price. Come alone, or do not come.");
  st.set("greyLetter");
  st.ui.toast("The milestone on the kingsroad is on your map.", "A letter in grey wax");
};

const agent: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, "There you are. You came alone. People so rarely do what the letter says, and then they are so surprised by what happens next.");
  await st.say(a, "My employers keep the realm's memory. The realm is about to have the worst winter anybody has written down, and they mean it to come out the other side still able to read. You are making that difficult.");
  await st.say(a, "So: a price. Five thousand in gold, here, today, and you ride home and hang the sigils over your fire and tell your grandchildren how close you came.");
  const c = await st.choose([{ text: "Take the gold", note: "5000 gold, and his good opinion" }, "Refuse", "Draw on him"]);
  st.set("offered");
  if (c === 0) {
    st.gold(5000);
    st.set("tookGold");
    await st.say(a, "Splendid. Sensible. You will forgive me if I don't quite believe you. Nobody who has ridden this far stops for gold. But we shall see.");
    await st.tell("He bows, and walks off into the Kingswood as if he owned it. Perhaps he does.");
    leave(st, [a]);
    return;
  }
  if (c === 1) await st.say(a, "No. Of course not. Then I will put it another way, which I was told to say slowly.");
  else {
    await st.tell("Two men in grey step out of the trees behind him before your sword is half drawn, and do not draw theirs. They don't need to.");
    await st.say(a, "Put that away. Nobody is fighting today. That is what I am for.");
  }
  await st.say(a, "There is a maester at Eastwatch who signed his name to something. There is a child in Riverrun who took your silver. Neither of them is difficult to reach.");
  await st.say(a, "In fact, one of them has already been reached. She is in the hole behind me, and quite comfortable. Come in whenever you like. Alone.");
  await st.tell("He walks into the robbers' hole without looking back, and the dark takes him.");
  st.set("birdTaken");
  st.remove(a.id);
};

/** The robbers' hole: the child, the man in good boots, the man in grey. */
const theHole: Scene = async (st) => {
  const g = st.game;
  await st.wait(0.4);
  await st.tell("Somebody has lit the robbers' hole like a room: lamps on the ledges, a table, two chairs. One of the chairs is meant for you.");
  const bird = st.spawn({ id: "bird-hole", name: "Little Bird", look: RIVER_LOOKS.bird, at: [8, 7.6], facing: 0 });
  const boots = st.spawn({ id: "boots-hole", name: "A man in good boots", look: CROWN_LOOKS.agent, at: [4, 7.6], facing: 0 });
  await st.say(bird, "He paid me more than you did. Then he paid me with this. I'd like to go home now, please.");
  await st.say(boots, "Nobody has been hurt. That is what I am for. Sit down.");
  await st.say(boots, "My employers would like to know what you want. Not the sigils: everybody wants sigils. What they're for.");
  const grey = st.spawn({ id: "grey-hole", name: "A man in grey", look: RIVER_LOOKS.grey, at: [6.5, 4.2], facing: 0, arm: "sword" });
  await st.walk(grey, 6, 9);
  st.face(grey, g.me);
  const c = await st.choose(["Let her go, then we talk", "Who do you work for?", "Draw"], "He hasn't drawn. The man behind him has.");
  if (c === 0) await st.say(boots, "She goes when we're done. Everybody goes when we're done.");
  else if (c === 1) await st.say(boots, "People who can read. That ought to frighten you more than it does.");
  await st.say(boots, "I'm afraid the talking was never mine to do.");
  st.arm_foe(grey, 17, "sword", true);
  const r = await st.fight([grey]);
  if (r !== "won") {
    for (const id of ["bird-hole", "boots-hole", "grey-hole"]) st.remove(id);
    if (r === "lost") await st.carriedOff();
    return;
  }
  await st.tell("The man in grey goes down across the table and takes a lamp with him. When the smoke clears, the man in good boots has gone the way he came, and the child has not moved.");
  leave(st, [grey], false);
  st.remove("boots-hole");
  await st.say(bird, "He reads his orders out loud when he thinks nobody's listening. Everybody thinks I'm nobody. They come sealed in grey wax, with a chain and a book pressed into it.");
  await st.say(bird, "A chain and a book is the Grand Maester's seal. Everybody in Riverrun knows that. Nobody in Riverrun thinks it means anything.");
  await st.say(bird, "I'm going home. The long way. If you go to the Red Keep, ask for the Spider. He pays better than anybody, and he hates being second to know things.");
  st.remove("bird-hole");
  st.set("hole");
  st.s.xp += 80;
  st.standing("tully", 8);
  st.ui.toast("Lord Varys is in the Red Keep.", "The chain and the book");
};

const kingsroadHello: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell("The kingsroad, a day north of the city. Dusk under the trees, a milestone, and a bank of rock with a hole in it that the old outlaws used to drag carts into.");
};

// ---------------------------------------------------------------------------------------------
// King's Landing

const klHello: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell("King's Landing: a hill of red stone over a stinking city, and on top of the hill the Red Keep, and in the middle of it the throne. Every road ends here.");
};

const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const klGate: Scene = async (st, a) => {
  if (!a) return;
  const n = st.s.sigils.length;
  if (n >= 9) await st.say(a, "Nine. The queen will receive the nine. Go in, and gods help you.");
  else await st.say(a, turn(st, "kl-gate", [`The throne room is closed to petitioners. The queen receives the nine, and you are ${COUNT[n] ?? String(n)}.`, "Nine sigils, and the doors open. Not eight. The queen counts."]));
};

const varys: Scene = async (st, a) => {
  if (!a) return;
  if (st.has("metTheSpider")) {
    await st.say(a, turn(st, "varys", [
      "The warm room behind the maesters' hall. I would go soon, my friend. Old men who have been found out have a habit of tidying up.",
      "My little birds sing of you everywhere now. It is delightful. I have never had a song I did not have to pay for.",
      "When it is done, come and tell me. I would hate to hear it second.",
    ]));
    return;
  }
  if (!st.has("hole")) {
    await st.say(a, turn(st, "varys-early", [
      "Lord Varys, master of whisperers, at your service, or at least within earshot of it. My little birds are everywhere. Everywhere except, lately, the North.",
      "A sigil-rider! How I love a sigil-rider. They come to King's Landing knowing exactly what they want, and leave knowing exactly what it cost.",
      "Ravens are such reliable creatures. It is one of the very few things I find suspicious about them.",
    ]));
    return;
  }
  await st.say(a, "Ah. You've been to the robbers' hole, and you've come back, which is the more interesting half. And you've a name for me. Don't say it in the yard.");
  await st.say(a, "For a year my little birds have not been able to tell me who keeps the king's ravens. That has never happened to me. I have been sulking.");
  await st.say(a, "The chain and the book. Yes. I know whose seal it is. Everybody does, and nobody thinks it means anything, because he is old and shakes and forgets his own name at council.");
  await st.say(a, "The warm room behind the maesters' hall, on the west side of the ward. Go in. The door will be open. It always is, for the people he wants to see.");
  st.set("metTheSpider");
  st.ui.toast("The Grand Maester's rooms, in the maesters' hall.", "The Spider");
};

const baelish: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, turn(st, "baelish", [
    "Petyr Baelish, master of coin. Everybody wants something from the master of coin. You, I think, want something I can't sell, which makes you either very rich or very dangerous.",
    "The crown owes the Iron Bank. The Iron Bank owes nobody. Corn, though: corn is a different ledger. Somebody's been buying the realm's harvest for a year, and paying in silver I didn't mint. I should like to know whose.",
    "Nine sigils. Do you know what you'd have, with nine? A very heavy purse of tokens, and every lord in the realm owing you a favour. I'd sell my mother for that. I have, in a manner of speaking.",
  ]));
};

const hound = bout({
  key: "hound",
  level: 22,
  arm: "longsword",
  hello: "What do you want? A bout? With me? Fine. Don't cry when it hurts. They always cry.",
  again: "Back again. You like getting hit, or you're stupid. Same thing.",
  win: "Huh. Not bad. Don't tell anyone. Specially don't tell my brother.",
  lose: "Get up. Go on. Get up and go away.",
  gold: 500,
});

const meryn = bout({
  key: "meryn",
  level: 19,
  arm: "sword",
  shield: true,
  hello: "Ser Meryn Trant, Kingsguard. The queen permits the knights of her guard to instruct visitors. Firmly.",
  again: "Again? The queen will be pleased. She enjoys hearing about these lessons.",
  win: "That was not a fair bout. I shall be speaking to somebody about it.",
  lose: "Remember where you are, rider. Remember who keeps the peace here.",
  gold: 380,
});

const cerseiEarly: Scene = async (st, a) => {
  if (!a) return;
  await st.say(a, "You are not nine. Come back when you are, and I will think of something appropriate.");
};

// ---------------------------------------------------------------------------------------------
// The warm room

async function wrenCounts(st: Story): Promise<Actor | null> {
  if (!st.has("hill")) return null;
  const wren = st.spawn({ id: "wren-end", name: "Wren", look: RIVER_LOOKS.wren, at: [7, 13], facing: 1 });
  await st.walk(wren, 9, 8);
  st.face(wren, st.game.me);
  await st.say(wren, "Forty loads out of our mill. Six hundred out of the Reach. Two thousand under the gold road. It's all in his books. I counted.");
  return wren;
}

/** The Grand Maester: what the Chain is for, and how it ends. Resolves true once it's ended. */
async function theChain(st: Story, gm: Actor): Promise<boolean> {
  await st.say(gm, "The Long Night comes once in eight thousand years. The last time, the realm that came out of the far end of it was the one that could still read the tallies. We are not trying to stop the winter. Nobody can. We are choosing who comes out of it.");
  await st.say(gm, "Nine great houses would march north to die, and eat the realm's corn on the way. So the ravens wait, the corn is kept, and the houses are kept busy with each other. And then you came, and broke them for me one by one. I could not have paid for you.");
  const wren = await wrenCounts(st);
  const c = await st.choose(["Take his books to the court", "Send the corn north, and let him live", "Draw"], "He waits, with the patience of a man who has outlived every argument ever put to him.");
  if (c === 0) {
    await st.tell("His books go on the council table a page at a time, with Wren's tallies beside them and the Watch's letters on top, grey wax uppermost, and you read the endorsements out loud. NOT YET. NOT YET. NOT YET.");
    await st.say(gm, "They will not believe you. ...They believe you. How very inconvenient.");
    await st.tell("By nightfall the Grand Maester is in a cell and every rookery in the realm has been opened. By morning the first honest ravens in a year are flying south from the Wall, and the realm is reading them.");
    st.set("chainEnd", "exposed");
    st.standing("stark", 12);
    st.standing("tully", 6);
    st.remove(gm.id);
  } else if (c === 1) {
    await st.say(gm, "The corn north, all of it, to the Wall and the winter towns, and I keep my chain and my books and my life. Done. You understand that I will be keeping a book on you now.");
    await st.tell("The first wagons go up the kingsroad inside the week, with Wren on the lead one, counting. The Chain still holds. It simply holds for you now.");
    st.set("chainEnd", "bargain");
    st.standing("lannister", 8);
    st.standing("stark", -4);
  } else {
    const grey = st.spawn({ id: "grey-end", name: "A man in grey", look: RIVER_LOOKS.grey, at: [2, 8], facing: 3, arm: "sword" });
    await st.say(gm, "I did so hope we could be civilised about it.");
    st.arm_foe(grey, 21, "sword", true);
    const r = await st.fight([grey]);
    if (r !== "won") {
      st.remove("grey-end");
      if (wren) st.remove(wren.id);
      if (r === "lost") await st.carriedOff();
      return false;
    }
    leave(st, [grey], false);
    await st.tell("When you turn back to the desk, the Grand Maester is sitting very still, with an empty cup in front of him and the face of a man who has solved one last problem.");
    st.remove(gm.id);
    if (wren) await st.say(wren, "I have his books. Every sack and every village. It goes back where it came from, and the rest goes north, and there's nobody left to write NOT YET on anything.");
    st.set("chainEnd", "drawn");
    st.standing("stark", 6);
    st.standing("lannister", -10);
  }
  if (wren) {
    await st.say(wren, "I'm going north with it. Somebody has to count it off the wagons at the other end, and I've never once trusted anybody else to count.");
    st.set("wrenSouth");
    st.remove(wren.id);
  }
  st.s.xp += 120;
  st.ui.banner("The Grey Chain", c === 0 ? "Broken, in front of the whole court" : c === 1 ? "Holding, for you now" : "Cut");
  await st.wait(2.6);
  return true;
}

const warmRoom: Scene = async (st) => {
  const gm = st.actor("pycelle-gm");
  if (!gm) return;
  await st.wait(0.4);
  await st.tell("The door to the inner room is open, as if you were expected, and the room beyond it is warm and smells of old paper and older men.");
  await st.say(gm, "Ah. The rider. Sit, sit. My knees are not what they were, and my eyes are worse, and my memory, well. You would be surprised what an old man is allowed to forget.");
  await st.tell("He sits up. The shake goes out of his hands and the fog goes out of his voice, and he is suddenly the most awake person you have met in a year.");
  await theChain(st, gm);
};

const pycelle: Scene = async (st, a) => {
  if (!a) return;
  if (st.get("chainEnd") === "bargain") {
    await st.say(a, turn(st, "pycelle-after", ["The wagons are on the kingsroad. You may check my books whenever you like. I shall be checking yours.", "The ravens fly. All of them, now. I find I sleep less well. Isn't that strange?"]));
    return;
  }
  if (st.has("metTheSpider")) return warmRoom(st);
  await st.say(a, turn(st, "pycelle", [
    "Eh? A rider? Sit, sit. My knees. My knees are not what they were. Nothing is what it was. Have you tried the milk of the poppy? Marvellous for the knees.",
    "Ravens? Oh, the ravens are very well. Very well. They fly where they are told, which is more than one can say for riders.",
    "The Long Night? A tale for children. Old Nan's tales. I have read every book on it, of course. Every one. For the children's sake.",
  ]));
};

// ---------------------------------------------------------------------------------------------
// Winterfell: Maester Luwin, recalled

const luwinRecalled: Scene = async (st) => {
  const luwin = st.actor("luwin");
  if (!luwin) return;
  await st.wait(0.5);
  await st.tell("There is a letter nailed to the turret door under a seal of grey wax, and Maester Luwin has not taken it down.");
  await st.say(luwin, "The Citadel has recalled me. For correction, the letter says, which is the word they use when they mean a smaller room. I told the men who brought it that I would come when the roads allow. The roads have never been worse.");
  await st.say(luwin, "I owe you the rest of it. The first raven from Eastwatch came last winter, and the order came with it: read, file, do not act. I filed it. The one I showed you was the second.");
  await st.say(luwin, "There is a link some of us wear under the robe that is on no list of the metals. Grey iron. I have seen it on three men, and every one of them sat close to a lord. Ask who keeps the king's ravens.");
  const c = await st.choose(["They will not take you", "Go, before they make you", "Who keeps them?"], undefined, luwin);
  if (c === 0) await st.say(luwin, "Lord Eddard said the same, in fewer words. Very well. I will stay, and they may come and fetch me, and see how far they get past Hodor.");
  else if (c === 1) await st.say(luwin, "Wise. I shall go by the long road. Very slowly. I may be lost for some years.");
  else await st.say(luwin, "Not in this room, with the door standing open. You will know the name when you hear it. Read the letters, all of them. That is what letters are for.");
  st.set("recalled");
};

// ---------------------------------------------------------------------------------------------
// The throne room: the nine

const ENDINGS = ["Sit the Iron Throne", "Kneel, and take the Hand's chain", "Lay down the sigils and ride north"];

const theNine: Scene = async (st) => {
  const g = st.game;
  const cersei = st.actor("cersei");
  const herald = st.actor("herald");
  if (!cersei) return;
  await st.wait(0.6);
  await st.tell("The throne room is full: every lord in King's Landing, every lady, every knight with a reason to be seen. The herald does not have to call for silence.");
  if (herald) await st.say(herald, "{name}, riding for {house}! Holder of the Wolf, the Trout, the Falcon, the Lion, the Rose, the Kraken, the Viper, the Stag and the Dragon!");
  await st.say(cersei, "Nine sigils. Do you know what the last person who held nine sigils did? Neither do I. It has never happened. I find I don't care for things that have never happened.");
  await st.say(cersei, "The realm does not need a rider. It has a queen. But the custom of the nine demands a champion, and I am nothing if not customary.");
  const mountain = st.spawn({ id: "mountain", name: "Ser Gregor Clegane", look: CROWN_LOOKS.mountain, at: [6.5, 15.5], facing: 1, arm: "longsword" });
  await st.walk(mountain, 6.5, 10);
  st.face(mountain, g.me);
  await st.tell("Ser Gregor Clegane. The Mountain. The floor shakes a little when he walks. It may be the floor's idea.");
  const go = await st.choose(["Face him", "Not yet"]);
  if (go === 1) {
    await st.say(cersei, "Then come back when you have found your courage. The throne isn't going anywhere. Neither am I.");
    leave(st, [mountain]);
    return;
  }
  st.arm_foe(mountain, 27, "longsword", false);
  const r = await st.fight([mountain], { duel: true });
  if (r !== "won") {
    await st.say(cersei, r === "lost" ? "Again, whenever you like. I do so enjoy this." : "Yielded. How sensible. Come back when you are less sensible.");
    leave(st, [mountain]);
    return;
  }
  await st.tell("The Mountain goes down the way a tower does: slowly, and then all at once, and the whole room feels it through the floor.");
  leave(st, [mountain], false);

  // The thing behind the throne.
  if (!st.has("chainEnd")) {
    await st.tell("In the silence after, somebody behind the throne begins, very slowly, to clap.");
    const gm = st.spawn({ id: "pycelle-throne", name: "Grand Maester Pycelle", look: CROWN_LOOKS.pycelle, at: [9.6, 5.6], facing: 0 });
    await st.walk(gm, 8.5, 8);
    st.face(gm, g.me);
    await st.say(gm, "Bravo. Oh, bravo. I did not think you would get so far. I am so seldom wrong that I had quite forgotten what it is like.");
    if (!(await theChain(st, gm))) return;
  }

  const end = String(st.get("chainEnd") ?? "");
  if (end === "exposed") await st.say(cersei, "The Watch's letters. A year of them, read out in my own throne room. You have made the crown look like a fool, rider. The crown does not forgive that. The realm, it seems, does.");
  else if (end === "bargain") await st.say(cersei, "The Grand Maester tells me the corn is going north and the realm is safe, and smiles at you while he says it. I have never seen him smile. I don't like it.");
  else await st.say(cersei, "The Grand Maester is dead, the ravens are flying, and every lord in this room is looking at you instead of me. Well. What will you do with them?");

  const c = await st.choose(ENDINGS, "Nine sigils, and every eye in the realm on you.");
  const beast = st.s.beasts.find((b) => b.alive && b.with);
  if (c === 0) {
    await st.tell("You climb the steps. The swords of the Iron Throne bite your hands on the way up, the way they bit every king's. You sit, carefully.");
    await st.tell(end === "bargain" ? "The Grand Maester bows lowest of all. The Chain holds, and it holds for you, and you will spend the rest of your reign wondering what that costs." : "The realm kneels, slowly, a lord at a time. In the North, the first wagons of corn are already on the road.");
    st.set("crowned", "throne");
  } else if (c === 1) {
    await st.tell("You kneel on the fourth step, and ask for the Hand's chain instead of the crown. The queen looks at you for a long moment, and then laughs, and gives it to you.");
    await st.tell("Within the month the realm's lords are marching north with the realm's corn behind them, because the Hand told them to, and the Hand holds nine sigils, and nobody quite remembers how to say no to that.");
    st.set("crowned", "hand");
  } else {
    await st.tell("You lay the nine sigils on the steps of the throne, one by one, Wolf to Dragon, and turn your back on it. Nobody in the room has ever seen anyone do that.");
    await st.tell("You ride north with the corn wagons and Wren counting on the lead one. The Wall is very tall, and very cold, and the men on it have been waiting a year for anybody to read their letters.");
    st.set("crowned", "north");
  }
  if (beast) await st.tell(`${beast.name} lies at your feet through all of it, and does not care about thrones in the slightest.`);
  st.remove("cersei");
  st.ui.banner("The tale is told", c === 0 ? "Long may you reign" : c === 1 ? "Hand of the King" : "North, to the Wall");
  await st.wait(1.2);
  if (c === 2) {
    st.s.day += days("kingslanding", "castleblack");
    st.set("been:castleblack");
    await st.go("castleblack", "road");
    await st.tell(st.has("wallPaid")
      ? "The iron raven on your cloak catches the morning sun. This time the gate is already open."
      : "The last wagon rolls into the yard. Harl points to Watch Hall in the western tower.");
  }
  await st.tell("Your tale is saved. The realm is still yours to ride: every road, every hall, every sigil-holder who wants a rematch.");
};

// ---------------------------------------------------------------------------------------------

function arriveCrown(st: Story, place: Place, first: boolean): boolean {
  const s = st.s;
  if (place.id === "throne-room" && s.sigils.length >= 9 && !s.flags.crowned) {
    void st.run("the-nine");
    return true;
  }
  if (place.id === "pycelle" && s.flags.metTheSpider && !s.flags.chainEnd) {
    void st.run("warm-room");
    return true;
  }
  if (place.id === "robbers-hole" && s.flags.birdTaken && !s.flags.hole) {
    void st.run("the-hole");
    return true;
  }
  if (place.id === "turret" && s.sigils.length >= 4 && !s.flags.recalled && s.flags.rider) {
    void st.run("luwin-recalled");
    return true;
  }
  if (OUTDOORS.has(place.id) && s.flags.roost && !s.flags.greyLetter) {
    void st.run("grey-letter");
    return true;
  }
  if (OUTDOORS.has(place.id) && s.flags.tookGold && !s.flags.birdTaken) {
    st.set("birdTaken");
    void st.run("bird-raven");
    return true;
  }
  if (place.id === "kingsroad" && first) {
    void st.run("kingsroad-hello");
    return true;
  }
  if (place.id === "kingslanding" && first) {
    void st.run("kl-hello");
    return true;
  }
  return false;
}

const birdRaven: Scene = async (st) => {
  await st.wait(0.5);
  await st.tell("A raven finds you, from Maester Vyman at Riverrun. Little Bird is gone from the water stairs. Two men in grey took her in the night, and left a link of chain chalked on the wall above her step, and four words under it.");
  await st.tell("THE ROBBERS' HOLE. ALONE.");
};

export const TALE: Tale = {
  scenes: {
    "grey-letter": greyLetter,
    agent,
    "the-hole": theHole,
    "kingsroad-hello": kingsroadHello,
    "kl-hello": klHello,
    "kl-gate": klGate,
    varys,
    baelish,
    hound,
    meryn,
    cersei: cerseiEarly,
    pycelle,
    "warm-room": warmRoom,
    "luwin-recalled": luwinRecalled,
    "the-nine": theNine,
    "bird-raven": birdRaven,
    "beast:kl-raven": corvid,
    "beast:pc-raven": corvid,
  },
  marks: {
    agent: () => "!",
    varys: (s) => (s.flags.hole && !s.flags.metTheSpider ? "!" : "?"),
    "pycelle-gm": (s) => (s.flags.metTheSpider && !s.flags.chainEnd ? "!" : null),
    baelish: () => "?",
  },
  gates: {
    "kl-in": async (st) => {
      if (st.s.sigils.length >= 9 || st.has("crowned")) return true;
      const guard = st.actor("kl-gold-1");
      if (guard) await klGate(st, guard);
      return false;
    },
  },
  arrive: arriveCrown,
};
