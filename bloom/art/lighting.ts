/*
 * Light. Each area has a mood: open daylight (nothing to do), the green shade of the
 * wood with sun coming through the leaves, the glasshouse's bright panes, a warm Italian
 * afternoon, or moonlight. Moods other than daylight are drawn as a light map: a canvas
 * of the ambient colour with each lamp, lit window and firefly added on top, laid over
 * the painted scene with "multiply" (so lamps reveal the true colours around them),
 * then a soft glow at each light. Quarter resolution (light is soft: it looks just the same) and
 * spread over the scene with plain smoothing: cheap enough for every frame.
 */
import type { Camera } from "../engine/core";

export type Mood = "day" | "shade" | "glass" | "night" | "golden" | "dusk";
export type LightSource = { x: number; y: number; r: number; color: readonly [number, number, number]; strength: number; glow?: number };

const AMBIENT: Record<Exclude<Mood, "day">, string> = {
  night: "#55628f",
  dusk: "#b7a9cc",
  shade: "#c7d1b8",
  glass: "#fff7ea",
  golden: "#ffeed6",
};

export class LightMap {
  private canvas: HTMLCanvasElement | null = null;
  private g: CanvasRenderingContext2D | null = null;

  render(main: CanvasRenderingContext2D, mood: Mood, cam: Camera, dpr: number, lights: readonly LightSource[], time: number, still: boolean) {
    if (mood === "day") return;
    const W = main.canvas.width;
    const H = main.canvas.height;
    const s = 0.25;
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.g = this.canvas.getContext("2d");
    }
    const c = this.canvas;
    const g = this.g;
    if (!g) return;
    const w = Math.max(1, Math.round(W * s));
    const h = Math.max(1, Math.round(H * s));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = AMBIENT[mood];
    g.fillRect(0, 0, w, h);
    const k = dpr * s;
    g.globalCompositeOperation = "lighter";
    for (const l of lights) {
      const [sx, sy] = cam.toScreen(l.x, l.y);
      const x = sx * k;
      const y = sy * k;
      const r = l.r * cam.zoom * k;
      if (x < -r || y < -r || x > w + r || y > h + r) continue;
      const flicker = still ? 1 : 1 + Math.sin(time * 3 + l.x * 0.01) * 0.04;
      const grad = g.createRadialGradient(x, y, 0, x, y, r * flicker);
      const [cr, cg, cb] = l.color;
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${l.strength})`);
      grad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${l.strength * 0.45})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.imageSmoothingEnabled = true;
    main.imageSmoothingQuality = "low";
    main.globalCompositeOperation = "multiply";
    main.drawImage(c, 0, 0, W, H);
    // A soft glow at the brightest lights, so lamps and fireflies look lit, not just bright.
    main.globalCompositeOperation = "screen";
    for (const l of lights) {
      if (!l.glow) continue;
      const [sx, sy] = cam.toScreen(l.x, l.y);
      const r = l.r * 0.35 * cam.zoom * dpr;
      const x = sx * dpr;
      const y = sy * dpr;
      if (x < -r || y < -r || x > W + r || y > H + r) continue;
      const grad = main.createRadialGradient(x, y, 0, x, y, r);
      const [cr, cg, cb] = l.color;
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${0.35 * l.glow})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      main.fillStyle = grad;
      main.fillRect(x - r, y - r, r * 2, r * 2);
    }
    main.restore();
  }
}

export const WARM: readonly [number, number, number] = [255, 224, 164];
export const MOON: readonly [number, number, number] = [214, 226, 255];
export const FIREFLY: readonly [number, number, number] = [236, 246, 170];
export const SUN: readonly [number, number, number] = [255, 248, 222];
