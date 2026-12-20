/*
 * Light, Bloom's way (bloom/art/lighting.ts): a quarter-size canvas of the place's own ambient
 * color with every fire, sconce and lit window added on top, laid over the painted scene with
 * "multiply", then a soft glow at the brightest. Here the ambient is any color a place asks for
 * (a hall lit only by its hearth, a cold grey morning, the dark of the crypts).
 */
import type { Camera } from "../bloom/engine/core";
import type { LightSource } from "../bloom/art/lighting";

export class Lights {
  private canvas: HTMLCanvasElement | null = null;
  private g: CanvasRenderingContext2D | null = null;

  /**
   * With a `layer` (a canvas laid over the screen, blended "multiply" by the page itself), the light
   * map is painted into that and the browser lays it over the scene on the phone's graphics chip:
   * no full-screen pass on the canvas every frame. Without one, it's laid over the scene here.
   */
  constructor(private readonly layer: HTMLCanvasElement | null = null) {
    if (layer) {
      this.canvas = layer;
      this.g = layer.getContext("2d");
    }
  }

  render(main: CanvasRenderingContext2D, ambient: string | null, cam: Camera, dpr: number, lights: readonly LightSource[], time: number) {
    const layer = this.layer;
    if (!ambient) {
      if (layer && layer.style.display !== "none") layer.style.display = "none";
      return;
    }
    if (layer && layer.style.display !== "block") layer.style.display = "block";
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
    g.fillStyle = ambient;
    g.fillRect(0, 0, w, h);
    const k = dpr * s;
    g.globalCompositeOperation = "lighter";
    for (const l of lights) {
      const [sx, sy] = cam.toScreen(l.x, l.y);
      const x = sx * k;
      const y = sy * k;
      const r = l.r * cam.zoom * k;
      if (x < -r || y < -r || x > w + r || y > h + r) continue;
      const flicker = 1 + Math.sin(time * 7.3 + l.x * 0.013) * 0.035 + Math.sin(time * 13.1 + l.y * 0.02) * 0.02;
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
    if (!layer) {
      main.globalCompositeOperation = "multiply";
      main.drawImage(c, 0, 0, W, H);
    }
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

/** How each kind of place is lit (null: plain daylight, nothing laid over it). */
export const AMBIENT: Record<string, string | null> = {
  day: null,
  /** A grey northern morning: the light a touch cold. */
  cold: "#e4e8f0",
  /** The godswood's shade under the sentinels. */
  shade: "#bfc8d2",
  dusk: "#aea6c4",
  night: "#4f5a7e",
  /** Indoors by fire and candle: warm, dim, deep in the corners. */
  hall: "#8e8088",
  chamber: "#7d7186",
  crypt: "#3a3f58",
};
