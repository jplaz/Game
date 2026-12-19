// Tap to walk. A tap on the painted world becomes a route; the route steers
// the player through the input module one step at a time, exactly as a held
// direction would, so encounters, warps, ledges, trainers and scenes all fire
// as they always did. A tap on a person, a sign or a chest walks up to it and
// speaks or opens; a long press on a person calls them out.

import { input } from '../engine/input.js';
import { tileDef } from '../art/tiles.js';
import { tileAt } from '../data/maps.js';

const DIRS = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];

function key(x, y) { return y * 4096 + x; }

/**
 * Shortest walk from the player to any of `goals`, honouring ledges (you hop
 * down them, never up). Returns the tiles to step onto, in order.
 */
export function findPath(ow, goals, { limit = 6000 } = {}) {
  const start = { x: ow.player.x, y: ow.player.y };
  const goalSet = new Set(goals.map((g) => key(g.x, g.y)));
  if (goalSet.has(key(start.x, start.y))) return [];
  const came = new Map([[key(start.x, start.y), null]]);
  const queue = [start];
  let head = 0;
  const flying = ow.mount?.kind === 'fly';
  while (head < queue.length && head < limit) {
    const cur = queue[head++];
    for (const [dir, dx, dy] of DIRS) {
      let nx = cur.x + dx;
      let ny = cur.y + dy;
      const char = tileAt(ow.map, nx, ny);
      if (char == null) continue;
      if (tileDef(char).kind === 'ledge' && !flying) {
        if (dir !== 'down') continue;
        ny += 1;
        if (ow.blocked(nx, ny)) continue;
      } else if (ow.blocked(nx, ny) && !goalSet.has(key(nx, ny))) {
        continue;
      } else if (ow.blocked(nx, ny)) {
        continue;
      }
      const k = key(nx, ny);
      if (came.has(k)) continue;
      came.set(k, { x: cur.x, y: cur.y, via: { x: nx, y: ny } });
      if (goalSet.has(k)) {
        const path = [];
        let at = { x: nx, y: ny };
        while (at && !(at.x === start.x && at.y === start.y)) {
          path.unshift(at);
          const prev = came.get(key(at.x, at.y));
          at = prev ? { x: prev.x, y: prev.y } : null;
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** Where you would stand to speak to, read or open what is at (x, y). */
function standingSpots(ow, x, y) {
  const spots = [];
  for (const [, dx, dy] of DIRS) {
    const sx = x + dx;
    const sy = y + dy;
    if (!ow.blocked(sx, sy) || (sx === ow.player.x && sy === ow.player.y)) spots.push({ x: sx, y: sy, face: { x, y } });
    // Across a counter.
    if (tileAt(ow.map, sx, sy) === 'K') {
      const fx = sx + dx;
      const fy = sy + dy;
      if (!ow.blocked(fx, fy) || (fx === ow.player.x && fy === ow.player.y)) spots.push({ x: fx, y: fy, face: { x: sx, y: sy } });
    }
  }
  return spots;
}

function dirTo(from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dy < 0) return 'up';
  if (dy > 0) return 'down';
  if (dx < 0) return 'left';
  if (dx > 0) return 'right';
  return null;
}

class Router {
  constructor() {
    this.route = null;
    this.marker = null;
  }

  get active() { return Boolean(this.route); }

  cancel() {
    this.route = null;
    input.steer = null;
    input.assist.delete('b');
  }

  /**
   * Plans a walk to a tapped tile. `call` asks to call out whoever is there
   * instead of speaking to them.
   */
  tap(ow, x, y, { call = false } = {}) {
    if (!ow?.map) return false;
    const npc = ow.npcAt(x, y);
    const item = ow.itemAt?.(x, y);
    const sign = ow.signAt?.(x, y);
    const char = tileAt(ow.map, x, y);
    let route = null;
    if (npc && !npc.hidden || item || sign || char === 'W') {
      const spots = standingSpots(ow, x, y);
      if (!spots.length) return false;
      const path = findPath(ow, spots);
      if (!path) return false;
      const end = path.length ? path[path.length - 1] : { x: ow.player.x, y: ow.player.y };
      const spot = spots.find((s) => s.x === end.x && s.y === end.y) ?? spots[0];
      route = { path, act: call && npc ? 'challenge' : 'a', face: spot.face, npc, target: { x, y } };
    } else if (ow.blocked(x, y) && tileDef(char ?? '#').kind !== 'water') {
      // Somewhere you cannot stand: go as near as you can.
      const near = [];
      for (const [, dx, dy] of DIRS) if (!ow.blocked(x + dx, y + dy)) near.push({ x: x + dx, y: y + dy });
      if (!near.length) return false;
      const path = findPath(ow, near);
      if (!path) return false;
      route = { path, act: null, face: { x, y } };
    } else if (tileDef(char ?? '.').kind === 'water' && !ow.sailing && !(ow.mount && (ow.mount.kind === 'swim' || ow.mount.kind === 'fly'))) {
      // The water's edge: walk to the shore, then step off it (which is how
      // you board your ship, if she is here).
      const near = [];
      for (const [, dx, dy] of DIRS) if (!ow.blocked(x + dx, y + dy)) near.push({ x: x + dx, y: y + dy });
      const path = near.length ? findPath(ow, near) : null;
      if (!path) return false;
      route = { path, act: 'step', face: { x, y } };
    } else {
      const path = findPath(ow, [{ x, y }]);
      if (!path) return false;
      route = { path, act: null };
    }
    route.map = ow.map;
    route.i = 0;
    route.stuck = 0;
    route.replans = 0;
    this.route = route;
    this.marker = { x, y, t: 0, ok: true };
    input.assist.delete('b');
    if (route.path.length > 7) input.assist.add('b');
    return true;
  }

  /** Called every fixed step, before the scenes update. */
  update(dt, ow) {
    if (this.marker) {
      this.marker.t += dt;
      if (this.marker.t > 0.9) this.marker = null;
    }
    const r = this.route;
    if (!r) return;
    if (!ow || ow.map !== r.map || ow.manager?.current !== ow) return this.cancel();
    if (ow.busy || ow.approach) return this.cancel();
    if (ow.player.moving || ow.turnDelay > 0) return;

    const here = { x: ow.player.x, y: ow.player.y };
    while (r.i < r.path.length && r.path[r.i].x === here.x && r.path[r.i].y === here.y) r.i++;

    if (r.i >= r.path.length) {
      input.steer = null;
      input.assist.delete('b');
      // Arrived: turn to face what was tapped, then act on it.
      if (r.face) {
        const want = dirTo(here, r.face);
        if (want && ow.player.dir !== want) {
          if (r.act === 'step') { input.steer = want; return; }
          ow.player.dir = want;
          ow.turnDelay = 0.06;
          return;
        }
      }
      if (r.npc && r.face && (r.npc.x !== r.face.x || r.npc.y !== r.face.y) && r.replans < 3) {
        // They wandered off while you walked up. Try again once or twice.
        r.replans++;
        const again = this.tap(ow, r.npc.x, r.npc.y, { call: r.act === 'challenge' });
        if (!again) this.cancel();
        return;
      }
      const act = r.act;
      this.cancel();
      if (act === 'step') {
        input.steer = dirTo(here, r.face);
        this.route = { path: [], map: ow.map, i: 0, act: null, stepping: 2, replans: 9, stuck: 0 };
        return;
      }
      if (act) {
        input.press(act);
        setTimeout(() => input.release(act), 0);
      }
      return;
    }

    if (r.stepping) {
      r.stepping--;
      if (r.stepping <= 0) this.cancel();
      return;
    }

    const next = r.path[r.i];
    const dir = dirTo(here, next);
    const far = Math.abs(next.x - here.x) + Math.abs(next.y - here.y) > 2;
    if (!dir || far) return this.cancel();
    if (input.steer === dir && ow.player.dir === dir) {
      r.stuck += dt;
      if (r.stuck > 0.45) {
        // Something stepped into the way. Find another way round, once or twice.
        r.stuck = 0;
        if (r.replans++ > 2) return this.cancel();
        const goal = r.path[r.path.length - 1];
        const path = findPath(ow, [goal]);
        if (!path) return this.cancel();
        r.path = path;
        r.i = 0;
        return;
      }
    } else {
      r.stuck = 0;
    }
    input.steer = dir;
  }
}

export const router = new Router();
