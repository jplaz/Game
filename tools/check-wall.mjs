// Run with node tools/check-wall.mjs. Exercise the real map and scripts with scripted choices.
import { build } from "esbuild";
import assert from "node:assert/strict";
const bundle = await build({
  stdin: { contents: `
    export { WALL } from "./throne/areas/wall";
    export { WALL_TALE, wallGuide } from "./throne/tale/wall";
    export { isWalkable } from "./bloom/content/areas/types";
    export { newSave, loadSave, storeSave, clearSave } from "./throne/save";
  `, resolveDir: process.cwd() },
  bundle: true, write: false, format: "esm", platform: "node",
});
const { WALL, WALL_TALE: tale, isWalkable, newSave, loadSave, storeSave, clearSave, wallGuide } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
// A quick start must never replace an existing rider's story.
const slots = new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: k => slots.get(k) ?? null, setItem: (k,v) => slots.set(k,v), removeItem: k => slots.delete(k),
}});
const original = newSave("Ash", {});
slots.set("throne-bound-save-v3", JSON.stringify(original));
const northern = newSave("Fern", {});
northern.slot = "wall";
northern.place = "castleblack";
northern.flags.wallWave = true;
storeSave(northern);
assert.deepEqual(loadSave(),original);
assert.deepEqual(loadSave("wall"),northern);
clearSave("wall");
assert.deepEqual(loadSave(),original);
assert.equal(loadSave("wall"),null);
const key = (x,y) => x + "," + y;
for (const p of Object.values(WALL)) {
  const blocked = new Set(p.pieces.flatMap(q => q.tiles.map(t => key(...t))));
  for (const t of p.trees ?? []) blocked.add(key(t.tx,t.ty));
  for (const q of p.pieces) {
    if (q.enter) assert(p.exits.find(e => e.id === q.enter), q.id);
    if (q.scene) assert(tale.scenes[q.scene], q.id);
  }
  for (const a of p.people) if (a.talk) assert(tale.scenes[a.talk], a.id);
  for (const a of Object.values(p.arrivals)) {
    const seen = new Set();
    const open = [[a.tx,a.ty]];
    while (open.length) {
      const [x,y] = open.pop(), k = key(x,y);
      if (seen.has(k) || blocked.has(k) || !isWalkable(p,x,y)) continue;
      seen.add(k);
      open.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
    }
    assert(seen.size > 0, p.id + " arrival");
    for (const e of p.exits) {
      assert(seen.has(key(...e.tiles[0])), p.id + " " + e.name);
      if (e.to !== "@road") assert(WALL[e.to]?.arrivals[e.arrive], e.id);
    }
    for (const person of p.people) assert(seen.has(key(...person.at)), person.id);
    for (const q of p.pieces.filter(q=>q.scene)) {
      assert(q.tiles.some(([x,y]) => [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>seen.has(key(x+dx,y+dy)))), q.id);
    }
  }
}
for (const service of [0,1]) for (const pact of [0,1]) {
  const s = newSave("Storm", {});
  s.sigils.push("wolf");
  const choices = [2,service,pact,0,0,0,0,0,0];
  const results = ["lost","won","yielded","won","lost","won"];
  const noop = () => {};
  let waves = 0;
  const st = {
    s, game: { syncMe: noop }, ui: { banner: noop },
    get: k=>s.flags[k], has: k=>Boolean(s.flags[k]), set: (k,v=true)=>s.flags[k]=v,
    choose: ()=>choices.shift() ?? 0, give: (k,n=1)=>s.items[k]=(s.items[k]??0)+n,
    say: noop, tell: noop, heal: noop, standing: noop, remove: noop, spawn: a=>a,
    arm_foe: noop, duel: ()=>results.shift(), gold: n=>s.gold+=n, go: p=>s.place=p,
    fight: foes=>{ waves++; assert.equal(foes.length,1+pact); return results.shift(); },
  };
  const run = name=>tale.scenes["wall-"+name](st,{id:name});
  await run("warden");
  assert.equal(await tale.gates["wall-through"](st), false);
  assert.equal(await tale.gates["eastwatch-boat"](st), false);
  await run("warden");
  assert.equal(await tale.gates["wall-through"](st), true);
  await run("glass");
  assert(!s.items.dragonglass);
  await run("lost"); await run("guide"); await run("boat");
  await run("walker"); assert(!s.flags.wallFist);
  await run("walker"); await run("glass"); await run("glass");
  assert.equal(s.items.dragonglass,1);
  await run("signal"); await run("sentry");
  assert(!s.flags.wallWave && s.place === "watchhall");
  await run("sentry");
  assert(s.flags.wallWave && !s.flags.wallWon);
  s.flags = JSON.parse(JSON.stringify(s.flags));
  await run("sentry");
  assert.equal(waves,2);
  assert(s.flags.wallWon && !results.length);
  await run("warden");
  assert.equal(s.items["iron raven"],1);
  for (const task of ["lamp","post","nets"]) {
    await run("warden");
    assert.equal(s.flags.wallDuty,task);
    s.place = task === "lamp" ? "haunted" : task === "post" ? "eastwatch" : "hardhome";
    await run(task); await run("warden");
  }
  assert.equal(s.gold, 3000+900+3*180);
  assert.equal(s.flags.wallTours,3);
  assert.equal(wallGuide(s).includes("First Ranger"),service===0);
  assert.deepEqual(s.sigils,["wolf"]);
}
console.log("Wall routes, scenes, service choices, alliances, retries, rewards and patrols passed.");
