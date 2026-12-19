/*
 * The garden's music: soft, original and made on the phone as it plays (no recordings).
 * A slow wash of chords and a few harp-like notes wandering over them, in a key for each
 * season (brighter in spring and summer, warmer in autumn, sparse and glassy in winter),
 * slower still in the Moonlight Garden. It never starts by itself: only when she turns
 * the music up in the garden's settings.
 */
import type { Season } from "../game/seasons";

export type MusicMood = { season: Season; night: boolean };

const SCALES: Record<Season, readonly number[]> = {
  // D major pentatonic
  spring: [62, 64, 66, 69, 71, 74, 76, 78, 81],
  // G major pentatonic
  summer: [67, 69, 71, 74, 76, 79, 81, 83],
  // A minor pentatonic
  autumn: [57, 60, 62, 64, 67, 69, 72, 74, 76],
  // E minor pentatonic, high and glassy
  winter: [64, 67, 69, 71, 74, 76, 79, 83],
};
/** Four chords (as MIDI root, third and fifth), two bars each. */
const CHORDS: Record<Season, readonly (readonly number[])[]> = {
  spring: [
    [50, 54, 57],
    [47, 50, 54],
    [43, 47, 50],
    [45, 49, 52],
  ],
  summer: [
    [43, 47, 50],
    [40, 43, 47],
    [48, 52, 55],
    [50, 54, 57],
  ],
  autumn: [
    [45, 48, 52],
    [41, 45, 48],
    [48, 52, 55],
    [43, 47, 50],
  ],
  winter: [
    [40, 43, 47],
    [48, 52, 55],
    [43, 47, 50],
    [47, 50, 54],
  ],
};

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export function startMusic(a: AudioContext, bus: GainNode, mood: () => MusicMood): { stop: () => void } {
  let alive = true;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, f: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive) f();
    }, ms);
    timers.add(id);
  };

  // A little room for the notes to ring in: two soft echoes, darkening as they fade.
  const dry = a.createGain();
  dry.gain.value = 0.8;
  dry.connect(bus);
  const wet = a.createGain();
  wet.gain.value = 0.32;
  wet.connect(bus);
  for (const [time, fb] of [
    [0.37, 0.34],
    [0.53, 0.28],
  ] as const) {
    const d = a.createDelay(1);
    d.delayTime.value = time;
    const f = a.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 2200;
    const g = a.createGain();
    g.gain.value = fb;
    dry.connect(d);
    d.connect(f).connect(g).connect(d);
    f.connect(wet);
  }

  /** A harp-like note: a quick touch, then a long, soft fade. */
  const pluck = (midi: number, at: number, peak: number) => {
    const f = hz(midi);
    const g = a.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(peak * 0.35, at + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 2.6);
    const lp = a.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.min(5200, f * 6);
    g.connect(lp).connect(dry);
    for (const [mult, type, amt] of [
      [1, "sine", 1],
      [2, "triangle", 0.18],
      [3, "sine", 0.06],
    ] as const) {
      const o = a.createOscillator();
      o.type = type;
      o.frequency.value = f * mult;
      const og = a.createGain();
      og.gain.value = amt;
      o.connect(og).connect(g);
      o.start(at);
      o.stop(at + 2.7);
    }
  };

  /** A soft pad: three voices, slightly apart, swelling in and fading away. */
  const pad = (notes: readonly number[], at: number, dur: number, peak: number) => {
    const g = a.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 2.2);
    g.gain.setValueAtTime(peak, at + dur - 1.5);
    g.gain.linearRampToValueAtTime(0, at + dur + 2.5);
    const lp = a.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    g.connect(lp).connect(dry);
    notes.forEach((m, i) => {
      for (const detune of [-5, 5]) {
        const o = a.createOscillator();
        o.type = "triangle";
        o.frequency.value = hz(m + 12);
        o.detune.value = detune + i;
        o.connect(g);
        o.start(at);
        o.stop(at + dur + 2.6);
      }
    });
  };

  let step = 3;
  let chord = 0;
  // One bar at a time (four slow beats), a moment ahead of the clock.
  const bar = () => {
    const m = mood();
    const scale = SCALES[m.season];
    const beat = m.night || m.season === "winter" ? 1.25 : 1.05;
    const t0 = a.currentTime + 0.12;
    if (chord % 2 === 0) pad(CHORDS[m.season][(chord / 2) % 4]!, t0, beat * 8, m.night ? 0.035 : 0.045);
    chord = (chord + 1) % 8;
    // A few wandering notes (and sometimes a bar's rest).
    const sparse = m.night || m.season === "winter" ? 0.38 : 0.55;
    if (Math.random() > 0.12)
      for (let b = 0; b < 4; b++) {
        if (Math.random() > sparse) continue;
        step = Math.max(0, Math.min(scale.length - 1, step + Math.round((Math.random() - 0.5) * 3.2)));
        const at = t0 + b * beat + (Math.random() < 0.25 ? beat / 2 : 0);
        pluck(scale[step]!, at, 0.12 + Math.random() * 0.05);
        // Now and then a softer note just after, a step away.
        if (Math.random() < 0.18) pluck(scale[Math.max(0, step - 1)]!, at + beat / 3, 0.07);
      }
    later(beat * 4 * 1000, bar);
  };
  later(300, bar);

  return {
    stop: () => {
      alive = false;
      timers.forEach(clearTimeout);
      timers.clear();
      // (Everything plays through these two: cutting them silences it at once.)
      dry.disconnect();
      wet.disconnect();
    },
  };
}
