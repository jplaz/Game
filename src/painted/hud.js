// What sits over the painted world: the name of the place, a few round
// buttons, the dialogue card, and the gestures that drive it all. On the
// framed screens (fights, menus) a soft pad comes up instead, and taps on the
// board answer whatever is waiting for an answer.

import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { dialog } from '../ui/textbox.js';
import { regionOf } from '../data/maps.js';
import { activeCreature } from '../game/state.js';
import { world } from './world.js';
import { view, isOverworld, toBoard } from './display.js';
import { router } from './route.js';
import { tapBoard } from './taps.js';

const TAP_SLOP = 10;
const TAP_MS = 450;
const HOLD_MS = 520;

let manager = null;
const el = {};

function baseScene() {
  const stack = manager?.stack ?? [];
  let start = stack.length - 1;
  while (start > 0 && stack[start].transparent) start--;
  return stack[start] ?? null;
}

function worldUp() {
  const top = manager?.current;
  return isOverworld(top) ? top : null;
}

function overWorld() {
  const base = baseScene();
  return isOverworld(base) ? base : null;
}

// --------------------------------------------------------------- gestures --

function attachGestures(canvas) {
  const pointers = new Map();
  let mode = 'idle';
  let holdTimer = null;
  let pinchDist = 0;
  let pinchMid = [0, 0];
  const stopHold = () => { if (holdTimer) clearTimeout(holdTimer); holdTimer = null; };
  const local = (e) => [e.clientX, e.clientY];

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const [x, y] = local(e);
    pointers.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
    if (pointers.size === 1) {
      mode = 'pending';
      stopHold();
      holdTimer = setTimeout(() => {
        holdTimer = null;
        const p = pointers.get(e.pointerId);
        if (mode !== 'pending' || !p || Math.hypot(p.x - p.sx, p.y - p.sy) > TAP_SLOP) return;
        if (hold(p.sx, p.sy)) mode = 'held';
      }, HOLD_MS);
    } else if (pointers.size === 2) {
      stopHold();
      mode = 'pinch';
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      pinchMid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const [x, y] = local(e);
    const dx = x - p.x;
    const dy = y - p.y;
    p.x = x;
    p.y = y;
    if (mode === 'pending' && Math.hypot(x - p.sx, y - p.sy) > TAP_SLOP) { mode = 'pan'; stopHold(); }
    if (mode === 'pan' && worldUp()) world.panBy(dx, dy, view);
    if (mode === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      if (worldUp()) {
        world.zoomBy(dist / pinchDist, mid[0], mid[1], view);
        world.panBy(mid[0] - pinchMid[0], mid[1] - pinchMid[1], view);
      }
      pinchDist = dist;
      pinchMid = mid;
    }
  });

  const up = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    stopHold();
    const [x, y] = local(e);
    const tapped = e.type === 'pointerup' && performance.now() - p.t < TAP_MS && Math.hypot(x - p.sx, y - p.sy) <= TAP_SLOP;
    if (mode === 'pending' && tapped) tap(x, y);
    if (pointers.size === 0) mode = 'idle';
    else if (mode === 'pinch') {
      const rest = [...pointers.values()][0];
      rest.sx = rest.x;
      rest.sy = rest.y;
      mode = 'pan';
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (worldUp()) world.zoomBy(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, view);
  }, { passive: false });
  for (const name of ['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'contextmenu', 'selectstart']) {
    canvas.addEventListener(name, (e) => e.preventDefault(), { passive: false });
  }
}

function tap(x, y) {
  audio.init?.();
  audio.resume?.();
  const ow = worldUp();
  if (ow) {
    if (dialog.visible) return answerDialog();
    if (ow.busy) return;
    const tile = world.screenToTile(x, y, view);
    if (!tile) return;
    if (!router.tap(ow, tile.x, tile.y)) {
      router.marker = { x: tile.x, y: tile.y, t: 0, ok: false };
      audio.sfx('bump');
    }
    return;
  }
  // A framed screen: the board answers taps itself where it knows how.
  if (namingPad) return;
  const b = toBoard(x, y);
  tapBoard(manager, b, () => {
    if (dialog.visible && !dialog.standing && !dialog.choice) answerDialog();
    else if (b.inside) pressOnce('a');
  });
}

function hold(x, y) {
  const ow = worldUp();
  if (!ow || ow.busy || dialog.visible) return false;
  const tile = world.screenToTile(x, y, view);
  if (!tile) return false;
  const npc = ow.npcAt(tile.x, tile.y);
  if (!npc || npc.hidden) return false;
  audio.sfx('confirm');
  return router.tap(ow, tile.x, tile.y, { call: true });
}

export function pressOnce(action) {
  input.press(action);
  setTimeout(() => input.release(action), 60);
}

// --------------------------------------------------------------- dialogue --

function answerDialog() {
  if (!dialog.visible || dialog.standing) return;
  if (dialog.choice) return;
  const page = dialog.pages[dialog.pageIndex] ?? [];
  const total = page.join('\n').length;
  if (dialog.revealed < total) {
    dialog.revealed = total;
    return;
  }
  audio.sfx('cursor');
  dialog.advance();
}

let shownText = null;
let shownChoices = null;

function renderDialog() {
  const show = dialog.visible && overWorld() && !manager.current?.drawsOwnDialog;
  el.talk.hidden = !show;
  if (!show) { shownText = null; shownChoices = null; return; }
  const page = dialog.pages[dialog.pageIndex] ?? [];
  const full = page.join(' ');
  const shown = full.slice(0, Math.floor(dialog.revealed));
  const { speaker, words } = splitSpeaker(shown, full);
  const key = `${dialog.pageIndex}|${shown.length}|${dialog.pages.length}`;
  if (key !== shownText) {
    shownText = key;
    el.who.textContent = speaker ?? '';
    el.who.hidden = !speaker;
    el.words.textContent = words;
    const done = shown.length >= full.length;
    el.more.hidden = !(done && !dialog.choice && !dialog.standing);
  }
  const choices = dialog.choice ? dialog.choice.options.join('\u0001') : null;
  if (choices !== shownChoices) {
    shownChoices = choices;
    el.choices.replaceChildren();
    if (dialog.choice) {
      dialog.choice.options.forEach((label, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice';
        b.textContent = label;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!dialog.choice) return;
          audio.sfx(i === dialog.choice.cancelIndex ? 'cancel' : 'confirm');
          dialog.finishChoice(i);
        });
        el.choices.append(b);
      });
    }
  }
  el.choices.hidden = !dialog.choice;
}

/* "Ser Rodrik: Steady, lad." reads better with the name set apart. */
function splitSpeaker(shown, full) {
  const m = /^([A-Z][\w' -]{1,28}): /.exec(full);
  if (!m) return { speaker: null, words: shown };
  const cut = m[0].length;
  return { speaker: m[1], words: shown.length > cut ? shown.slice(cut) : '' };
}

// ---------------------------------------------------------------- naming --

/* A name is typed on the phone's own keyboard, not picked letter by letter
   off a grid. Whatever screen holds a name pad gets this sheet over it. */
function activePad() {
  const scene = manager?.current;
  if (!scene) return null;
  const pad = scene.pad ?? scene.namePad;
  if (!pad || pad.done || pad.submitted) return null;
  if (scene.namePad && scene.view !== 'name' && scene.view !== 'naming') return null;
  return pad;
}

let namingPad = null;

function renderNaming() {
  const pad = activePad();
  if (pad === namingPad) return;
  namingPad = pad;
  el.naming.hidden = !pad;
  if (!pad) {
    el.nameField.blur();
    return;
  }
  el.namePrompt.textContent = pad.prompt ?? 'Name';
  el.nameField.value = pad.name ?? '';
  el.nameField.placeholder = pad.fallback ?? '';
  // Focusing from a frame loop will not raise a phone keyboard, but it does
  // on a computer; on a phone the field is one tap away.
  if (!window.matchMedia?.('(pointer: coarse)').matches) setTimeout(() => el.nameField.focus(), 50);
}

function buildNaming() {
  el.naming = make('form', 'naming', document.body);
  el.naming.id = 'naming';
  el.naming.hidden = true;
  el.namePrompt = make('label', 'prompt', el.naming);
  el.namePrompt.htmlFor = 'name-field';
  const row = make('div', 'row', el.naming);
  el.nameField = make('input', null, row);
  el.nameField.id = 'name-field';
  el.nameField.type = 'text';
  el.nameField.maxLength = 10;
  el.nameField.autocomplete = 'off';
  el.nameField.spellcheck = false;
  el.nameField.setAttribute('autocapitalize', 'words');
  el.nameField.setAttribute('enterkeyhint', 'done');
  const go = make('button', 'go', row, 'Begin');
  go.type = 'submit';
  el.nameField.addEventListener('input', () => {
    const clean = namingPad ? namingPad.constructor.clean(el.nameField.value) : el.nameField.value;
    if (clean !== el.nameField.value) el.nameField.value = clean;
    if (namingPad) namingPad.name = clean;
  });
  el.naming.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!namingPad) return;
    audio.init?.();
    audio.resume?.();
    namingPad.submit(el.nameField.value);
    el.nameField.blur();
  });
}

// ------------------------------------------------------------------- HUD --

let lastMap = null;
let placeTimer = 0;

const coarse = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

function renderHud(dt) {
  const ow = overWorld();
  const world = Boolean(worldUp());
  el.hud.hidden = !ow;
  // The soft pad is for the framed screens, and only on a touch screen.
  el.touch.hidden = world || !coarse() || Boolean(namingPad);
  document.body.classList.toggle('framed', !ow || !world);
  if (!ow) return;
  const id = ow.map?.id;
  if (id !== lastMap) {
    lastMap = id;
    placeTimer = ow.map.indoor ? 2.2 : 3.6;
    el.place.textContent = ow.map.name ?? '';
    const region = regionOf(id);
    el.region.textContent = region && region !== ow.map.name ? region : '';
  }
  placeTimer = Math.max(0, placeTimer - dt);
  el.card.classList.toggle('shown', placeTimer > 0);
  // Ride is only offered with something to ride; the wings only with a dragon.
  const lead = activeCreature?.();
  el.ride.hidden = !world || !lead;
  el.ride.classList.toggle('on', Boolean(ow.mount));
  el.wing.hidden = !world || !(ow.mount?.kind === 'fly' || ow.flightPorts?.().length);
  el.buttons.hidden = !world;
}

export function frameHook(ctx) {
  // The tap marker, painted over the world.
  const m = router.marker;
  const ow = worldUp();
  if (!m || !ow) return;
  const at = world.tileToScreen(m.x, m.y, view);
  if (!at) return;
  const a = 1 - m.t / 0.9;
  ctx.save();
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.globalAlpha = Math.max(0, a);
  ctx.strokeStyle = m.ok ? '#f2dc9a' : '#d0504a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(at.x + at.T / 2, at.y + at.T * 0.82, at.T * (0.28 + m.t * 0.2), at.T * (0.12 + m.t * 0.08), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function updateHud(dt) {
  router.update(dt, worldUp());
  renderHud(dt);
  renderDialog();
  renderNaming();
}

function make(tag, cls, parent, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  parent?.append(n);
  return n;
}

function roundButton(parent, label, action, glyph) {
  const b = make('button', 'round', parent);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.innerHTML = `<span class="glyph">${glyph}</span><span class="label">${label}</span>`;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dialog.visible) return;
    router.cancel();
    audio.init?.();
    audio.resume?.();
    pressOnce(action);
  });
  return b;
}

export function attachHud(sceneManager, canvas) {
  manager = sceneManager;
  el.hud = document.getElementById('hud');
  el.touch = document.getElementById('touch');
  el.talk = document.getElementById('talk');

  el.card = make('div', 'place', el.hud);
  el.place = make('div', 'name', el.card);
  el.region = make('div', 'region', el.card);

  el.buttons = make('div', 'buttons', el.hud);
  el.menu = roundButton(el.buttons, 'Menu', 'start', '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>');
  el.call = roundButton(el.buttons, 'Call out', 'challenge', '<svg viewBox="0 0 24 24"><path d="M5 19 17 7m0 0h-5m5 0v5M19 19 7 7"/></svg>');
  el.ride = roundButton(el.buttons, 'Ride', 'ride', '<svg viewBox="0 0 24 24"><path d="M4 17c2-6 6-9 11-9l3-3 1 4c1 2 1 5-1 8M8 17v3m8-3v3"/></svg>');
  el.wing = roundButton(el.buttons, 'Fly', 'select', '<svg viewBox="0 0 24 24"><path d="M2 12c5-6 9-6 10 0 1-6 5-6 10 0-4-1-7 0-10 4-3-4-6-5-10-4Z"/></svg>');

  el.who = make('div', 'who', el.talk);
  el.words = make('div', 'words', el.talk);
  el.more = make('div', 'more', el.talk, '▾');
  el.choices = make('div', 'choices', el.talk);
  el.talk.addEventListener('pointerdown', (e) => { e.preventDefault(); });
  el.talk.addEventListener('click', () => answerDialog());

  buildNaming();
  attachGestures(canvas);
}
