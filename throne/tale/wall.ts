import { walker } from "../areas/wall";
import type { Tale } from "../realm";
import type { Save } from "../save";
import type { Scene, Story } from "../story";

const patrols = [
  { key: "lamp", task: "Refill the oil lamp inside the Haunted Forest, just north of the tunnel." },
  { key: "post", task: "Fetch the red-thread raven from the rookery at Eastwatch." },
  { key: "nets", task: "Take spare netting to the crates on the east side of Hardhome's quay." },
];
const duty = (s: Save) => patrols[Number(s.flags.wallTours ?? 0) % patrols.length]!;

function rank(s: Save) {
  const f = s.flags;
  if (f.wallService !== "watch") return "Ally of the Watch";
  if (Number(f.wallTours) >= 3) return "First Ranger";
  if (f.wallWon) return "Ranger Captain";
  return f.wallRescue ? "Ranger" : "Recruit";
}

export function wallGuide(s: Save): string | undefined {
  const f = s.flags;
  if (!f.wallService) return s.sigils.includes("wolf") || f.crowned || f["been:castleblack"]
    ? "At Castle Black, meet Warden Rusk in Watch Hall, the western tower." : undefined;
  const next = () => {
    if (!f.wallRescue) return "Take the Forest tunnel at Castle Black. Find Tarn near the first lamp.";
    if (!f.wallPact) return "Talk to Kessa at the fire in the Haunted Forest.";
    if (!f.wallBoat) return "Take the eastern trail to Hardhome and find Orra by the quay.";
    if (!f.wallFist) return "Head north from the Haunted Forest to the Fist. Face the White Walker.";
    if (!f.wallGlass) return "Take the glowing dragonglass inside the stone ring at the Fist.";
    if (!f.wallSignal) return "Take the Wall lift at Castle Black. Tap the raven cages on top to warn the realm.";
    if (!f.wallWon) return f.wallWave ? "Return to Sella on the Wall to fight the Ice Herald." : "Speak to Sella on top of the Wall to repel the invasion.";
    if (!f.wallPaid) return "Report to Warden Rusk in Watch Hall.";
    if (f.wallDuty === "return") return "Return to Rusk for your patrol pay.";
    if (f.wallDuty) return duty(s).task;
    return "The Wall holds. Ask Rusk for another patrol. Patrols completed: " + (f.wallTours ?? 0) + ".";
  };
  return rank(s) + " · " + next();
}

function patrol(key: string, idle: string, action: string): Scene {
  return async st => {
    if (st.get("wallDuty") !== key) return st.tell(idle);
    st.set("wallDuty", "return");
    await st.tell(action + " Report back to Rusk.");
  };
}

const warden: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("wallService")) {
    await st.say(a, st.get("crowned") === "north" ? "I counted the wagons twice. We have enough to feed every mouth here. Now help me find the ones still out there."
      : "We sent six ravens. One of them brought us back a scrap of its own letter. Someone cut the rest away.");
    await st.say(a, "Tarn carried the seventh message on foot. His lamp is still burning beyond the tunnel. Give me a season in the Watch, or lend me your blade as a rider. Your house keeps you either way.");
    const c = await st.choose(["Join the Night's Watch", "Ride as an ally", "Let me think"]);
    if (c === 2) return;
    st.set("wallService", c === 0 ? "watch" : "ally");
    if (c === 0) {
      st.s.look.cloak = "#171d26";
      st.s.look.fur = true;
      st.game.syncMe();
      st.give("black cloak");
    }
    st.give("bandage", 2);
    st.ui.banner(rank(st.s), "The seventh message");
    await st.say(a, "Take the middle tunnel into the forest. Follow the light. If Tarn asks, tell him I still owe him a boot.");
    return;
  }
  if (!st.has("wallWon")) return st.say(a, wallGuide(st.s)!);
  if (!st.has("wallPaid")) {
    st.set("wallPaid");
    st.gold(900);
    st.give("iron raven");
    st.standing("Night's Watch", 30);
    await st.say(a, st.get("wallPact") === "gate"
      ? "Kessa has set up a school for our archers. First lesson was how to walk on snow. We all failed."
      : "Orra's brought her boats around to Eastwatch. She's already painted your name on one.");
    await st.say(a, "The men voted you a silver purse and the iron raven. If you still want the cold, there's always a patrol.");
    return;
  }
  if (st.get("wallDuty") === "return") {
    const n = Number(st.get("wallTours") ?? 0) + 1;
    st.set("wallTours", n);
    st.set("wallDuty", false);
    st.gold(180);
    st.s.day++;
    st.heal();
    if (n === 3 && st.get("wallService") === "watch") {
      st.ui.banner("First Ranger", "The patrols are yours to lead");
      st.give("ranger's horn");
    }
    return st.say(a, "Your name goes in the book. Hot broth and a night's rest before you go out again.");
  }
  if (st.has("wallDuty")) return st.say(a, wallGuide(st.s)!);
  const job = duty(st.s);
  if (await st.choose(["Take the patrol", "Another day"], job.task + " Pay is 180 gold.", a) === 0) {
    st.set("wallDuty", job.key);
    await st.say(a, "Check the Tale page if you lose the trail.");
  }
};

const forest: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("wallRescue")) return st.say(a, "Your ranger is by the lamp, a little way south. Tell him I want my knife back.");
  if (st.has("wallPact")) return st.say(a, st.has("wallBoat") ? "The stone ring lies north. Mind the one who stands inside it." : "Orra's on the shore at Hardhome. Take the east path.");
  await st.say(a, "We have thirty people at Hardhome and room for twelve in the boats. Your gate could take all thirty. Your men might shoot us first.");
  const c = await st.choose(["Open the gate. Send archers.", "Send the Eastwatch fleet.", "I need time"]);
  if (c === 2) return;
  st.set("wallPact", c === 0 ? "gate" : "fleet");
  st.standing("Free folk", c === 0 ? 35 : 15);
  await st.say(a, c === 0 ? "I'll walk them through myself. Our bows will cover the Wall. Tell Orra to gather them." : "Two runs with the big ships. We'll bring your wounded back on the last crossing. Tell Orra.");
};

const boat: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("wallPact")) return st.say(a, "Kessa speaks for us. Find her by the forest fire west of here.");
  if (st.has("wallBoat")) return st.say(a, "Any watch boat will take you back to Eastwatch. The forest lies west.");
  const gate = st.get("wallPact") === "gate";
  await st.say(a, gate ? "Leave the boats. Tie the children together with the sail ropes. Nobody gets lost in the snow." : "Light the signal fire. I can see the first sail already.");
  await st.tell("As the last family leaves, Orra presses a black splinter into your palm. It came from a cache at the Fist. The dead won't touch it.");
  st.set("wallBoat");
  st.heal();
  await st.say(a, "Take the western path and turn north at the fire. There's more glass under the stones.");
};

const atFist: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("wallBoat")) return st.tell("The spear turns the air to ice. Get the people of Hardhome out first. " + wallGuide(st.s));
  if (await st.choose(["Stand inside the ring", "Back away"], "The Walker lowers its spear. Orra's splinter is warm in your hand.") !== 0) return;
  if (await st.duel(a, Math.max(3, st.s.level), { arm: "spear" }) !== "won") {
    return st.tell("You slip between the stones. The Walker waits. Pipkin in Watch Hall can tend your wounds.");
  }
  st.set("wallFist");
  st.remove(a.id);
  await st.tell("The spear breaks. So does the hand that held it. In the valley below, a thousand blue lights turn south together. Take the glass.");
};

const signal: Scene = async st => {
  if (!st.has("wallGlass")) return st.tell(wallGuide(st.s) ?? "Meet the warden in Watch Hall.");
  if (st.has("wallSignal")) return st.tell(st.has("wallWon") ? "A reply from the south, in a child's careful hand. ‘We heard you.’" : "The birds are away. Sella is waiting.");
  if (await st.choose(["Warn the realm", "Wait"], "A strip of red wool for each bird. Below the ice, the first ladder rises.") !== 0) return;
  st.set("wallSignal");
  await st.tell("Three blasts roll down the Wall. This time every castle hears. Sella waves you over to the winch.");
};

const defend: Scene = async (st, a) => {
  if (!a) return;
  if (!st.has("wallSignal")) return st.say(a, wallGuide(st.s) ?? "Find Rusk in Watch Hall.");
  if (st.has("wallWon")) return st.say(a, "Listen. That's the wind again. I'd forgotten what it sounded like.");
  const warning = st.has("wallWave") ? "The Herald is still at the lift. Finish the fight." : "The dead are climbing. Two waves. The Watch will carry you back if you fall.";
  if (await st.choose(["Hold the lift", "Prepare first"], warning) !== 0) return;
  const archers = st.get("wallPact") === "gate";
  const level = Math.max(3, st.s.level);
  if (!st.has("wallWave")) {
    await st.tell(archers ? "Kessa's archers cut the first rope. One climber reaches the parapet." : "The ships bring a surgeon. Two dead men tumble over the ice together.");
    const foes = [st.spawn({ id: "wall-climber", name: "A drowned wight", look: walker, at: [15,6], arm: "axe" })];
    if (!archers) foes.push(st.spawn({ id: "wall-climber2", name: "A frozen oarsman", look: walker, at: [8,5], arm: "dagger" }));
    for (const foe of foes) st.arm_foe(foe, Math.max(1,level-2));
    const result = await st.fight(foes, { duel: true });
    for (const foe of foes) st.remove(foe.id);
    if (result !== "won") return retreat(st);
    st.set("wallWave");
    if (!archers) st.heal();
    await st.tell(archers ? "The arrows stop. A blade of ice hooks over the edge." : "The surgeon binds your cuts. Beyond him something tall steps onto the ice.");
  }
  const boss = st.spawn({ id: "wall-ice", name: "The Ice Herald", look: walker, at: [16,7], arm: "longsword", shield: true });
  const result = await st.duel(boss, level + 1, { arm: "longsword", shield: true });
  st.remove(boss.id);
  if (result !== "won") return retreat(st);
  st.set("wallWon");
  st.heal();
  st.ui.banner("The Wall holds", rank(st.s));
  await st.tell("Your dragonglass finds the seam in the Herald's mail. The long line of hands on the parapet opens all at once. Far below, a single red thread drifts down onto the snow.");
  await st.say(a, "Go tell Rusk. Walk, mind. I want him to have a moment to wonder why nobody's shouting.");
};

async function retreat(st: Story) {
  await st.tell("The Watch pulls you into the cage and lowers you to safety. Sella holds your place. Take the lift when you're ready.");
  st.heal();
  await st.go("watchhall", "door");
}

const passage = async (st: Story) => {
  if (st.has("wallService")) return true;
  await st.tell("The porter needs Rusk's leave. Speak with the warden in Watch Hall, in the western tower at Castle Black.");
  return false;
};

export const WALL_TALE: Tale = {
  gates: { "wall-through": passage, "eastwatch-boat": passage },
  marks: {
    "wall-warden": s => !s.flags.wallService || (s.flags.wallWon && !s.flags.wallPaid) || s.flags.wallDuty === "return" ? "!" : "?",
    "wall-lost": () => "!",
    "wall-guide": s => s.flags.wallRescue && !s.flags.wallPact ? "!" : "?",
    "wall-boat": s => s.flags.wallPact && !s.flags.wallBoat ? "!" : "?",
    "wall-walker": () => "!",
    "wall-sentry": s => s.flags.wallGlass && !s.flags.wallWon ? "!" : "?",
    "wall-port": s => s.flags.wallService ? "?" : "!",
  },
  scenes: {
    "wall-warden": warden, "wall-guide": forest, "wall-boat": boat, "wall-walker": atFist, "wall-sentry": defend, "wall-signal": signal,
    "wall-port": async st => {
      const c = await st.choose(["Watch Hall", "The Wall lift", "Eastwatch", "Stay here"],
        "Want me to show you the way? The forest tunnel is straight ahead. The realm map is south.", "wall-port");
      if (c === 0) await st.go("watchhall", "door");
      else if (c === 1) await st.go("walltop", "lift");
      else if (c === 2) await st.go("eastwatch", "west");
    },
    "wall-ledger": async st => st.tell(wallGuide(st.s) ?? "Three names are missing from the roll."),
    "wall-cook": async st => {
      if (await st.choose(["Rest until morning", "Keep moving"], "Warm stew and a bunk for you and your beasts. One night, free.") === 0) {
        st.s.day++;
        st.heal();
        await st.tell("By dawn the ache has gone out of your bones.");
      }
    },
    "wall-smith": async st => {
      if (!st.has("wallGlass")) return st.say("wall-smith", "Bring me glass from the Fist. I'll set it in steel.");
      if (st.has("wallForged")) return st.say("wall-smith", "Don't test the edge with your thumb. I did.");
      if (await st.choose(["Equip a longsword", "Keep my weapon"], "Set a shard into a castle-forged blade? This replaces your weapon.") === 0) {
        st.arm("longsword", "Glass-edged longsword");
        st.set("wallForged");
      }
    },
    "wall-lost": async (st, a) => {
      if (!a) return;
      await st.say(a, "My boot froze to the bank. I had to leave it. Rusk is going to laugh himself sick.");
      await st.say(a, "Here's the message. The dead are climbing. Kessa saw them at the Fist. Find her at the fire, north of here.");
      st.set("wallRescue");
      st.remove(a.id);
      st.ui.banner(rank(st.s), "Tarn makes it home");
    },
    "wall-glass": async st => {
      if (!st.has("wallFist")) return st.tell("An icy spear bars the way. Face the Walker first.");
      if (st.has("wallGlass")) return st.tell("The rest lies buried for the next ranger.");
      st.give("dragonglass");
      st.set("wallGlass");
      await st.tell("A hundred arrowheads, wrapped in old sailcloth. Take them to Castle Black. The lift is in the eastern tower.");
    },
    "wall-master": async st => st.say("wall-master", st.has("wallService") ? "Take the pier for Hardhome. The road west leads back to Castle Black." : "No passage without Rusk's leave. Take the west road to Castle Black."),
    "wall-cache": async st => {
      if (st.has("wallCache")) return st.tell("A ranger has scratched a little boot into the empty box.");
      st.set("wallCache");
      st.give("bandage", 3);
    },
    "wall-lamp": async st => {
      if (st.s.place === "fist") return st.tell("A flame the size of a seed bends towards the black glass.");
      await patrol("lamp", "A trail of single bootprints leads north.", "The flame climbs the wick. A patrol whistles back.")(st);
    },
    "wall-post": patrol("post", "A raven tugs at its red thread.", "The raven settles inside your cloak."),
    "wall-nets": patrol("nets", "Hooks and salt-stiff rope.", "The fishers set the new nets before the tide turns."),
  },
  arrive: (st, p, first) => {
    if (p.id !== "castleblack" || !first) return false;
    st.ui.banner("The seventh message", "Tap Harl by the gate to find Watch Hall");
    return true;
  },
};
