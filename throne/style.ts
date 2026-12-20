/*
 * How the game's screens look: a dark bar of iron and gold along the top, parchment cards for
 * what's said, and the fight's bar of buttons along the bottom. Cinzel for names and titles,
 * EB Garamond for what people say.
 */
export const CSS = `
:root {
  --ink: #17130f;
  --ink2: #231c16;
  --parch: #f1e8d4;
  --parch2: #e6d9bd;
  --gold: #c9a85a;
  --gold2: #e2c77e;
  --blood: #8f2a22;
  --steel: #9aa3ab;
  --frost: #dfe8ee;
  --text: #2f2620;
  --muted: #7b6a58;
  --safe-b: env(safe-area-inset-bottom, 0px);
  --safe-t: env(safe-area-inset-top, 0px);
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; height: 100%; overflow: hidden; background: var(--ink); color: var(--parch); overscroll-behavior: none; }
body { font-family: "EB Garamond", Georgia, serif; touch-action: none; -webkit-user-select: none; user-select: none; }
canvas#world { position: fixed; inset: 0; display: block; touch-action: none; }
canvas#light { position: fixed; inset: 0; width: 100%; height: 100%; display: none; pointer-events: none; mix-blend-mode: multiply; }
#edge { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(circle 78vmax at 50% 47%, rgba(20,14,12,0) 42vmin, rgba(20,14,12,.42) 78vmax); }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; padding: 0; }
.cinzel { font-family: Cinzel, Georgia, serif; letter-spacing: .04em; }

/* The bar along the top. */
#hud { position: fixed; left: 0; right: 0; top: 0; padding: calc(8px + var(--safe-t)) 12px 8px; display: flex; align-items: center; gap: 10px;
  background: linear-gradient(180deg, rgba(16,12,10,.86), rgba(16,12,10,.55) 70%, rgba(16,12,10,0)); pointer-events: none; z-index: 5; transition: opacity .3s; }
#hud.hide { opacity: 0; }
#hud > * { pointer-events: auto; }
.crest { width: 34px; height: 38px; flex: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); }
.who { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.who .nm { font-family: Cinzel, Georgia, serif; font-size: 13px; font-weight: 700; color: var(--parch); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: .05em; }
.who .nm small { color: var(--gold2); font-weight: 600; margin-left: 4px; }
.bar { height: 5px; border-radius: 3px; background: rgba(255,255,255,.12); overflow: hidden; max-width: 150px; }
.bar i { display: block; height: 100%; background: linear-gradient(90deg, #b9984c, #e2c77e); border-radius: 3px; transition: width .25s; }
.bar.xp { height: 3px; max-width: 150px; } .bar.xp i { background: #7d8fa6; }
.purse { display: flex; align-items: center; gap: 10px; font-family: Cinzel, Georgia, serif; font-size: 13px; font-weight: 700; color: var(--gold2); }
.purse span { display: flex; align-items: center; gap: 4px; }
.coin { width: 13px; height: 13px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #f6df98, #b38a3a); box-shadow: 0 0 0 1px rgba(0,0,0,.4); display: inline-block; }
.menu { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; background: rgba(255,255,255,.06); border: 1px solid rgba(201,168,90,.35); }
.menu svg { width: 18px; height: 18px; }

/* A place's name, as you come in. */
#placecard { position: fixed; left: 0; right: 0; top: calc(78px + var(--safe-t)); text-align: center; pointer-events: none; z-index: 4; opacity: 0; transition: opacity .8s; }
#placecard.on { opacity: 1; }
#placecard .t { font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 22px; letter-spacing: .14em; color: #fbf3df; text-shadow: 0 2px 12px rgba(0,0,0,.8), 0 0 2px rgba(0,0,0,.8); }
#placecard .r { font-style: italic; font-size: 15px; color: var(--gold2); text-shadow: 0 1px 8px rgba(0,0,0,.9); margin-top: 2px; }
#placecard .rule { width: 120px; height: 1px; margin: 6px auto 0; background: linear-gradient(90deg, transparent, var(--gold), transparent); }

/* A little word that comes and goes. */
#toasts { position: fixed; left: 0; right: 0; top: calc(64px + var(--safe-t)); display: flex; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; z-index: 8; }
.toast { background: rgba(241,232,212,.97); color: var(--text); border: 1px solid rgba(160,120,60,.5); border-radius: 999px; padding: 6px 14px; font-size: 15px; box-shadow: 0 6px 18px rgba(0,0,0,.35); animation: tin .25s ease-out; max-width: 86vw; text-align: center; }
.toast b { font-family: Cinzel, Georgia, serif; font-size: 13px; color: var(--blood); }
.toast.out { opacity: 0; transform: translateY(-6px); transition: all .4s; }
@keyframes tin { from { opacity: 0; transform: translateY(-8px) scale(.96); } to { opacity: 1; transform: none; } }

/* What's said. */
#card { position: fixed; left: 10px; right: 10px; bottom: calc(12px + var(--safe-b)); max-width: 560px; margin: 0 auto; z-index: 10; display: none; }
#card.on { display: block; animation: cin .22s ease-out; }
@keyframes cin { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.paper { position: relative; background: linear-gradient(180deg, #f6eedc, #ece0c6); color: var(--text); border-radius: 14px; padding: 16px 18px 14px; box-shadow: 0 14px 40px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.5), 0 0 0 1px rgba(120,90,50,.45); }
.paper::before { content: ""; position: absolute; inset: 5px; border: 1px solid rgba(150,115,60,.28); border-radius: 10px; pointer-events: none; }
.speaker { position: absolute; top: -13px; left: 16px; font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 12.5px; letter-spacing: .08em; color: #fbf3df; background: linear-gradient(180deg, #3a2d22, #241b14); padding: 5px 12px 4px; border-radius: 8px; border: 1px solid rgba(201,168,90,.7); box-shadow: 0 4px 10px rgba(0,0,0,.35); text-transform: uppercase; }
.speaker.you { background: linear-gradient(180deg, #384a3a, #222e24); }
.line { font-size: 18px; line-height: 1.38; min-height: 2.6em; }
.line.tell { font-style: italic; color: #4b3c30; }
.more { position: absolute; right: 14px; bottom: 8px; color: var(--muted); font-size: 12px; animation: bob 1.1s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(3px); } }
.choices { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.choice { text-align: left; background: rgba(255,255,255,.55); border: 1px solid rgba(140,105,55,.45); border-radius: 10px; padding: 10px 13px; font-size: 16.5px; color: var(--text); line-height: 1.3; transition: transform .08s, background .15s; }
.choice:active { transform: scale(.985); background: rgba(255,255,255,.85); }
.choice small { display: block; color: var(--muted); font-size: 13.5px; font-style: italic; margin-top: 2px; }
.ask { display: flex; gap: 8px; margin-top: 12px; }
.ask input { flex: 1; min-width: 0; font: inherit; font-size: 18px; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(140,105,55,.55); background: #fffaf0; color: var(--text); }
.btn { font-family: Cinzel, Georgia, serif; font-weight: 700; letter-spacing: .06em; font-size: 14px; padding: 11px 18px; border-radius: 10px; background: linear-gradient(180deg, #3a2d22, #241b14); color: #fbf3df; border: 1px solid rgba(201,168,90,.75); box-shadow: 0 4px 12px rgba(0,0,0,.3); }
.btn:active { transform: translateY(1px); }
.btn.light { background: rgba(255,255,255,.6); color: var(--text); border-color: rgba(140,105,55,.5); }

/* The fight. */
#fightbar { position: fixed; left: 0; right: 0; bottom: 0; padding: 10px 12px calc(12px + var(--safe-b)); z-index: 9; display: none;
  background: linear-gradient(0deg, rgba(14,10,8,.92), rgba(14,10,8,.7) 75%, rgba(14,10,8,0)); }
#fightbar.on { display: block; animation: cin .25s ease-out; }
.fb-top { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
.fb-foe { flex: 1; min-width: 0; }
.fb-foe .nm { font-family: Cinzel, Georgia, serif; font-size: 12.5px; font-weight: 700; letter-spacing: .06em; color: #f3d9c9; }
.fb-foe .bar, .fb-me .bar { max-width: none; height: 7px; } .fb-foe .bar i { background: linear-gradient(90deg, #8f2a22, #d0563f); }
.fb-me { width: 42%; }
.fb-me .nm { font-family: Cinzel, Georgia, serif; font-size: 12px; color: var(--parch); display: flex; justify-content: space-between; }
.fb-me .bar.wind i { background: linear-gradient(90deg, #6f8fa8, #b8d3e6); }
.fb-me .bar.hp { margin-bottom: 4px; }
.hint { font-size: 15px; font-style: italic; color: #f4e6c4; text-align: center; margin: -2px 6px 8px; text-shadow: 0 1px 4px rgba(0,0,0,.8); }
.fb-row { display: flex; align-items: flex-end; justify-content: center; gap: 10px; }
.act { position: relative; width: 66px; height: 66px; border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle at 50% 35%, #4a3a2c, #1f1813); border: 1.5px solid rgba(201,168,90,.8); box-shadow: 0 6px 16px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.15); color: #fbf3df; touch-action: none; }
.act svg { width: 28px; height: 28px; }
.act span { position: absolute; bottom: -17px; left: 50%; transform: translateX(-50%); font-family: Cinzel, Georgia, serif; font-size: 10.5px; letter-spacing: .06em; white-space: nowrap; color: #e9dcc0; }
.act.big { width: 80px; height: 80px; } .act.big svg { width: 34px; height: 34px; }
.act.guard { background: radial-gradient(circle at 50% 35%, #3b4a55, #182026); border-color: rgba(170,195,215,.85); }
.act.guard.on { box-shadow: 0 0 0 4px rgba(190,220,240,.35), 0 6px 16px rgba(0,0,0,.5); transform: scale(.96); }
.act.small { width: 48px; height: 48px; } .act.small svg { width: 20px; height: 20px; }
.act[disabled], .act.dim { opacity: .45; }
.act .ring { position: absolute; inset: -4px; border-radius: 50%; }
.act:active { transform: scale(.95); }
.fb-row.under { margin-top: 26px; gap: 8px; }
.chip { font-size: 14px; padding: 7px 11px; border-radius: 999px; background: rgba(241,232,212,.12); border: 1px solid rgba(241,232,212,.35); color: var(--parch); }
.chip.warn { border-color: rgba(220,120,100,.8); background: rgba(143,42,34,.35); }
#banner { position: fixed; left: 0; right: 0; top: 34%; text-align: center; z-index: 11; pointer-events: none; opacity: 0; transition: opacity .3s, transform .3s; transform: scale(.94); }
#banner.on { opacity: 1; transform: none; }
#banner .t { font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 34px; letter-spacing: .12em; color: #fbefd0; text-shadow: 0 3px 16px rgba(0,0,0,.85), 0 0 3px #000; }
#banner .s { font-style: italic; font-size: 17px; color: var(--gold2); text-shadow: 0 2px 8px #000; }

/* A sheet (the menu, your beast, your satchel). */
#sheet { position: fixed; inset: 0; z-index: 20; display: none; background: rgba(8,6,5,.55); }
#sheet.on { display: block; }
.sheet { position: absolute; left: 0; right: 0; bottom: 0; max-height: 82vh; overflow: auto; background: linear-gradient(180deg, #f6eedc, #eadcc0); color: var(--text); border-radius: 18px 18px 0 0; padding: 18px 16px calc(18px + var(--safe-b)); box-shadow: 0 -10px 40px rgba(0,0,0,.5); animation: sup .25s ease-out; max-width: 620px; margin: 0 auto; }
@keyframes sup { from { transform: translateY(30px); opacity: .4; } to { transform: none; opacity: 1; } }
.sheet h2 { font-family: Cinzel, Georgia, serif; font-size: 19px; margin: 0 0 2px; letter-spacing: .06em; color: #3a2a1d; }
.sheet .sub { color: var(--muted); font-style: italic; margin-bottom: 12px; }
.tabs { display: flex; gap: 6px; margin: 6px 0 14px; overflow-x: auto; }
.tab { font-family: Cinzel, Georgia, serif; font-size: 12.5px; font-weight: 700; letter-spacing: .05em; padding: 8px 12px; border-radius: 999px; border: 1px solid rgba(140,105,55,.45); color: #5a4532; background: rgba(255,255,255,.4); white-space: nowrap; }
.tab.on { background: #2e231a; color: #fbf3df; border-color: #2e231a; }
.row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid rgba(140,105,55,.22); }
.row:last-child { border-bottom: 0; }
.row .grow { flex: 1; min-width: 0; }
.row .t { font-weight: 600; font-size: 17px; }
.row .d { color: var(--muted); font-size: 14.5px; font-style: italic; }
.row.gone { opacity: .6; }
.row .portrait { width: 52px; height: 46px; flex: none; }
.acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sig { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.sig div { aspect-ratio: 1; border-radius: 12px; display: grid; place-items: center; text-align: center; font-family: Cinzel, Georgia, serif; font-size: 11px; padding: 6px; border: 1px dashed rgba(140,105,55,.45); color: #9a8670; }
.sig div.won { border: 1px solid #8a6a3a; background: radial-gradient(circle, #fff6dc, #ead7a6); color: #3a2a1d; }
.sig div { grid-template-rows: auto auto; align-content: center; gap: 7px; }
.sig div canvas { width: 50px; height: 56px; filter: drop-shadow(0 1px 1.5px rgba(60,40,20,.35)); }
.sig div b { font-size: 26px; font-weight: 700; color: #b9a283; height: 56px; display: grid; place-items: center; font-family: Cinzel, Georgia, serif; }
.sig div span { line-height: 1.15; }
.sheet .now { border: 1px solid rgba(140,105,55,.45); background: linear-gradient(180deg, rgba(255,246,220,.75), rgba(234,215,166,.55)); border-radius: 12px; padding: 10px 14px 12px; margin: 2px 0 12px; font-size: 16.5px; line-height: 1.4; color: #2f2318; }
.sheet .now .k { font-family: Cinzel, Georgia, serif; font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; color: #8a6a3a; margin-bottom: 3px; }
.sheet .also { color: var(--muted); font-style: italic; font-size: 14.5px; margin: -4px 2px 12px; }
.sheet .where { margin-top: 10px; }
.close { position: absolute; right: 14px; top: 12px; width: 34px; height: 34px; border-radius: 50%; background: rgba(0,0,0,.06); font-size: 20px; color: #5a4532; }
.bars2 { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; align-items: center; font-size: 14px; }
.bars2 .bar { max-width: none; background: rgba(0,0,0,.12); }

/* The title. */
#title { position: fixed; inset: 0; z-index: 30; display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; background: radial-gradient(ellipse at 50% 40%, rgba(16,12,10,.25), rgba(16,12,10,.85)); }
#title.on { display: flex; overflow-y: auto; touch-action: pan-y; justify-content: safe center; }
#title > * { flex-shrink: 0; }
#title .btn.north { background: linear-gradient(#39566c, #182d40); border-color: #b5d4dd; color: #f3faff; }
#title .slot-note { font-size: 15px; color: #d6e9f3; margin-top: -5px; text-shadow: 0 1px 4px #101921; }
.maker .back { display: block; margin: 4px auto 0; padding: 12px 20px; font-size: 16px; color: #fff2d9; }
@media (max-height: 680px) {
  #title .preview { width: 84px; height: 90px; }
  #title .sw { width: 33px; height: 33px; }
  #title .swatches { gap: 7px; }
}
#placecard.on ~ #toasts { top: calc(148px + var(--safe-t)); }
#title h1 { font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: clamp(38px, 11vw, 64px); letter-spacing: .12em; margin: 0; color: #fbf1d8; text-shadow: 0 4px 24px rgba(0,0,0,.9), 0 0 2px #000; line-height: 1.05; }
#title .tag { font-style: italic; font-size: 19px; color: var(--gold2); margin: 10px 0 34px; text-shadow: 0 2px 10px #000; }
#title .stack { display: flex; flex-direction: column; gap: 12px; width: min(320px, 86vw); }
#title .btn { font-size: 15px; padding: 14px; }
#title .fine { margin-top: 24px; font-size: 13px; color: rgba(241,232,212,.6); font-style: italic; max-width: 320px; }
.maker { width: min(420px, 92vw); text-align: left; }
.maker label { display: block; font-family: Cinzel, Georgia, serif; font-size: 12px; letter-spacing: .08em; color: var(--gold2); margin: 14px 0 6px; }
.maker input { width: 100%; font: inherit; font-size: 19px; padding: 11px 14px; border-radius: 12px; border: 1px solid rgba(201,168,90,.6); background: rgba(255,250,240,.95); color: var(--text); }
.swatches { display: flex; gap: 10px; flex-wrap: wrap; }
.sw { width: 40px; height: 40px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25); box-shadow: 0 2px 6px rgba(0,0,0,.4); }
.sw.on { border-color: var(--gold2); box-shadow: 0 0 0 3px rgba(226,199,126,.35); }
.seg { display: flex; gap: 8px; }
.seg button { flex: 1; padding: 10px; border-radius: 10px; border: 1px solid rgba(201,168,90,.5); background: rgba(255,255,255,.08); font-family: Cinzel, Georgia, serif; font-size: 13px; letter-spacing: .05em; }
.seg button.on { background: rgba(226,199,126,.25); border-color: var(--gold2); }
.preview { display: block; margin: 6px auto 0; width: 140px; height: 150px; }
`;
