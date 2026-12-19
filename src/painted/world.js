// The painted world: draws the overworld scene full-screen in the watercolor
// hand. It reads the Overworld's own state (map, player, people, mount, ship,
// the dragon in the sky) and never changes it; every rule of the game stays
// where it was.

import { TILE_DEFS } from '../art/tiles.js';
import { playerAppearance } from '../game/player.js';
import { regionOf } from '../data/maps.js';
import { creatureSpecies } from '../game/creature.js';
import { species as getSpecies } from '../data/species.js';
import { activeCompanion } from '../game/company.js';
import { ship } from '../game/ship.js';
import { shipSprite } from '../art/ship.js';
import { creatureSprite } from '../art/creatures.js';
import { flag, winterStage } from '../game/state.js';
import { dayFraction } from '../game/clock.js';
import {
  PX, groundOf, layerOf, tileAt, paintGround, isStructure, paintStructure, isFlat, paintFlat,
  standsUp, standingSprite, hasTufts, tuftSprite,
} from './tiles.js';
import { TILE_GROUP, tileCanvas } from '../art/tiles.js';
import { drawPerson } from './people.js';
import { seeded, hash, glow, paper, rgba, shade } from './paint.js';
import { PAL, toneOf } from './palette.js';

const CHUNK = 8;
const P = PX;

function kindOf(char) {
  return TILE_DEFS[char]?.kind ?? 'floor';
}

/** What a tile's painters need to know about where it stands. */
function tileInfo(map, x, y, region, tone) {
  const here = tileAt(map, x, y);
  const group = TILE_GROUP[here];
  const t = {
    map, x, y, region, tone, indoor: Boolean(map.indoor),
    at: (dx, dy) => tileAt(map, x + dx, y + dy),
    sameChar: (dx, dy) => {
      const c = tileAt(map, x + dx, y + dy);
      return c === null ? true : c === here;
    },
    sameGroup: (dx, dy) => {
      const c = tileAt(map, x + dx, y + dy);
      if (c === null) return true;
      return c === here || (group && TILE_GROUP[c] === group);
    },
    same: (dx, dy) => t.sameChar(dx, dy),
    waterAt: (dx, dy) => {
      const c = tileAt(map, x + dx, y + dy);
      if (c === null) return true;
      return kindOf(c) === 'water' || c === 't' || c === '+';
    },
    lower: (dx, dy) => {
      const c = tileAt(map, x + dx, y + dy);
      if (c === null) return false;
      return layerOf(groundOf(map, x + dx, y + dy)) < layerOf(groundOf(map, x, y));
    },
  };
  return t;
}

function tall(char) {
  if (!char) return false;
  const g = TILE_GROUP[char];
  return ['building', 'plaster', 'castle', 'roof', 'slate', 'pitch', 'clay', 'thatch', 'rock', 'cave'].includes(g)
    || char === 'I' || char === 'B' || char === 'K' || char === 'h' || char === 'x';
}

/* The sleeping dragon of Dragonstone is nine pixel tiles with no painted
   hand of its own yet: drawn from the cartridge art, scaled up softly. */
function pixelTile(ctx, map, char, x, y) {
  const art = tileCanvas(char, 0, 0, groundOf(map, x, y));
  if (!art) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, 0, 0, P, P);
  ctx.restore();
}

function paintChunk(map, cx, cy, region, tone) {
  const c = document.createElement('canvas');
  c.width = CHUNK * P;
  c.height = CHUNK * P;
  const ctx = c.getContext('2d');
  const x0 = cx * CHUNK;
  const y0 = cy * CHUNK;

  // Grounds, lowest first, with a tile of margin so spills cross chunk seams.
  const grounds = [];
  for (let y = y0 - 1; y <= y0 + CHUNK; y++) {
    for (let x = x0 - 1; x <= x0 + CHUNK; x++) {
      if (tileAt(map, x, y) === null) continue;
      const g = groundOf(map, x, y);
      grounds.push({ x, y, g, layer: layerOf(g) });
    }
  }
  grounds.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);
  for (const { x, y, g } of grounds) {
    ctx.save();
    ctx.translate((x - x0) * P, (y - y0) * P);
    paintGround(ctx, g, seeded(hash(x, y, 1)), tileInfo(map, x, y, region, tone));
    ctx.restore();
  }

  // Structures and things that lie flat.
  for (let y = y0; y < y0 + CHUNK; y++) {
    for (let x = x0; x < x0 + CHUNK; x++) {
      const char = tileAt(map, x, y);
      if (char === null) continue;
      const t = tileInfo(map, x, y, region, tone);
      ctx.save();
      ctx.translate((x - x0) * P, (y - y0) * P);
      if (isStructure(char)) paintStructure(ctx, char, seeded(hash(x, y, 2)), t);
      else if (isFlat(char)) paintFlat(ctx, char, seeded(hash(x, y, 3)), t);
      else if (char >= '1' && char <= '9') pixelTile(ctx, map, char, x, y);
      ctx.restore();
    }
  }

  // Shadows cast by walls, roofs and rock onto the ground south-east of them.
  for (let y = y0; y < y0 + CHUNK; y++) {
    for (let x = x0; x < x0 + CHUNK; x++) {
      const char = tileAt(map, x, y);
      if (char === null || tall(char)) continue;
      const px = (x - x0) * P;
      const py = (y - y0) * P;
      if (tall(tileAt(map, x, y - 1))) {
        const g = ctx.createLinearGradient(0, py, 0, py + P * 0.42);
        g.addColorStop(0, rgba(tone.shadow, 0.5));
        g.addColorStop(1, rgba(tone.shadow, 0));
        ctx.fillStyle = g;
        ctx.fillRect(px, py, P, P * 0.42);
      }
      if (tall(tileAt(map, x - 1, y))) {
        const g = ctx.createLinearGradient(px, 0, px + P * 0.3, 0);
        g.addColorStop(0, rgba(tone.shadow, 0.35));
        g.addColorStop(1, rgba(tone.shadow, 0));
        ctx.fillStyle = g;
        ctx.fillRect(px, py, P * 0.3, P);
      }
    }
  }
  paper(ctx, 0, 0, c.width, c.height, 0.1);
  return c;
}

// ------------------------------------------------------------ atmosphere --

function weatherOf(region, indoor, stage) {
  if (indoor) return null;
  const tone = toneOf(region);
  if (region === 'Beyond the Wall' || region === 'The Wall') return { kind: 'snow', amount: 1 };
  if (region === 'The North') return { kind: 'snow', amount: 0.55 + Math.min(0.45, stage * 0.12) };
  if (tone.ash) return { kind: 'ash', amount: 0.6 };
  if (tone.damp) return { kind: 'rain', amount: 0.5 };
  if (tone.warm >= 0.8) return { kind: 'dust', amount: 0.4 };
  if (stage >= 2) return { kind: 'snow', amount: Math.min(1, stage * 0.2) };
  return null;
}

export class PaintedWorld {
  constructor() {
    this.chunks = new Map();
    this.mapKey = null;
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };      // a look about, in tiles, away from the player
    this.panVel = { x: 0, y: 0 };
    this.particles = [];
    this.lights = [];
    this.smoke = [];
    this.time = 0;
    this.lastCam = null;
  }

  reset() {
    this.chunks.clear();
    this.mapKey = null;
  }

  /** Screen pixels (css) per tile. */
  tileSize(view) {
    const base = Math.max(38, Math.min(76, Math.min(view.w / 9.2, view.h / 10.5)));
    return base * this.zoom;
  }

  zoomBy(factor, cx, cy, view) {
    const before = this.zoom;
    this.zoom = Math.max(0.6, Math.min(2.2, this.zoom * factor));
    // Keep the point under the fingers where it was.
    if (this.lastCam && before !== this.zoom) {
      const T0 = this.tileSize(view) / this.zoom * before;
      const T1 = this.tileSize(view);
      const wx = (cx + this.lastCam.x) / T0;
      const wy = (cy + this.lastCam.y) / T0;
      const nx = wx * T1 - cx;
      const ny = wy * T1 - cy;
      this.pan.x += (nx - this.lastCam.x * T1 / T0) / T1;
      this.pan.y += (ny - this.lastCam.y * T1 / T0) / T1;
    }
  }

  panBy(dx, dy, view) {
    const T = this.tileSize(view);
    this.pan.x -= dx / T;
    this.pan.y -= dy / T;
    const lim = 7;
    this.pan.x = Math.max(-lim, Math.min(lim, this.pan.x));
    this.pan.y = Math.max(-lim, Math.min(lim, this.pan.y));
  }

  /** Lets the view drift back to the player once they set off walking. */
  recentre(dt, moving) {
    const k = moving ? Math.min(1, dt * 3.5) : 0;
    this.pan.x -= this.pan.x * k;
    this.pan.y -= this.pan.y * k;
  }

  screenToTile(sx, sy, view) {
    const cam = this.lastCam;
    if (!cam) return null;
    const T = this.tileSize(view);
    return { x: Math.floor((sx + cam.x) / T), y: Math.floor((sy + cam.y) / T) };
  }

  /** Where a tile's top-left corner is on screen. */
  tileToScreen(x, y, view) {
    const cam = this.lastCam;
    if (!cam) return null;
    const T = this.tileSize(view);
    return { x: x * T - cam.x, y: y * T - cam.y, T };
  }

  prepare(ow) {
    const key = `${ow.map.id}|${ow.map.width}x${ow.map.height}|${ow.dressing ?? ''}`;
    if (key === this.mapKey && this.map === ow.map) return;
    this.mapKey = key;
    this.map = ow.map;
    this.chunks.clear();
    this.region = regionOf(ow.map.id);
    this.tone = toneOf(this.region);
    this.pan = { x: 0, y: 0 };
    this.lights = [];
    this.chimneys = [];
    const m = ow.map;
    for (let y = 0; y < m.height; y++) {
      for (let x = 0; x < m.width; x++) {
        const c = tileAt(m, x, y);
        if (c === 'F') this.lights.push({ x: x + 0.5, y: y + 0.25, r: 3.2, color: PAL.fire, flicker: true });
        else if (c === 'h') this.lights.push({ x: x + 0.5, y: y + 0.85, r: 3, color: PAL.fire, flicker: true });
        else if (c === 'x') this.lights.push({ x: x + 0.5, y: y + 0.7, r: 2.8, color: '#ff8a3a', flicker: true });
        else if (c === 'w') this.lights.push({ x: x + 0.5, y: y + 0.45, r: 1.7, color: '#ffc870', night: true });
        else if (c === 'n') this.chimneys.push({ x: x + 0.5, y: y - 0.7 });
      }
    }
    this.particles = [];
    this.smoke = [];
  }

  chunk(cx, cy) {
    const key = `${cx},${cy}`;
    let c = this.chunks.get(key);
    if (!c) {
      c = paintChunk(this.map, cx, cy, this.region, this.tone);
      this.chunks.set(key, c);
    }
    return c;
  }

  update(dt, ow, view) {
    this.prepare(ow);
    this.time += dt;
    this.recentre(dt, Boolean(ow.player.moving));
    const weather = weatherOf(this.region, ow.map?.indoor, winterStage?.() ?? 0);
    const want = weather ? Math.round(110 * weather.amount) : 0;
    while (this.particles.length < want) this.particles.push(this.spawn(weather, view, true));
    if (this.particles.length > want) this.particles.length = want;
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.t += dt;
      if (p.y > view.h + 20 || p.x < -30 || p.x > view.w + 30) Object.assign(p, this.spawn(weather, view, false));
    }
    // Smoke from the chimneys.
    if (!ow.map?.indoor && this.chimneys.length && Math.random() < dt * 6) {
      const ch = this.chimneys[Math.floor(Math.random() * this.chimneys.length)];
      this.smoke.push({ x: ch.x, y: ch.y, t: 0, life: 3 + Math.random() * 2, r: 0.12 + Math.random() * 0.08 });
    }
    for (const s of this.smoke) {
      s.t += dt;
      s.y -= dt * 0.35;
      s.x += dt * 0.18;
      s.r += dt * 0.08;
    }
    this.smoke = this.smoke.filter((s) => s.t < s.life);
  }

  spawn(weather, view, anywhere) {
    const kind = weather?.kind ?? 'snow';
    const x = Math.random() * (view.w + 40) - 20;
    const y = anywhere ? Math.random() * view.h : -10 - Math.random() * 40;
    if (kind === 'rain') return { kind, x, y, vx: -60, vy: 520 + Math.random() * 180, t: 0, s: 1 };
    if (kind === 'ash') return { kind, x, y, vx: 14 + Math.random() * 10, vy: 22 + Math.random() * 18, t: Math.random() * 9, s: 1 + Math.random() * 1.6 };
    if (kind === 'dust') return { kind, x, y: anywhere ? y : Math.random() * view.h, vx: 30 + Math.random() * 30, vy: (Math.random() - 0.5) * 8, t: 0, s: 0.8 + Math.random() };
    return { kind, x, y, vx: -12 + Math.random() * 10, vy: 34 + Math.random() * 40, t: Math.random() * 9, s: 1 + Math.random() * 2 };
  }

  // ------------------------------------------------------------------ draw --

  draw(ctx, ow, view) {
    this.prepare(ow);
    const map = ow.map;
    const T = this.tileSize(view);
    const k = T / P;
    const pp = ow.playerPixel();
    // Player position in tiles (the overworld counts in sixteen-pixel tiles).
    const ptx = pp.x / 16;
    const pty = pp.y / 16;
    let camX = (ptx + 0.5 + this.pan.x) * T - view.w / 2;
    let camY = (pty + 0.5 + this.pan.y) * T - view.h / 2;
    const mapW = map.width * T;
    const mapH = map.height * T;
    camX = mapW <= view.w ? (mapW - view.w) / 2 : Math.max(0, Math.min(mapW - view.w, camX));
    camY = mapH <= view.h ? (mapH - view.h) / 2 : Math.max(-view.top * 0.5, Math.min(mapH - view.h, camY));
    if (ow.shake > 0) camX += Math.sin(ow.shake * 60) * 4;
    this.lastCam = { x: camX, y: camY };

    ctx.fillStyle = map.indoor ? '#0c0a08' : '#10141a';
    ctx.fillRect(0, 0, view.w, view.h);

    // Ground and structures, from the cached chunks.
    const c0x = Math.max(0, Math.floor(camX / (T * CHUNK)));
    const c0y = Math.max(0, Math.floor(camY / (T * CHUNK)));
    const c1x = Math.min(Math.ceil(map.width / CHUNK) - 1, Math.floor((camX + view.w) / (T * CHUNK)));
    const c1y = Math.min(Math.ceil(map.height / CHUNK) - 1, Math.floor((camY + view.h) / (T * CHUNK)));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let cy = c0y; cy <= c1y; cy++) {
      for (let cx = c0x; cx <= c1x; cx++) {
        const sx = cx * CHUNK * T - camX;
        const sy = cy * CHUNK * T - camY;
        // A hair of overlap hides the seam between chunks at fractional scales.
        ctx.drawImage(this.chunk(cx, cy), Math.floor(sx), Math.floor(sy), Math.ceil(CHUNK * T) + 1, Math.ceil(CHUNK * T) + 1);
      }
    }

    const tx0 = Math.max(0, Math.floor(camX / T) - 1);
    const ty0 = Math.max(0, Math.floor(camY / T) - 1);
    const tx1 = Math.min(map.width - 1, Math.ceil((camX + view.w) / T) + 1);
    const ty1 = Math.min(map.height - 1, Math.ceil((camY + view.h) / T) + 2);

    this.drawWater(ctx, map, tx0, ty0, tx1, ty1, T, camX, camY);

    // Everything that stands up, in depth order.
    const drawables = [];
    const region = this.region;
    const tone = this.tone;
    for (let y = ty0; y <= ty1; y++) {
      for (let x = tx0; x <= tx1; x++) {
        const char = tileAt(map, x, y);
        if (!char) continue;
        if (standsUp(char)) {
          const t = tileInfo(map, x, y, region, tone);
          const s = standingSprite(char, map, x, y, t);
          const sx = (x + 0.5) * T - camX;
          const sy = (y + 1) * T - camY;
          drawables.push({ y: y + 1, draw: () => ctx.drawImage(s.canvas, sx - s.footX * k, sy - s.footY * k, s.canvas.width * k, s.canvas.height * k) });
        } else if (hasTufts(char)) {
          const t = tileInfo(map, x, y, region, tone);
          const s = tuftSprite(char, t, hash(x, y) % 4);
          const sx = x * T - camX;
          const sy = (y + 1) * T - camY;
          drawables.push({ y: y + 1.001, draw: () => ctx.drawImage(s.canvas, sx - s.footX * k, sy - s.footY * k, s.canvas.width * k, s.canvas.height * k) });
        }
      }
    }

    for (const item of map.items ?? []) {
      if (flag(item.flag)) continue;
      if (item.x < tx0 || item.x > tx1 || item.y < ty0 || item.y > ty1) continue;
      const t = tileInfo(map, item.x, item.y, region, tone);
      const s = standingSprite('j', map, item.x, item.y, t);
      const sx = (item.x + 0.5) * T - camX;
      const sy = (item.y + 1) * T - camY;
      drawables.push({ y: item.y + 1, draw: () => ctx.drawImage(s.canvas, sx - s.footX * k, sy - s.footY * k, s.canvas.width * k, s.canvas.height * k) });
    }

    const lerp = (who) => {
      if (!who.moving) return { x: who.x, y: who.y };
      const t = Math.min(1, who.moving.t);
      return {
        x: who.moving.fromX + (who.moving.toX - who.moving.fromX) * t,
        y: who.moving.fromY + (who.moving.toY - who.moving.fromY) * t,
      };
    };

    for (const npc of ow.npcs) {
      if (npc.hidden) continue;
      const at = lerp(npc);
      if (at.x < tx0 - 1 || at.x > tx1 + 1 || at.y < ty0 - 1 || at.y > ty1 + 1) continue;
      const fx = (at.x + 0.5) * T - camX;
      const fy = (at.y + 0.9) * T - camY;
      if (npc.beast) {
        const art = creatureSprite(getSpecies(npc.beast));
        const size = T * (npc.huge ? 2.6 : 1.7);
        drawables.push({ y: at.y + 0.99, draw: () => this.drawBeast(ctx, art, fx, fy, size, npc.dir === 'left') });
        continue;
      }
      drawables.push({ y: at.y + 0.99, draw: () => drawPerson(ctx, npc.sprite, npc.dir, npc.moving ? npc.step : 0, fx, fy, k) });
    }

    const ally = activeCompanion();
    if (ally && ow.follower) {
      const f = ow.follower;
      const at = lerp(f);
      const fx = (at.x + 0.5) * T - camX;
      const fy = (at.y + 0.9) * T - camY;
      drawables.push({ y: at.y + 0.98, draw: () => drawPerson(ctx, ally.sprite, f.dir, f.moving ? f.step : 0, fx, fy, k) });
    }

    const look = playerAppearance();
    const fx = (ptx + 0.5) * T - camX;
    const fy = (pty + 0.9) * T - camY - (pp.lift / 16) * T;
    drawables.push({
      y: pty + 0.99,
      draw: () => {
        const hull = ow.sailing ? ship()?.id : null;
        if (hull) {
          const dir = ow.player.dir;
          const sideways = dir === 'left' || dir === 'right';
          const art = shipSprite(hull, sideways ? 'left' : 'up');
          const size = T * 2.1;
          ctx.save();
          ctx.translate(fx, fy - T * 0.35);
          ctx.scale(dir === 'right' ? -1 : 1, dir === 'down' ? -1 : 1);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(art, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
        if (ow.mount) {
          const art = creatureSprite(creatureSpecies(ow.mount.creature));
          const bob = ow.player.moving ? Math.sin(ow.player.moving.t * Math.PI * 2) * 2 : 0;
          this.drawBeast(ctx, art, fx, fy + bob, T * 1.9, ow.player.dir === 'left');
          drawPerson(ctx, look, ow.player.dir, 0, fx, fy - T * 0.62 + bob, k);
          return;
        }
        drawPerson(ctx, look, ow.player.dir, ow.player.step, fx, fy, k);
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    this.drawSmoke(ctx, T, camX, camY);
    this.drawLight(ctx, ow, view, T, camX, camY);
    this.drawWeather(ctx, view);
    this.drawSkyDragon(ctx, ow, view);
    if (ow.flash) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ow.flash.time / ow.flash.max));
      ctx.fillStyle = ow.flash.color;
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.restore();
    }
    this.drawAlert(ctx, ow, T, camX, camY);
    this.drawVignette(ctx, view);
    if (ow.arranging) {
      // Furniture being carried about your own hall: the original drawing,
      // laid over the painted floor at the same scale.
      ctx.save();
      const s = T / 16;
      ctx.scale(s, s);
      ctx.imageSmoothingEnabled = false;
      ow.drawArranging(ctx, camX / s, camY / s);
      ctx.restore();
    }
  }

  drawBeast(ctx, art, fx, fy, size, flip) {
    ctx.save();
    const shadowW = size * 0.34;
    ctx.translate(fx, fy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowW);
    g.addColorStop(0, 'rgba(20,22,26,0.4)');
    g.addColorStop(1, 'rgba(20,22,26,0)');
    ctx.fillStyle = g;
    ctx.scale(1, 0.32);
    ctx.fillRect(-shadowW, -shadowW, shadowW * 2, shadowW * 2);
    ctx.restore();
    ctx.save();
    ctx.translate(fx, fy);
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, 0, 0, art.width, art.height, -size / 2, -size * 0.94, size, size);
    ctx.restore();
  }

  drawWater(ctx, map, tx0, ty0, tx1, ty1, T, camX, camY) {
    const t = this.time;
    ctx.save();
    ctx.strokeStyle = 'rgba(230,240,240,0.35)';
    ctx.lineWidth = Math.max(1, T / 34);
    ctx.lineCap = 'round';
    for (let y = ty0; y <= ty1; y++) {
      for (let x = tx0; x <= tx1; x++) {
        const c = tileAt(map, x, y);
        if (c !== '~' && c !== ':') continue;
        const ph = (hash(x, y) % 100) / 100;
        const wave = (t * 0.45 + ph) % 1;
        const a = Math.sin(wave * Math.PI);
        if (a < 0.2) continue;
        ctx.globalAlpha = a * 0.6;
        const sx = x * T - camX + T * (0.2 + ph * 0.4);
        const sy = y * T - camY + T * (0.3 + ((ph * 7) % 1) * 0.5);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + T * 0.12, sy - T * 0.05, sx + T * 0.24, sy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawSmoke(ctx, T, camX, camY) {
    for (const s of this.smoke) {
      const a = Math.sin((s.t / s.life) * Math.PI) * 0.35;
      glow(ctx, s.x * T - camX, s.y * T - camY, s.r * T * 1.6, '#c8c4bc', a);
    }
  }

  /** How dark it is out, 0 at noon to about 0.6 at midnight. */
  darkness(ow) {
    if (ow.map.indoor) return 0.16;
    const f = dayFraction();
    // Dawn 0-0.1, day to 0.55, dusk to 0.7, night after.
    if (f < 0.1) return 0.38 * (1 - f / 0.1) + 0.05;
    if (f < 0.5) return 0.05;
    if (f < 0.7) return 0.05 + ((f - 0.5) / 0.2) * 0.38;
    return 0.43;
  }

  drawLight(ctx, ow, view, T, camX, camY) {
    const dark = this.darkness(ow);
    const f = dayFraction();
    const dusk = !ow.map.indoor && f > 0.5 && f < 0.72;
    if (dark > 0.06) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = ow.map.indoor ? `rgba(70,52,36,${dark})` : dusk ? `rgba(80,60,96,${dark})` : `rgba(48,60,100,${dark})`;
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.restore();
    }
    if (dusk) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = 'rgba(255,150,80,0.25)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const night = dark > 0.3 || ow.map.indoor;
    for (const l of this.lights) {
      if (l.night && !night) continue;
      const sx = l.x * T - camX;
      const sy = l.y * T - camY;
      if (sx < -T * 4 || sy < -T * 4 || sx > view.w + T * 4 || sy > view.h + T * 4) continue;
      const flick = l.flicker ? 0.85 + Math.sin(this.time * 9 + l.x * 3) * 0.08 + Math.sin(this.time * 23 + l.y) * 0.05 : 1;
      const strength = (l.night ? 0.32 : 0.22 + dark * 0.4) * flick;
      glow(ctx, sx, sy, l.r * T * 0.55 * flick, l.color, strength);
    }
    ctx.restore();
  }

  drawWeather(ctx, view) {
    if (!this.particles.length) return;
    ctx.save();
    for (const p of this.particles) {
      if (p.kind === 'rain') {
        ctx.strokeStyle = 'rgba(190,205,220,0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 3, p.y + 14);
        ctx.stroke();
      } else if (p.kind === 'ash') {
        ctx.fillStyle = p.s > 2.2 ? 'rgba(255,140,60,0.7)' : 'rgba(60,56,56,0.55)';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.t * 1.7) * 6, p.y, p.s, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = 'rgba(230,200,150,0.25)';
        ctx.fillRect(p.x, p.y, p.s * 2, p.s);
      } else {
        ctx.fillStyle = 'rgba(248,250,255,0.85)';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.t * 1.3) * 8, p.y, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawSkyDragon(ctx, ow, view) {
    const d = ow.skyDragon;
    if (!d) return;
    // The overworld flies its dragon across a 240 by 160 sky; scale that up.
    const sx = view.w / 240;
    const sy = view.h / 160;
    const x = d.x * sx;
    const y = (d.y + Math.sin(d.t * 1.4) * 2) * sy;
    const s = d.size * sx * 0.9;
    const flap = Math.sin(d.t * 6);
    // Its shadow sweeps the ground well below it.
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(x + s * 0.4, y + view.h * 0.32, s * 1.2, s * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const body = d.mine ? '#4a1a1e' : '#25232c';
    const wing = d.mine ? '#6b2228' : '#3a3644';
    const dir = d.vx > 0 ? 1 : -1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    for (const side of [-1, 1]) {
      const w = new Path2D();
      w.moveTo(0, 0);
      w.quadraticCurveTo(side * s * 0.6, -s * (0.5 + flap * 0.4), side * s * 1.3, -s * flap * 0.25);
      w.quadraticCurveTo(side * s * 0.7, s * 0.1, side * s * 0.2, s * 0.2);
      w.closePath();
      ctx.fillStyle = wing;
      ctx.fill(w);
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.34, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, -s * 0.05);
    ctx.lineTo(s * 0.62, -s * 0.12);
    ctx.lineTo(s * 0.34, s * 0.06);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, 0);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.1, -s * 0.9, -s * 0.05);
    ctx.lineWidth = s * 0.06;
    ctx.strokeStyle = body;
    ctx.stroke();
    ctx.restore();
  }

  drawAlert(ctx, ow, T, camX, camY) {
    if (!ow.alert) return;
    const npc = ow.alert.npc;
    const x = (npc.x + 0.5) * T - camX;
    const y = npc.y * T - camY - T * 0.75;
    ctx.save();
    ctx.fillStyle = PAL.parchment;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, T * 0.22, T * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a2028';
    ctx.font = `700 ${Math.round(T * 0.36)}px Cinzel, Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x, y + 1);
    ctx.restore();
  }

  drawVignette(ctx, view) {
    const g = ctx.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.35, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(6,8,12,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

export const world = new PaintedWorld();
export { shade };
