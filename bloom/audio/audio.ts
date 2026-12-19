/*
 * The garden's own sounds, all synthesized (no audio files): soft taps of soil, a pour of
 * water, the rustle of leaves, a purr, birdsong, a gentle breeze. Nothing plays unless
 * she turns it on in the garden's settings, and on iPhone it mixes with her own music
 * and follows the silent switch, like a game should.
 */

import type { AreaSounds } from "../content/areas/types";
import { startMusic, type MusicMood } from "./music";

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let ambBus: GainNode | null = null;
let sfxLevel = 0;
let ambLevel = 0;
let ambience: { stop: () => void } | null = null;
let musicBus: GainNode | null = null;
let musicLevel = 0;
let music: { stop: () => void } | null = null;
let musicMood: MusicMood = { season: "summer", night: false };
/** A shower overhead (0..1), and how many birds sing at this time of year. */
let rainLevel = 0;
let birdsOfSeason = 1;

type SessionNav = Navigator & { audioSession?: { type: string } };

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const s = (navigator as SessionNav).audioSession;
      if (s) s.type = "ambient";
    } catch {
      /* not supported */
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    sfxBus = ctx.createGain();
    ambBus = ctx.createGain();
    sfxBus.gain.value = sfxLevel * 0.5;
    ambBus.gain.value = ambLevel * 0.35;
    sfxBus.connect(ctx.destination);
    ambBus.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = musicLevel * 0.32;
    musicBus.connect(ctx.destination);
  }
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
  return ctx;
}

/** Whether the garden's sounds are on (above nothing) just now. */
export const soundsOn = () => sfxLevel > 0;

/** Volumes 0..1. Call from a tap (iPhone only starts audio from a tap). */
export function setLevels(sfx: number, amb: number) {
  sfxLevel = sfx;
  ambLevel = amb;
  if (sfx > 0 || amb > 0) audio();
  if (ctx && sfxBus && ambBus) {
    sfxBus.gain.setTargetAtTime(sfx * 0.5, ctx.currentTime, 0.1);
    ambBus.gain.setTargetAtTime(amb * 0.35, ctx.currentTime, 0.3);
  }
  if (amb > 0 && !ambience) ambience = startAmbience();
  if (amb === 0 && ambience) {
    ambience.stop();
    ambience = null;
  }
}

/** While a record's playing on her record player, the garden's own music waits. */
let ducked = false;
function duckMusic(on: boolean) {
  ducked = on;
  if (ctx && musicBus) musicBus.gain.setTargetAtTime(on ? 0 : musicLevel * 0.32, ctx.currentTime, 0.4);
}

/** The music's volume, 0..1 (0 is off). Call from a tap (iPhone only starts audio from a tap). */
export function setMusic(level: number) {
  musicLevel = level;
  if (level > 0) audio();
  if (ctx && musicBus) musicBus.gain.setTargetAtTime(ducked ? 0 : level * 0.32, ctx.currentTime, 0.4);
  if (level > 0 && !music && ctx && musicBus) music = startMusic(ctx, musicBus, () => musicMood);
  if (level === 0 && music) {
    music.stop();
    music = null;
  }
}
/** The season (and whether it's night) the music should suit. Never starts any sound by itself. */
export function setMusicMood(m: MusicMood) {
  musicMood = m;
}
/** Rain overhead and the time of year (fewer birds in winter). Never starts any sound by itself. */
export function setWeatherSound(rain: number, winter: boolean) {
  rainLevel = rain;
  birdsOfSeason = winter ? 0.3 : 1;
  if (!ctx) return;
  const g = layerGains.rain;
  if (g) g.gain.setTargetAtTime(layerTarget("rain"), ctx.currentTime, 2);
}

export function suspendAudio() {
  if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
}
export function resumeAudio() {
  if (ctx && (sfxLevel > 0 || ambLevel > 0 || musicLevel > 0)) void ctx.resume().catch(() => {});
}

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

function tone(freq: number, dur: number, gain: number, type: OscillatorType = "sine", when = 0) {
  const a = sfxLevel > 0 ? audio() : null;
  if (!a || !sfxBus) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, gain: number, freq: number, q = 0.8, when = 0, bus: GainNode | null = sfxBus) {
  const a = audio();
  if (!a || !bus) return;
  const t = a.currentTime + when;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + Math.min(0.08, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const sfx = {
  chime(i = Math.floor(Math.random() * NOTES.length), gain = 0.18) {
    if (sfxLevel <= 0) return;
    const f = NOTES[((i % NOTES.length) + NOTES.length) % NOTES.length]!;
    tone(f, 1.4, gain);
    tone(f * 2, 0.9, gain * 0.25);
  },
  plant() {
    if (sfxLevel <= 0) return;
    noise(0.18, 0.35, 420, 1.2);
    tone(196, 0.25, 0.12, "triangle", 0.05);
  },
  pour() {
    if (sfxLevel <= 0) return;
    noise(1.1, 0.12, 1500, 0.7);
  },
  rustle() {
    if (sfxLevel <= 0) return;
    noise(0.5, 0.22, 2600, 0.6);
    noise(0.35, 0.15, 1800, 0.8, 0.18);
  },
  pick() {
    if (sfxLevel <= 0) return;
    tone(880, 0.25, 0.1, "triangle");
    tone(1318.5, 0.5, 0.08, "sine", 0.06);
  },
  pop() {
    if (sfxLevel <= 0) return;
    tone(660, 0.18, 0.12, "sine");
    tone(990, 0.3, 0.06, "sine", 0.05);
  },
  place() {
    if (sfxLevel <= 0) return;
    tone(150, 0.18, 0.2, "triangle");
    noise(0.12, 0.12, 700, 1.5);
  },
  purr() {
    const a = sfxLevel > 0 ? audio() : null;
    if (!a || !sfxBus) return;
    const t = a.currentTime;
    const o = a.createOscillator();
    const lfo = a.createOscillator();
    const lg = a.createGain();
    const g = a.createGain();
    o.type = "sawtooth";
    o.frequency.value = 52;
    lfo.frequency.value = 24;
    lg.gain.value = 0.5;
    lfo.connect(lg).connect(g.gain);
    const f = a.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 220;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.6);
    o.connect(f).connect(g).connect(sfxBus);
    o.start(t);
    lfo.start(t);
    o.stop(t + 1.7);
    lfo.stop(t + 1.7);
  },
  /** One of her cats answering her: a soft little "mrrrow?", rising and falling. */
  mew() {
    if (sfxLevel <= 0) return;
    const a = audio();
    if (!a || !sfxBus) return;
    const t = a.currentTime;
    const o = a.createOscillator();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(470, t);
    o.frequency.linearRampToValueAtTime(720, t + 0.14);
    o.frequency.linearRampToValueAtTime(540, t + 0.38);
    f.type = "bandpass";
    f.frequency.value = 1100;
    f.Q.value = 1.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);
    o.connect(f).connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + 0.48);
  },
  /** The soft whisk of a brush through a cat's fur: two strokes. */
  brush() {
    if (sfxLevel <= 0) return;
    noise(0.28, 0.08, 3000, 0.7);
    noise(0.28, 0.07, 2600, 0.7, 0.36);
  },
  chirp() {
    if (sfxLevel <= 0) return;
    const a = audio();
    if (!a || !sfxBus) return;
    for (let i = 0; i < 3; i++) {
      const t = a.currentTime + i * 0.11;
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.setValueAtTime(2800, t);
      o.frequency.exponentialRampToValueAtTime(4200, t + 0.06);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g).connect(sfxBus);
      o.start(t);
      o.stop(t + 0.1);
    }
  },
  croak() {
    if (sfxLevel <= 0) return;
    tone(140, 0.12, 0.18, "square");
    tone(120, 0.16, 0.14, "square", 0.14);
  },
  splash() {
    if (sfxLevel <= 0) return;
    noise(0.6, 0.18, 1100, 0.6);
  },
  /** Soft snow: a hush as she lies back in it (or brushes it smooth), and a little crunch as she gets up (`up`). */
  snow(up = false) {
    if (sfxLevel <= 0) return;
    noise(up ? 0.22 : 0.45, up ? 0.07 : 0.09, up ? 1700 : 900, 0.6);
    noise(up ? 0.16 : 0.3, 0.045, up ? 2900 : 2000, 0.7, up ? 0.08 : 0.12);
  },
  /**
   * A stone skimming over the lake: a little plink at each skip (`at`, seconds from now, quieter
   * as it goes), then a soft plop as it sinks (`sink`).
   */
  skim(at: readonly number[], sink: number) {
    if (sfxLevel <= 0) return;
    at.forEach((t, i) => {
      const g = 0.05 * (1 - i / (at.length + 1));
      tone(1250 + i * 80, 0.06, g, "sine", t);
      noise(0.05, g * 0.7, 3200, 1.2, t);
    });
    tone(420, 0.14, 0.035, "sine", sink);
    noise(0.22, 0.05, 900, 0.8, sink);
  },
  /** Her feet in a puddle: a little splash as she walks through, or (`big`) a good one, jumping in. */
  puddle(big = false) {
    if (sfxLevel <= 0) return;
    noise(big ? 0.38 : 0.2, big ? 0.13 : 0.06, 1500, 0.7);
    noise(big ? 0.28 : 0.14, big ? 0.07 : 0.035, 2700, 0.9, 0.05);
    tone(big ? 640 : 780, 0.08, big ? 0.03 : 0.018, "sine", 0.03);
  },
  /** Water lapping at the side of the boat, once or twice, softly. */
  lap() {
    if (sfxLevel <= 0) return;
    noise(0.7, 0.06, 520, 0.7);
    noise(0.6, 0.045, 760, 0.8, 0.55);
  },
  /** A dragonfly off in a hurry: the faintest whirr. */
  flit() {
    if (sfxLevel <= 0) return;
    noise(0.18, 0.03, 4200, 2.5);
  },
  /** A match struck and a wick catching: a scratch, then a soft breath of flame. */
  match() {
    if (sfxLevel <= 0) return;
    noise(0.12, 0.09, 3600, 1.4);
    noise(0.5, 0.05, 700, 0.6, 0.12);
    tone(230, 0.4, 0.025, "sine", 0.14);
  },
  /** A flame blown out: a little puff of breath. */
  puff() {
    if (sfxLevel <= 0) return;
    noise(0.28, 0.06, 1200, 0.5);
  },
  /** A wooden clothes peg pinched on: a small click. */
  peg() {
    if (sfxLevel <= 0) return;
    tone(1500, 0.04, 0.05, "triangle");
    noise(0.05, 0.04, 2400, 2.5);
  },
  /** The tines of a rake through dry leaves. */
  rake() {
    if (sfxLevel <= 0) return;
    noise(0.32, 0.08, 2900, 0.7);
    noise(0.22, 0.05, 1700, 0.9, 0.12);
  },
  /** The needle set down on a record: a soft bump. */
  needle() {
    if (sfxLevel <= 0) return;
    tone(92, 0.12, 0.08, "sine");
    noise(0.1, 0.03, 1900, 1.2, 0.02);
  },
  /**
   * A record on her record player, once the needle's down: a soft crackle under everything, the
   * tune picked out like an old piano (`melody`: [MIDI note, beats], 0 for a rest), and under it a
   * bass note and the chord, bar by bar (`chords`: [root, and the notes of the chord] for each bar
   * of `meter` beats), the whole thing `times` times through. The garden's own music hushes while
   * it plays. Only with sound on (and nothing at all otherwise). Returns how long it plays, and a
   * way to lift the needle.
   */
  record(rec: { melody: readonly (readonly [number, number])[]; chords: readonly (readonly number[])[]; bpm: number; meter: 3 | 4; times: number }): { seconds: number; lift: () => void } {
    const beat = 60 / rec.bpm;
    const once = rec.melody.reduce((n, [, b]) => n + b, 0) * beat;
    const seconds = once * rec.times + 1;
    const a = sfxLevel > 0 ? audio() : null;
    if (!a || !sfxBus) return { seconds, lift: () => {} };
    const bus = a.createGain();
    bus.gain.value = 1;
    const warm = a.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 2600;
    warm.Q.value = 0.4;
    bus.connect(warm).connect(sfxBus);
    const t0 = a.currentTime + 0.35;
    // (The crackle: a hiss with little pops in it, round and round.)
    const len = Math.floor(a.sampleRate * 1.7);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < len; i++) data[i] = (rnd() * 2 - 1) * 0.06 + (rnd() < 0.0009 ? (rnd() * 2 - 1) * 0.9 : 0);
    const crackle = a.createBufferSource();
    crackle.buffer = buf;
    crackle.loop = true;
    const cg = a.createGain();
    cg.gain.value = 0.12;
    const cf = a.createBiquadFilter();
    cf.type = "bandpass";
    cf.frequency.value = 2400;
    cf.Q.value = 0.5;
    crackle.connect(cf).connect(cg).connect(bus);
    crackle.start(a.currentTime);
    crackle.stop(t0 + seconds);
    for (let r = 0; r < rec.times; r++) {
      let t = t0 + r * once;
      for (const [m, b] of rec.melody) {
        const dur = b * beat;
        if (m > 0) pianoNote(a, bus, midiHz(m), t, dur, 0.085);
        t += dur;
      }
      // (Bar by bar underneath: the bass on the first beat, the chord on the others.)
      rec.chords.forEach((c, bar) => {
        const at = t0 + r * once + bar * rec.meter * beat;
        const [root, ...rest] = c;
        if (root) pianoNote(a, bus, midiHz(root), at, beat * (rec.meter === 4 ? 2 : 1.2), 0.07);
        for (let k = 1; k < rec.meter; k++) {
          if (rec.meter === 4 && k === 2) {
            if (root) pianoNote(a, bus, midiHz(root + 7), at + k * beat, beat * 1.4, 0.05);
            continue;
          }
          for (const n of rest) pianoNote(a, bus, midiHz(n), at + k * beat, beat * 0.8, 0.026);
        }
      });
    }
    duckMusic(true);
    let lifted = false;
    const done = setTimeout(() => duckMusic(false), seconds * 1000);
    return {
      seconds,
      lift: () => {
        if (lifted) return;
        lifted = true;
        clearTimeout(done);
        duckMusic(false);
        const now = a.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.linearRampToValueAtTime(0.0001, now + 0.25);
        setTimeout(() => bus.disconnect(), 400);
      },
    };
  },
  page() {
    if (sfxLevel <= 0) return;
    noise(0.3, 0.12, 3200, 0.5);
  },
  coin() {
    if (sfxLevel <= 0) return;
    tone(1318.5, 0.18, 0.06, "triangle");
    tone(1760, 0.3, 0.05, "triangle", 0.07);
  },
  cluck() {
    if (sfxLevel <= 0) return;
    for (let i = 0; i < 3; i++) tone(420 - i * 30, 0.07, 0.07, "triangle", i * 0.11);
  },
  bleat() {
    if (sfxLevel <= 0) return;
    for (let i = 0; i < 5; i++) tone(560 - i * 12, 0.09, 0.06, "sawtooth", i * 0.07);
  },
  munch() {
    if (sfxLevel <= 0) return;
    for (let i = 0; i < 4; i++) noise(0.05, 0.08, 1400 + i * 200, 1.2, i * 0.13);
  },
  quack() {
    if (sfxLevel <= 0) return;
    tone(330, 0.12, 0.08, "sawtooth");
    tone(300, 0.14, 0.06, "sawtooth", 0.16);
  },
  hoot() {
    if (sfxLevel <= 0) return;
    tone(392, 0.5, 0.1, "sine");
    tone(349.2, 0.9, 0.09, "sine", 0.6);
  },
  /** A gate's latch lifting, and a soft creak. */
  latch() {
    if (sfxLevel <= 0) return;
    tone(220, 0.1, 0.12, "triangle");
    noise(0.5, 0.08, 900, 2.5, 0.12);
  },
  /** Her bicycle bell, rung with a thumb: two bright dings (only when she rings it). */
  bell() {
    if (sfxLevel <= 0) return;
    for (const when of [0, 0.16]) {
      tone(2093, 0.55, 0.07, "sine", when);
      tone(2637, 0.4, 0.035, "sine", when);
      tone(4186, 0.18, 0.015, "sine", when);
    }
  },
  /**
   * The big bronze bell in Lemon Isle's tower, swinging over as she lets the rope rise: a deep, warm
   * toll with a bell's own overtones (the hum, the strike and the minor third), ringing on long
   * after. `when` is how long it is (in seconds) until the clapper strikes. Only on her own pull.
   */
  toll(when = 0) {
    if (sfxLevel <= 0) return;
    tone(146.8, 4.2, 0.07, "sine", when);
    tone(293.7, 3.2, 0.09, "sine", when);
    tone(349.2, 2.4, 0.045, "sine", when);
    tone(440, 1.8, 0.035, "sine", when);
    tone(587.3, 2.2, 0.06, "sine", when);
    tone(880, 0.9, 0.02, "triangle", when);
    noise(0.12, 0.05, 1900, 1.4, when);
  },
  /** A long spoon against the side of a glass jug as she stirs: a small, bright clink. */
  /**
   * Her kettle, come to the boil on the range and singing: a soft, breathy whistle that rises and
   * fades (only when it's her own kettle she's put on, and only with sounds on).
   */
  kettle() {
    if (sfxLevel <= 0) return;
    const a = audio();
    if (!a || !sfxBus) return;
    const t = a.currentTime;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(1250, t);
    o.frequency.exponentialRampToValueAtTime(1760, t + 1.1);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.028, t + 0.5);
    g.gain.setValueAtTime(0.028, t + 1.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + 2.3);
    noise(2.1, 0.05, 1700, 1.4);
  },
  clink() {
    if (sfxLevel <= 0) return;
    tone(2794, 0.22, 0.035, "sine");
    tone(4186, 0.12, 0.012, "sine", 0.01);
  },
  /**
   * A sled's runners on the snow, all the way down the hill: a soft hiss that swells as it picks up
   * speed and fades as it slows (only as she sets off, and only with sounds on).
   */
  sled(dur: number) {
    const a = sfxLevel > 0 ? audio() : null;
    if (!a || !sfxBus) return;
    const t = a.currentTime;
    const len = Math.floor(a.sampleRate * (dur + 0.2));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(1400, t);
    f.frequency.linearRampToValueAtTime(2600, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(1200, t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.07, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(sfxBus);
    src.start(t);
    src.stop(t + dur + 0.2);
  },
  /** The bamboo deer-scarer knocking on its stone: a hollow tok. */
  knock(gain = 0.12) {
    if (sfxLevel <= 0) return;
    tone(392, 0.09, gain, "triangle");
    tone(784, 0.05, gain * 0.4, "sine");
    noise(0.06, gain * 0.6, 1600, 2);
  },
  gather() {
    if (sfxLevel <= 0) return;
    noise(0.25, 0.16, 2200, 0.8);
    tone(523.3, 0.3, 0.05, "sine", 0.1);
  },
  /** A lamp's little switch, or curtains drawn on their rings. */
  click(curtain = false) {
    if (sfxLevel <= 0) return;
    if (curtain) noise(0.35, 0.07, 3200, 1.2);
    else {
      tone(1800, 0.03, 0.06, "square");
      noise(0.04, 0.05, 2600, 3);
    }
  },
  /**
   * A few bars of something, quietly: a music box wound up, a wireless warming up to a dance
   * band far away, a mantel clock chiming the quarter (only with sound on; nothing loops).
   */
  tune(kind: "musicbox" | "wireless" | "chime" | "piano") {
    if (sfxLevel <= 0) return;
    if (kind === "piano") {
      // (A few bars of something gentle, picked out with one hand, and a chord to finish.)
      const phrase = [0, 4, 7, 9, 7, 4, 5, 4, 2, 0];
      phrase.forEach((n, i) => {
        const f = 261.63 * Math.pow(2, n / 12);
        tone(f, 1.1, 0.07, "triangle", i * 0.36);
        tone(f * 2, 0.5, 0.015, "sine", i * 0.36);
      });
      for (const n of [-12, 0, 4, 7]) tone(261.63 * Math.pow(2, n / 12), 2.2, 0.045, "triangle", phrase.length * 0.36 + 0.1);
      return;
    }
    if (kind === "musicbox") {
      // (A little made-up air, plucked high and bright.)
      const air = [0, 2, 4, 7, 4, 2, 4, 9, 7, 4, 2, 0];
      air.forEach((n, i) => {
        const f = 1046.5 * Math.pow(2, n / 12);
        tone(f, 0.9, 0.07, "sine", i * 0.32);
        tone(f * 2, 0.35, 0.02, "sine", i * 0.32);
      });
      return;
    }
    if (kind === "wireless") {
      noise(1.1, 0.05, 1200, 0.6);
      const band = [0, 4, 7, 9, 7, 4, 5, 2];
      band.forEach((n, i) => tone(392 * Math.pow(2, n / 12), 0.42, 0.035, "triangle", 0.9 + i * 0.34));
      noise(3.6, 0.012, 1800, 0.5, 0.9);
      return;
    }
    // A mantel clock's quarter chime.
    [4, 2, 0, 7].forEach((n, i) => tone(659.25 * Math.pow(2, (n - 4) / 12), 1.6, 0.08, "sine", i * 0.55));
  },
  /**
   * The carolers' tune, sung softly by a little choir (a voice, another a hair apart, and one an
   * octave below): `notes` are [MIDI note, beats] (0 for a rest), at `bpm`. Only with sound on.
   * Returns a way to hush it (when she walks away).
   */
  carol(notes: readonly (readonly [number, number])[], bpm: number): () => void {
    const a = sfxLevel > 0 ? audio() : null;
    if (!a || !sfxBus) return () => {};
    const bus = a.createGain();
    bus.gain.value = 1;
    bus.connect(sfxBus);
    const beat = 60 / bpm;
    let t = a.currentTime + 0.06;
    for (const [m, b] of notes) {
      const dur = b * beat;
      if (m > 0) choirNote(a, bus, 440 * Math.pow(2, (m - 69) / 12), t, dur);
      t += dur;
    }
    let hushed = false;
    return () => {
      if (hushed) return;
      hushed = true;
      const now = a.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(() => bus.disconnect(), 500);
    };
  },
};

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** One note on an old piano (as a record would have it): a quick strike, and a long fall away. */
function pianoNote(a: AudioContext, bus: AudioNode, freq: number, t: number, dur: number, gain: number) {
  const end = t + Math.max(0.3, dur * 1.6);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(gain * 0.35, t + Math.min(0.35, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  g.connect(bus);
  for (const [type, mult, level] of [
    ["triangle", 1, 1],
    ["sine", 2, 0.3],
    ["sine", 1.002, 0.4],
  ] as const) {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq * mult, t);
    const v = a.createGain();
    v.gain.value = level;
    o.connect(v).connect(g);
    o.start(t);
    o.stop(end + 0.05);
  }
}

/** One sung note: soft at the start and end, with a little vibrato once it's held. */
function choirNote(a: AudioContext, bus: AudioNode, freq: number, t: number, dur: number) {
  const end = t + Math.max(0.14, dur * 0.94);
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1900;
  f.Q.value = 0.5;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.085, t + Math.min(0.08, dur * 0.3));
  g.gain.setValueAtTime(0.075, Math.max(t + 0.09, end - 0.08));
  g.gain.linearRampToValueAtTime(0.0001, end + 0.1);
  f.connect(g).connect(bus);
  const lfo = a.createOscillator();
  lfo.frequency.value = 5.2;
  const depth = a.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(freq * 0.004, t + Math.min(0.4, dur));
  lfo.connect(depth);
  const voices: [OscillatorType, number, number][] = [
    ["triangle", freq, 1],
    ["sine", freq * 1.0035, 0.55],
    ["sine", freq / 2, 0.4],
  ];
  for (const [type, hzv, level] of voices) {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hzv, t);
    depth.connect(o.frequency);
    const v = a.createGain();
    v.gain.value = level;
    o.connect(v).connect(f);
    o.start(t);
    o.stop(end + 0.15);
  }
  lfo.start(t);
  lfo.stop(end + 0.15);
}

// ---------------------------------------------------------------------------
// Ambience: each part of the estate sounds like itself. Layers fade into one another
// when she walks through a gate. None of it starts until she turns it on.

let scene: AreaSounds = { birds: 1, water: 0.3 };
type Layer = "breeze" | "water" | "waterfall" | "fire" | "rain";
let layerGains: Partial<Record<Layer, GainNode>> = {};

const level = (k: keyof AreaSounds) => Math.max(0, Math.min(1, (scene[k] ?? 0) * (k === "birds" ? birdsOfSeason : 1)));
const layerTarget = (k: Layer) =>
  k === "breeze" ? 0.25 * (1 + level("wind")) * (scene.waterfall ? 0.6 : 1) : k === "water" ? 0.3 * level("water") : k === "waterfall" ? 0.5 * level("waterfall") : k === "rain" ? 0.42 * rainLevel : 0.22 * level("fire");

/** Which part of the estate she's in. Safe to call any time; it never starts any sound by itself. */
export function setScene(next: AreaSounds) {
  scene = next;
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const [k, g] of Object.entries(layerGains) as [keyof typeof layerGains, GainNode][]) g.gain.setTargetAtTime(layerTarget(k), t, 0.9);
}

function noiseBuffer(a: AudioContext, brown: boolean, seconds = 4): AudioBuffer {
  const len = Math.floor(a.sampleRate * seconds);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = last * 0.98 + w * 0.02;
      data[i] = last * 6;
    } else data[i] = w * 0.5;
  }
  return buf;
}

function startAmbience(): { stop: () => void } | null {
  const a = audio();
  if (!a || !ambBus) return null;
  const bus = ambBus;
  const brown = noiseBuffer(a, true);
  const white = noiseBuffer(a, false);
  const sources: AudioScheduledSourceNode[] = [];
  const loop = (buf: AudioBuffer, ...chain: AudioNode[]) => {
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    let node: AudioNode = src;
    for (const n of chain) node = node.connect(n);
    src.start(0, Math.random() * 3);
    sources.push(src);
    return src;
  };
  const filter = (type: BiquadFilterType, freq: number, q = 0.7) => {
    const f = a.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  };
  const gain = (v: number) => {
    const g = a.createGain();
    g.gain.value = v;
    return g;
  };
  /** A slow wobble on a gain, so moving water and wind never sound like a tape loop. */
  const wobble = (target: AudioParam, rate: number, depth: number) => {
    const o = a.createOscillator();
    o.frequency.value = rate;
    const d = gain(depth);
    o.connect(d).connect(target);
    o.start();
    sources.push(o);
  };

  layerGains = {};
  // A soft breeze, always.
  const breeze = gain(layerTarget("breeze"));
  loop(brown, filter("lowpass", 600), breeze, bus);
  layerGains.breeze = breeze;
  // Running water: two babbling bands that rise and fall.
  const water = gain(layerTarget("water"));
  water.connect(bus);
  layerGains.water = water;
  for (const [f, rate] of [
    [820, 0.23],
    [1650, 0.37],
  ] as const) {
    const g = gain(0.5);
    loop(white, filter("bandpass", f, 1.4), g, water);
    wobble(g.gain, rate, 0.35);
  }
  // A waterfall: a steady, deep rush.
  const fall = gain(layerTarget("waterfall"));
  loop(brown, filter("highpass", 90), filter("lowpass", 1400), fall, bus);
  loop(white, filter("bandpass", 2400, 0.5), gain(0.25), fall);
  layerGains.waterfall = fall;
  // A stove: a low, warm murmur (and crackles, below).
  const fire = gain(layerTarget("fire"));
  loop(brown, filter("lowpass", 320), fire, bus);
  layerGains.fire = fire;
  // Rain: a soft hiss on the leaves and a low patter, rising and falling a little.
  const rain = gain(layerTarget("rain"));
  rain.connect(bus);
  layerGains.rain = rain;
  const hiss = gain(0.55);
  loop(white, filter("highpass", 1400), filter("lowpass", 6500), hiss, rain);
  wobble(hiss.gain, 0.11, 0.18);
  loop(brown, filter("lowpass", 520), gain(0.5), rain);

  let alive = true;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, f: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive && ctx) f();
    }, ms);
    timers.add(id);
  };
  const blip = (freq: number, to: number, at: number, dur: number, peak: number, type: OscillatorType = "sine") => {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(to, at + dur * 0.8);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(bus);
    o.start(at);
    o.stop(at + dur + 0.05);
  };

  // Birdsong now and then.
  const bird = () => {
    const lv = level("birds");
    if (lv > 0 && ctx) {
      const t = ctx.currentTime;
      const base = 2400 + Math.random() * 1600;
      const notes = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < notes; i++) {
        const st = t + i * (0.09 + Math.random() * 0.06);
        blip(base * (1 + (Math.random() - 0.5) * 0.3), base * (1.2 + Math.random() * 0.4), st, 0.09, 0.06 * lv);
      }
    }
    later((2500 + Math.random() * 6000) / Math.max(0.4, lv || 0.4), bird);
  };
  later(1200, bird);
  // Drips and plinks where there's water.
  const plink = () => {
    const lv = level("water");
    if (lv > 0 && ctx && Math.random() < 0.7) {
      const f = 900 + Math.random() * 1300;
      blip(f, f * 0.55, ctx.currentTime, 0.07, 0.035 * lv);
    }
    later(500 + Math.random() * 1800, plink);
  };
  later(900, plink);
  // Crickets on warm evenings: two of them, never quite in time.
  for (const [pitch, gap] of [
    [4400, 900],
    [4950, 1300],
  ] as const) {
    const chirp = () => {
      const lv = level("crickets");
      if (lv > 0 && ctx) {
        const t = ctx.currentTime;
        for (let i = 0; i < 3; i++) blip(pitch, pitch * 0.97, t + i * 0.05, 0.03, 0.018 * lv, "triangle");
      }
      later(gap * (0.7 + Math.random() * 0.7), chirp);
    };
    later(400 + Math.random() * 900, chirp);
  }
  // An owl, far off, once in a long while.
  const owl = () => {
    const lv = level("owl");
    if (lv > 0 && ctx) {
      const t = ctx.currentTime;
      blip(400, 360, t, 0.42, 0.05 * lv);
      blip(390, 350, t + 0.75, 0.2, 0.035 * lv);
      blip(395, 340, t + 1.05, 0.5, 0.045 * lv);
    }
    later(16000 + Math.random() * 26000, owl);
  };
  later(5000 + Math.random() * 8000, owl);
  // A stove's crackle: little bursts of clicks.
  const crackle = () => {
    const lv = level("fire");
    if (lv > 0 && ctx) {
      const t = ctx.currentTime;
      const n = 1 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const src = ctx.createBufferSource();
        src.buffer = white;
        const g = ctx.createGain();
        const f = ctx.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 1800 + Math.random() * 2000;
        const at = t + i * (0.02 + Math.random() * 0.09);
        const dur = 0.006 + Math.random() * 0.018;
        g.gain.setValueAtTime((0.05 + Math.random() * 0.07) * lv, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        src.connect(f).connect(g).connect(bus);
        src.start(at, Math.random() * 3, dur + 0.01);
      }
    }
    later(150 + Math.random() * 900, crackle);
  };
  later(700, crackle);

  return {
    stop: () => {
      alive = false;
      timers.forEach(clearTimeout);
      timers.clear();
      for (const src of sources) {
        try {
          src.stop();
        } catch {
          /* already stopped */
        }
      }
      layerGains = {};
    },
  };
}

// (Throne Bound: the same two voices, for the sounds of steel.)
export { tone as playTone, noise as playNoise };
