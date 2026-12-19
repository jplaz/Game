// Entry point: the full-screen canvas, the fixed-timestep loop, and the first
// scene. The overworld is painted straight onto the screen at the device's own
// resolution; every other scene draws on its 240 by 160 board, set in a frame.

import { input } from './engine/input.js';
import { audio } from './engine/audio.js';
import { scenes } from './engine/scenes.js';
import { setSmoothText } from './engine/font.js';
import { Title } from './scenes/title.js';
import { Overworld } from './scenes/overworld.js';
import { keepOnLeaving } from './game/save.js';
import { view, resize, drawAll, isOverworld } from './painted/display.js';
import { world } from './painted/world.js';
import { attachHud, updateHud, frameHook } from './painted/hud.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25; // never simulate more than a quarter second at once

// The painted renderer reads the overworld; it never changes how it plays.
Overworld.prototype.isOverworld = true;
setSmoothText(true);

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });

const fit = () => resize(canvas);
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 120));
window.visualViewport?.addEventListener('resize', fit);
fit();

input.attach(window);
input.attachTouch(document.getElementById('touch'));
attachHud(scenes, canvas);

// Audio can only start from a gesture, so arm it on the first input of any kind.
const armAudio = () => {
  audio.init();
  audio.resume();
};
for (const event of ['keydown', 'pointerdown', 'touchstart']) {
  window.addEventListener(event, armAudio, { once: true });
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    console.log(muted ? 'Muted' : 'Unmuted');
  }
});

/* Whatever happens to this tab - closed, switched away from, a phone
   locked - the game is written down first. */
keepOnLeaving(window);

// No pinch-zooming the page itself: pinches belong to the map.
for (const type of ['gesturestart', 'gesturechange']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}

function baseOverworld() {
  const stack = scenes.stack;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (isOverworld(stack[i])) return stack[i];
    if (!stack[i].transparent) return null;
  }
  return null;
}

let previous = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);

  const elapsed = Math.min(MAX_FRAME, (now - previous) / 1000);
  previous = now;
  accumulator += elapsed;

  while (accumulator >= STEP) {
    input.tick(STEP);
    updateHud(STEP);
    scenes.update(STEP);
    input.endFrame();
    accumulator -= STEP;
  }

  const ow = baseOverworld();
  if (ow) world.update(elapsed, ow, view);

  audio.update();
  drawAll(ctx, scenes);
  frameHook(ctx);
}

// The type is a real face now; give it a moment to arrive before the first
// words are measured, but never hold the game for it.
const fontsReady = document.fonts?.ready ?? Promise.resolve();
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
  scenes.push(new Title());
  requestAnimationFrame(frame);
});

// Surface errors that would otherwise vanish into an async script.
window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
});
