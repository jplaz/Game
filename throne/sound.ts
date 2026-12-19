/*
 * The sounds of a fight, made the way Bloom makes all its sounds (bloom/audio/audio.ts): a few
 * oscillators and a little filtered noise, nothing recorded. Steel on steel, a blow landing, a
 * parry's ring, a swing's whoosh, a wolf's snarl, a dragon's breath.
 */
import { playNoise as noise, playTone as tone, sfx } from "../bloom/audio/audio";

export const steel = {
  /** A blade meeting a blade (or a shield). */
  clang(hard = 1) {
    tone(1840 + Math.random() * 120, 0.32, 0.07 * hard, "triangle");
    tone(2710 + Math.random() * 160, 0.22, 0.045 * hard, "sine");
    tone(1240, 0.18, 0.05 * hard, "square");
    noise(0.12, 0.2 * hard, 3800, 1.4);
  },
  /** The bright ring of a perfect parry. */
  parry() {
    tone(2093, 0.7, 0.09, "sine");
    tone(3136, 0.5, 0.05, "sine", 0.02);
    tone(1568, 0.4, 0.05, "triangle");
    noise(0.14, 0.22, 4200, 1.6);
  },
  /** A blow landing. */
  hit(heavy = 1) {
    tone(110, 0.18, 0.2 * heavy, "triangle");
    tone(70, 0.22, 0.16 * heavy, "sine", 0.01);
    noise(0.16, 0.32 * heavy, 900, 0.9);
  },
  /** The swing itself, cutting the air. */
  whoosh() {
    noise(0.24, 0.16, 1600, 0.7);
    noise(0.18, 0.1, 2600, 1.1, 0.04);
  },
  growl() {
    tone(92, 0.5, 0.09, "sawtooth");
    tone(87, 0.5, 0.06, "sawtooth", 0.02);
    noise(0.45, 0.12, 300, 0.7);
  },
  breath() {
    noise(0.7, 0.28, 700, 0.5);
    noise(0.6, 0.16, 1900, 0.8, 0.05);
    tone(140, 0.5, 0.07, "sawtooth");
  },
  splash() {
    sfx.splash();
  },
  /** A fight won: a low horn and a bell. */
  victory() {
    tone(196, 1.2, 0.12, "triangle");
    tone(293.66, 1.1, 0.09, "triangle", 0.18);
    tone(392, 1.4, 0.08, "sine", 0.36);
    sfx.bell();
  },
  defeat() {
    tone(196, 1.1, 0.1, "triangle");
    tone(155.56, 1.4, 0.1, "triangle", 0.3);
  },
  /** A foe drawing back to strike: a soft warning tick. */
  tell() {
    tone(660, 0.12, 0.05, "sine");
  },
  level() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.6, 0.07, "triangle", i * 0.09));
  },
};
