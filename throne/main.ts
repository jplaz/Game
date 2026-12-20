/*
 * Throne Bound: the title over Winterfell's yard, making your rider, and then the tale.
 */
import { HAIRS, SKINS, type Look } from "../bloom/art/character";
import { resumeAudio } from "../bloom/audio/audio";
import { GARB, bearing } from "./art/garb";
import { Game, type Hooks } from "./game";
import { REALM_BOOK, WORLD } from "./realm";
import { Story } from "./story";
import { CSS } from "./style";
import { KIND, newBeast, type BeastKind } from "./pack";
import { loadSave, newSave, storeSave, type Save } from "./save";
import { UI, el } from "./ui";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=EB+Garamond:ital,wght@0,400;0,500;1,400&display=swap";

/** The world behind the title: nobody's listening yet. */
const QUIET: Hooks = { talk: () => {}, beast: () => {}, piece: () => {}, exit: () => {}, trigger: () => {}, foe: () => {}, arrived: () => {}, mark: () => null };

function lookFor(as: "lord" | "lady", hair: number, skin: number): Look {
  const base = { skin, hair, dress: 0, hat: 0, outfit: GARB.leathers, tint: "#5d4c3c", cloak: "#5f636a", fur: true };
  return as === "lord" ? { ...base, style: 12, build: 1, beard: 0 } : { ...base, style: 3, build: 0, beard: 0 };
}

function boot() {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  if (!document.querySelector('link[href*="fonts.googleapis"]')) {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = FONTS;
    document.head.append(l);
  }
  const canvas = el("canvas");
  canvas.id = "world";
  // The soft dark at the screen's edges: laid over by the browser, not painted every frame.
  const edge = el("div");
  edge.id = "edge";
  const root = el("div");
  root.id = "ui";
  document.body.append(canvas, edge, root);
  const ui = new UI(root);

  // (For a quick look at a place: #place=yard&at=fromChamber starts straight there.)
  const hash = new URLSearchParams(location.hash.slice(1));
  const jump = hash.get("place");

  const backdrop = newSave("", lookFor("lord", 1, 1));
  backdrop.place = "yard";
  const game = new Game(canvas, WORLD, backdrop);
  game.hooks = QUIET;
  game.keeping = false;
  ui.showHud(false);
  game.start();

  if (jump && WORLD[jump]) {
    const s = newSave(hash.get("name") ?? "Rowan", lookFor(hash.get("as") === "lady" ? "lady" : "lord", Number(hash.get("hair") ?? 1), Number(hash.get("skin") ?? 1)));
    s.place = jump;
    if (hash.has("rider")) {
      s.flags.opened = true;
      s.flags.heardTheRaven = true;
      s.flags.rider = true;
    }
    for (const f of (hash.get("flags") ?? "").split(",").filter(Boolean)) {
      // (A flag with a value: name:value.)
      const [k, v] = f.split(":");
      if (k) s.flags[k] = v ?? true;
    }
    for (const g of (hash.get("sigils") ?? "").split(",").filter(Boolean)) s.sigils.push(g);
    if (hash.has("quiet")) s.seen = Object.keys(WORLD);
    if (hash.has("level")) s.level = Number(hash.get("level"));
    if (hash.has("gold")) s.gold = Number(hash.get("gold"));
    for (const b of (hash.get("beasts") ?? "").split(",").filter(Boolean)) {
      const [kind, name] = b.split(":");
      if (kind && kind in KIND) s.beasts.push(newBeast(kind as BeastKind, name ?? "Ash", jump, { with: true }));
    }
    play(s, game, ui, hash.get("at") ?? undefined);
    (window as unknown as { game: Game }).game = game;
    return;
  }

  game.enter("yard", "fromSouth");
  game.frame_on(20 * 44, 15 * 44, 0.85);
  title(ui, game);
}

/** The title: carry on, or begin again. */
function title(ui: UI, game: Game) {
  const t = ui.titleEl;
  t.replaceChildren();
  t.classList.add("on");
  const h = el("h1");
  h.append("Throne", el("br"), "Bound");
  const stack = el("div", "stack");
  const saved = loadSave();
  if (saved) {
    const go = el("button", "btn", `Continue as ${saved.name}`);
    go.addEventListener("click", () => {
      resumeAudio();
      t.classList.remove("on");
      play(saved, game, ui);
    });
    stack.append(go);
  }
  const fresh = el("button", `btn${saved ? " light" : ""}`, "Begin a new tale");
  fresh.addEventListener("click", () => {
    resumeAudio();
    if (!saved) return maker(ui, game);
    // (Asked here, not in a browser pop-up: those can be blocked where the game's framed.)
    const sure = el("div", "stack");
    const yes = el("button", "btn", "Begin again");
    const no = el("button", "btn light", `Keep ${saved.name}'s tale`);
    yes.addEventListener("click", () => maker(ui, game));
    no.addEventListener("click", () => title(ui, game));
    sure.append(el("div", "fine", "Begin again? The tale you have kept will be lost."), yes, no);
    stack.replaceWith(sure);
  });
  stack.append(fresh);
  const northern = loadSave("wall");
  const wall = el("button", "btn north", northern ? `Continue the Wall · ${northern.name}` : "Start at the Wall");
  wall.addEventListener("click", () => {
    resumeAudio();
    if (!northern) return maker(ui, game, "wall");
    t.classList.remove("on");
    play(northern, game, ui);
  });
  stack.append(wall, el("div", "slot-note", "Castle Black · Separate save"));
  t.append(h, el("div", "tag", "Winter is coming. Ride before it does."), stack, el("div", "fine", "Tap the ground to walk, and people to talk. Fights happen right where you stand."));
}

/** Who you are: a name, a lord's son or daughter, hair, skin. */
function maker(ui: UI, game: Game, slot?: Save["slot"]) {
  const t = ui.titleEl;
  t.replaceChildren();
  let as: "lord" | "lady" = "lord";
  let hair = 1;
  let skin = 1;
  const box = el("div", "maker");
  const preview = el("canvas", "preview");
  preview.width = 280;
  preview.height = 300;
  const draw = () => ui.paintYou(preview, lookFor(as, hair, skin));
  const name = el("input");
  name.maxLength = 18;
  name.placeholder = "Your name";
  name.value = "";
  name.autocomplete = "off";
  const seg = el("div", "seg");
  const lord = el("button", "on", "A lord's son");
  const lady = el("button", "", "A lord's daughter");
  const pickAs = (v: "lord" | "lady") => {
    as = v;
    lord.classList.toggle("on", v === "lord");
    lady.classList.toggle("on", v === "lady");
    draw();
  };
  lord.addEventListener("click", () => pickAs("lord"));
  lady.addEventListener("click", () => pickAs("lady"));
  seg.append(lord, lady);
  const swatches = (list: readonly string[], on: number, set: (i: number) => void) => {
    const row = el("div", "swatches");
    const all: HTMLElement[] = [];
    list.forEach((c, i) => {
      const b = el("button", `sw${i === on ? " on" : ""}`);
      b.style.background = c;
      b.setAttribute("aria-label", `Colour ${i + 1}`);
      b.addEventListener("click", () => {
        for (const x of all) x.classList.remove("on");
        b.classList.add("on");
        set(i);
        draw();
      });
      all.push(b);
      row.append(b);
    });
    return row;
  };
  const begin = el("button", "btn", slot ? "Ride to Castle Black" : "Begin");
  begin.style.marginTop = "18px";
  begin.style.width = "100%";
  begin.addEventListener("click", () => {
    const n = name.value.trim() || (as === "lord" ? "Rowan" : "Alys");
    const s = newSave(n, lookFor(as, hair, skin));
    if (slot === "wall") {
      // The alternate opening resumes just after Winterfell, with the south road still open.
      s.slot = slot;
      s.place = "castleblack";
      s.flags = { opened: true, heardTheRaven: true, rider: true, joryBeaten: true, houseName: "House Stark", seat: "Winterfell", words: "Winter is Coming", "been:castleblack": true };
      s.sigils.push("wolf");
      s.level = 5;
      s.hp = s.maxHp = 50;
      s.arm = "sword";
      s.shield = true;
      s.items = { bandage: 6, "raven scroll": 1, "sigil banner": 1 };
      s.beasts.push(newBeast("pup", "Flint", "castleblack", { level: 4 }));
    }
    storeSave(s);
    t.classList.remove("on");
    play(s, game, ui);
  });
  const lab = (text: string) => el("label", "", text);
  box.append(preview, lab("Your name"), name, lab("You are"), seg, lab("Hair"), swatches(HAIRS.slice(0, 7), hair, (i) => (hair = i)), lab("Skin"), swatches(SKINS, skin, (i) => (skin = i)), begin);
  const back = el("button", "back", "Back to title");
  back.addEventListener("click", () => title(ui, game));
  box.append(back);
  t.append(box);
  draw();
}

/** The tale itself. */
function play(save: Save, game: Game, ui: UI, at?: string) {
  game.save = save;
  game.keeping = true;
  bearing(save.look, save.colors);
  const story = new Story(game, ui, REALM_BOOK);
  (window as unknown as { story: Story }).story = story;
  game.hooks = story.hooks();
  game.onBusyTap = () => ui.advance();
  ui.onMenu = () => void story.menu();
  game.frame_on(null);
  ui.showHud(true);
  ui.update(save);
  if (at) game.enter(save.place, at);
  else if (save.x || save.y) game.enter(save.place, { x: save.x, y: save.y, facing: save.facing });
  else game.enter(save.place, "start");
  let since = 0;
  game.onTick = (dt) => {
    save.played += dt / 60;
    since += dt;
    if (since > 2 && !game.fight) {
      since = 0;
      save.x = game.me.x;
      save.y = game.me.y;
      save.facing = game.me.facing;
      storeSave(save);
    }
  };
}

boot();
