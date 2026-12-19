# Throne Bound

A Game of Thrones flavoured adventure for the browser, phone first: a painted world you walk
around by tapping, people to talk to, choices the great houses remember, fights that happen right
where you stand, and beasts that ride with you (and, if they fall, are gone).

It's built on Bloom's engine and art (the garden game: `bloom/`, copied in, with small patches),
with Westeros on top of it in `throne/`: Winterfell's yard, halls and godswood, the Wolfswood,
the people, the story, the fights and the beasts.

```bash
npm install
npm start          # builds into dist/ and serves it on http://localhost:8080
npm run build      # just the build: dist/index.html + dist/game.js, and dist/artifact.html (one file)
npm run typecheck
```

GitHub Pages builds and serves `dist/` on every push (`.github/workflows/pages.yml`).

---

## The cartridge (the earlier game)

What follows is the earlier Throne Bound: the Pokémon-Emerald-style browser game (`src/`,
`index.html`) and the Game Boy Advance cartridge (`gba/`). They're kept for reference; the story's
vision carries on in the new game.


A Game-of-Thrones-flavoured, Pokémon-Emerald-style monster-collecting RPG that runs
entirely in a browser. No engine, no build step, no assets to download — every sprite,
tile, note and glyph in the game is generated from source at load time.

## Playing it

**In a browser, with nothing installed.** Push this branch and GitHub Pages serves
it. In the repository: **Settings → Pages → Source: GitHub Actions**. The workflow in
`.github/workflows/pages.yml` deploys on every push and the game appears at
`https://<your-username>.github.io/<repository>/`. Nothing to build — it is plain ES
modules and the art is drawn at load time.

**On your own machine**, if you have Node:

```bash
git clone https://github.com/<your-username>/<repository>.git
cd <repository>
npm start          # serves on http://localhost:8080
```

ES modules need `http://`, so open it through the server rather than double-clicking
`index.html`. Any static host works.

**On a Game Boy Advance, or an emulator like Delta.** `gba/thronebound.gba` is a real
cartridge image, and very nearly the whole game: swear to any of the nine houses, take
the ten sigils from wherever you start, sit the Iron Throne and hold court from it.
Two hundred and forty-one maps from Hardhome to Meereen, beasts at your heel, ships,
a hall of your own, and sound. Duels use the browser game's own damage formula,
techniques and stats, and the loser dies. See [`gba/README.md`](gba/README.md) for
what is and is not on it, how it is built out of the browser game's own art and data,
and how it is checked.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Walk (hold **X** to run) |
| **Z** / Space | Confirm, talk, advance text |
| **X** | Cancel, back |
| **R** | Mount or dismount your beast |
| **C** | Call out whoever you are facing |
| **Enter** | Pause menu |
| **M** | Mute |

Touch devices get an on-screen d-pad automatically.

## The game

You are a ward of Winterfell, sent south as Lord Eddard's errand-rider. Collect the
Great House sigils, and take the Iron Throne from Cersei — twice over, because she
does not concede the chair to someone who has only beaten her animals.

### The story

It starts in your own yard, whichever of the nine houses you swore to: your maester
runs across it with a raven from the Wall that says three words, and admits the
Citadel told every castle to file such letters and not act on them. Why nobody south
of the Neck has read a letter from the Wall in a year is the thread the whole game
pulls on. It runs through a burned village on the gold road and a girl called Wren
who counted the corn onto the wagons; the dry working in the hill where the corn
went; the carters at the Crossroads; the whispering cave on the Riverlands road and
what is kept in it; a man in good boots who keeps finding you on the kingsroad; a
child taken to the robbers' hole; the Spider; and a warm room behind the maesters'
hall in King's Landing, where it ends one of three ways. Every step of it waits on
the one before, and every answer you give is remembered.

The caves off the roads are part of it. Each is cut into something already solid —
the treeline at the head of a clearing, a crag over the pass, the face of the old
quarry on the gold road — and entered through a mouth in the rock, not a door.

### You fight too

You have your own level track, stats and equipment, entirely separate from your
creatures. **Duels** are fought in person, steel against steel, and that is how the
knights, sellswords and Kingsguard of Westeros challenge you. Beasts still use the
creature battle system — people fight as themselves.

Your gear *is* your moveset. A longsword teaches Slash, Thrust and Riposte; a
warhammer teaches Crush and Sweep; a bow teaches Loose and Volley. Armour trades
swiftness for guard. **Wind** paces the exchange: heavy techniques cost more than a
round restores, so a duel is a rhythm of spending and recovering rather than
repeating the largest number. Bleed, stagger and broken guard give it texture.

Winning pays experience, coin and sometimes the loser's own gear. Losing wounds you
and costs a fifth of your purse. Commanding a creature battle also feeds your level,
at a third of the rate, so neither style of play shuts the other out.

### The cast

Ser Rodrik and Jory hold the Winterfell yard. Theon and Robb will spar. The roads
are held by Sandor Clegane, Bronn, Brienne of Tarth, Beric Dondarrion, Ygritte,
Tormund, Jon Snow, Syrio Forel, Ramsay Bolton, Oberyn Martell, Gregor Clegane,
Ser Jaime, the Kingsguard, Grey Worm, Daario and Euron Greyjoy. Melisandre, Davos,
Olenna, Margaery, Littlefinger, Prince Doran, Maester Aemon and Daenerys hold their
own ground and have things to say about yours.

### Westeros

**243 maps** across eighteen regions, branching rather than running as a corridor:

| Region | Places |
| --- | --- |
| The North | Winterfell, the Wolfswood, the Kingsroad North, the Dreadfort |
| The Neck | Moat Cailin |
| The Wall | Castle Black, the Gift, Eastwatch-by-the-Sea |
| Beyond the Wall | The Haunted Forest, the Fist of the First Men, Craster's Keep, Hardhome |
| The Riverlands | Riverrun, the Green Fork, the Twins, the Crossroads, Harrenhal |
| The Vale | The Bloody Gate, the Stone Crow Camp, the Eyrie |
| The Westerlands | The Gold Road, Lannisport, Casterly Rock |
| The Reach | The Roseroad, Highgarden |
| Dorne | The Prince's Pass, Sunspear, the Water Gardens |
| The Stormlands | Storm's End, Shipbreaker Cliffs |
| The Crownlands | The Kingsroad, King's Landing, Flea Bottom, the Red Keep |
| Dragonstone | Dragonstone, the Sea Dragon Tower, the Dragonmont |
| The Iron Islands | The Stony Shore, Lordsport, Pyke |
| The Narrow Sea | Blackwater Bay, the Gullet, the Sunset Sea, the Stepstones, the Shivering Sea |
| Essos | Braavos, Pentos, Volantis and Meereen, each a region of its own |

Every settlement has a Maester's Hall that heals and sells supplies, and most have a
forge that sells and fits arms and armour.

### Creatures

- **42 creatures** across 16 heraldic archetypes — direwolves, dragons, krakens,
  wights, heart trees — each with base stats, IVs, an EXP curve, learnsets and
  evolutions. Two legendaries hide at the ends of the world: Ghostfang beyond the
  Wall, Blackdread under the Dragonmont.
- **12 elemental types** (Beast, Frost, Flame, Tide, Wild, Storm, Steel, Shadow,
  Faith, Venom, Stone, Wind) on a chart close enough to the originals that type
  intuition transfers. Mundane Beast attacks pass straight through Shadow creatures.
- **63 moves** with burns, freezes, paralysis, poison, sleep, stat stages, drain,
  recoil, multi-hit, priority and high-crit.
- Turn-based battles using Gen-III damage, capture and EXP formulas.

Saving is to `localStorage`, and there is a bestiary, a sigil case, a gear page and
a trainer card in the pause menu.

## Layout

```
src/
  engine/    loop, input, audio, bitmap font, sprite compiler, scene stack, RNG
  art/       tile painters, character paperdoll, creature archetypes
  data/      types, moves, species, items, gear, maps, trainers, duellists,
             scripts, music
  game/      creature instances, combat maths, player stats, world state, saving
  ui/        window frames, dialogue box
  scenes/    title, overworld, battle, duel, menu, shop, smithy, credits
tools/
  validate.mjs   world-data integrity check
gba/
  export.mjs     runs the browser game's painters and writes data.h
  main.c         the cartridge: mode 0 backgrounds, objects, a dialogue window
  crt0.s         cartridge header, boot logo, .data copy, .bss clear
  hosttest.c     runs main.c on this machine and draws what the PPU would draw
  verify.mjs     the checks a console makes before it will run a cartridge
```

### How the art works

Nothing is loaded over the network. Tiles are painted into 16×16 offscreen canvases
with a deterministic hash, so the same patch of grass looks the same every run, and
they **autotile**: each tile knows which orthogonal neighbours share its group, so
forests grow lit rims and trunks at their edges, water gets foam where it meets land,
cliffs get a sunlit cap and roofs get eaves. A tile with open sky above and below
draws a whole tree rather than a slice of canopy, which is what stops scattered
woodland reading as green bars.

People are a paperdoll at Emerald's 16×32 proportions — head, cloak, two legs — which
yields four facings and a four-step walk cycle for every NPC from one routine, so a
new character is just a new palette. Creatures are drawn front-on like sigils on a
banner: a handful of archetype painters plus a six-colour palette each. Windows are
built the way the GBA builds them, from a dark keyline, a colour band, a bright inner
bevel and a fill, with stepped corners. The font is a hand-authored 5×7 proportional
bitmap with real descenders.

### Validation

```bash
npm run validate
npm run check      # lint, validate, the map checks, and every scripted driver
npm run drivers    # the scripted drivers alone: a counter, a duel, the menu, the last act...
```

The drivers, the cartridge export and the picture tools play the real game in a real
browser, so they want Playwright: `npm install playwright` and
`npx playwright install chromium`, or a global install of both. `CHROMIUM_PATH` points
them at a Chromium of your own. `npm run lint` wants ESLint on the path.

`tools/validate.mjs` walks the world tables and catches the class of mistake a browser
only reveals when a player happens to step on it: a warp into a wall, an NPC standing
inside a tree or on a warp tile, a sign on a walkable tile that can never be faced, a
learnset naming a move that was renamed, a shop stocking an item that no longer
exists, a duellist with a technique their weapon cannot teach. It found twenty real
bugs the first time it ran, and another twenty when Westeros was built out.

## Licence

MIT. Written for fun; not affiliated with Nintendo, Game Freak, or HBO.
