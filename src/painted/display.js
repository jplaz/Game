// The screen. The canvas fills the window at the device's own resolution.
// The overworld is painted straight onto it, full-screen; every other scene
// (fights, menus, shops, the court) still lays itself out on a 240 by 160
// board, and is drawn onto a frame scaled to fit, with type set in a real
// face instead of the pixel font.

import { world } from './world.js';

export const view = { w: 360, h: 640, dpr: 1, top: 0, bottom: 0, left: 0, right: 0, portrait: true };

const VW = 240;
const VH = 160;

function inset(name) {
  const probe = document.getElementById('safe-probe');
  if (!probe) return 0;
  const v = parseFloat(getComputedStyle(probe).getPropertyValue(`--${name}`)) || 0;
  return v;
}

export function resize(canvas) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  view.w = w;
  view.h = h;
  view.dpr = dpr;
  view.top = inset('top');
  view.bottom = inset('bottom');
  view.left = inset('left');
  view.right = inset('right');
  view.portrait = h > w;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}

export function isOverworld(scene) {
  return Boolean(scene?.isOverworld);
}

/** Where the 240 by 160 board goes on screen. */
export function frame() {
  const padTop = view.top + 8;
  const controls = view.portrait ? Math.min(300, view.h * 0.4) : 0;
  const availW = view.w - view.left - view.right - (view.portrait ? 0 : 200);
  const availH = view.h - padTop - view.bottom - controls - 8;
  const s = Math.max(1, Math.min(availW / VW, availH / VH));
  const w = VW * s;
  const h = VH * s;
  const x = (view.w - w) / 2;
  const y = view.portrait ? Math.max(padTop, padTop + (availH - h) * 0.35) : (view.h - h) / 2;
  return { x, y, s, w, h };
}

/** Screen point to board point, for taps on framed scenes. */
export function toBoard(sx, sy) {
  const f = frame();
  return { x: (sx - f.x) / f.s, y: (sy - f.y) / f.s, inside: sx >= f.x && sy >= f.y && sx <= f.x + f.w && sy <= f.y + f.h };
}

function backdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#0d1118');
  g.addColorStop(0.55, '#141a24');
  g.addColorStop(1, '#0a0c10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
}

function drawFramed(ctx, scenes, from, over) {
  const f = frame();
  if (over) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,8,12,0.45)';
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
  // A carved border round the board.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#05070a';
  ctx.fillRect(f.x - 3, f.y - 3, f.w + 6, f.h + 6);
  ctx.restore();
  ctx.strokeStyle = '#8a6a2c';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(f.x - 3.5, f.y - 3.5, f.w + 7, f.h + 7);

  ctx.save();
  ctx.beginPath();
  ctx.rect(f.x, f.y, f.w, f.h);
  ctx.clip();
  ctx.translate(f.x, f.y);
  ctx.scale(f.s, f.s);
  ctx.imageSmoothingEnabled = false;
  for (let i = from; i < scenes.length; i++) scenes[i].draw?.(ctx);
  ctx.restore();
}

export function drawAll(ctx, manager) {
  const stack = manager.stack;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  let start = stack.length - 1;
  while (start > 0 && stack[start].transparent) start--;
  const base = stack[start];

  if (isOverworld(base)) {
    world.draw(ctx, base, view);
    if (start + 1 < stack.length) drawFramed(ctx, stack, start + 1, true);
  } else if (base) {
    backdrop(ctx);
    drawFramed(ctx, stack, start, false);
  }

  if (manager.fade.alpha > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, manager.fade.alpha);
    ctx.fillStyle = manager.fade.color;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
}

/** Which kind of screen is up: the painted world, or a framed board. */
export function mode(manager) {
  const top = manager.current;
  if (isOverworld(top)) return 'world';
  return 'board';
}
