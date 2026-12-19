/*
 * Weather in the air: rain, snowflakes, falling leaves and drifting blossom petals.
 * Light and gentle; fewer with "Balanced" or "Battery saver" graphics, slower and fewer with
 * gentle motion, and none at all with still motion (the snow on the ground stays).
 */
import type { Ctx } from "../engine/paint";
import type { Weather } from "../game/seasons";
import { between, hash, rng } from "../engine/core";

/**
 * A cloud's shadow on the ground, painted once: a soft, lumpy shape (a mask, darkest where its
 * puffs overlap, fading to nothing at the edges), drawn faintly over the open places as it drifts.
 */
export function cloudShadow(seed: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 190;
  const g = c.getContext("2d");
  if (!g) return c;
  const r = rng(hash(seed, 91));
  for (let i = 0; i < 8; i++) {
    const cx = between(r, 85, 235);
    const cy = between(r, 70, 120);
    const rad = between(r, 42, 78);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    gr.addColorStop(0, "rgba(30,46,42,0.9)");
    gr.addColorStop(0.55, "rgba(30,46,42,0.55)");
    gr.addColorStop(1, "rgba(30,46,42,0)");
    g.fillStyle = gr;
    g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  return c;
}

type Flake = { x: number; y: number; s: number; v: number; ph: number; c: number };
type View = { x0: number; y0: number; x1: number; y1: number };

const LEAF = ["#d9883a", "#c4602c", "#e2a84a", "#a8502a", "#e6bc5c"];
const PETAL = ["#f6d6dc", "#fbeaea", "#ffffff", "#f2c4cf"];

export class WeatherFx {
  private snow: Flake[] = [];
  private rain: Flake[] = [];
  private leaves: Flake[] = [];
  private petals: Flake[] = [];

  /** Nothing in the air (on a change of place, or when the weather clears). */
  reset() {
    this.snow = [];
    this.rain = [];
    this.leaves = [];
    this.petals = [];
  }

  get active(): boolean {
    return this.snow.length + this.rain.length + this.leaves.length + this.petals.length > 0;
  }

  step(dt: number, w: Weather, view: View, o: { amount: number; pace: number }) {
    const spawn = (list: Flake[], want: number, make: (x: number, y: number) => Flake) => {
      while (list.length < want) list.push(make(view.x0 + Math.random() * (view.x1 - view.x0), view.y0 + Math.random() * (view.y1 - view.y0)));
      if (list.length > want) list.length = want;
    };
    const k = o.amount;
    spawn(this.snow, Math.round(80 * w.snow * k), (x, y) => ({ x, y, s: 1 + Math.random() * 1.8, v: 16 + Math.random() * 18, ph: Math.random() * 6.28, c: 0 }));
    spawn(this.rain, Math.round(120 * w.rain * k), (x, y) => ({ x, y, s: 9 + Math.random() * 7, v: 360 + Math.random() * 160, ph: 0, c: 0 }));
    spawn(this.leaves, Math.round(16 * w.leaves * k), (x, y) => ({ x, y, s: 3.6 + Math.random() * 2, v: 18 + Math.random() * 16, ph: Math.random() * 6.28, c: Math.floor(Math.random() * LEAF.length) }));
    spawn(this.petals, Math.round(20 * w.petals * k), (x, y) => ({ x, y, s: 1.8 + Math.random() * 1.2, v: 12 + Math.random() * 10, ph: Math.random() * 6.28, c: Math.floor(Math.random() * PETAL.length) }));
    const p = o.pace;
    const wrap = (f: Flake) => {
      const w0 = view.x1 - view.x0;
      const h0 = view.y1 - view.y0;
      if (f.y > view.y1 + 20) {
        f.y = view.y0 - 20 - Math.random() * 40;
        f.x = view.x0 + Math.random() * w0;
      } else if (f.y < view.y0 - 80) f.y = view.y1;
      if (f.x < view.x0 - 30) f.x += w0 + 40;
      else if (f.x > view.x1 + 30) f.x -= w0 + 40;
      if (f.y < view.y0 - 80 || f.y > view.y1 + 80) f.y = view.y0 + Math.random() * h0;
    };
    for (const f of this.snow) {
      f.ph += dt * 1.3 * p;
      f.y += f.v * dt * p;
      f.x += Math.sin(f.ph) * 10 * dt * p - 4 * dt * p;
      wrap(f);
    }
    for (const f of this.rain) {
      f.y += f.v * dt * p;
      f.x -= f.v * 0.12 * dt * p;
      wrap(f);
    }
    for (const f of this.leaves) {
      f.ph += dt * 1.6 * p;
      f.y += f.v * dt * p;
      f.x += (Math.sin(f.ph) * 26 - 10) * dt * p;
      wrap(f);
    }
    for (const f of this.petals) {
      f.ph += dt * 2 * p;
      f.y += f.v * dt * p;
      f.x += (Math.sin(f.ph * 0.7) * 18 + 14) * dt * p;
      wrap(f);
    }
  }

  draw(ctx: Ctx, w: Weather, view: View) {
    // A shower greys the light a little.
    if (w.rain > 0) {
      ctx.fillStyle = `rgba(92,104,120,${0.1 * w.rain})`;
      ctx.fillRect(view.x0 - 40, view.y0 - 40, view.x1 - view.x0 + 80, view.y1 - view.y0 + 80);
    } else if (w.snow > 0) {
      ctx.fillStyle = `rgba(226,234,244,${0.1 * w.snow})`;
      ctx.fillRect(view.x0 - 40, view.y0 - 40, view.x1 - view.x0 + 80, view.y1 - view.y0 + 80);
    }
    if (this.rain.length) {
      ctx.save();
      ctx.strokeStyle = "rgba(214,226,238,0.55)";
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const f of this.rain) {
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + f.s * 0.12, f.y - f.s);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (this.snow.length) {
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      for (const f of this.snow) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const f of this.leaves) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(Math.sin(f.ph) * 1.2);
      ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(f.ph)));
      ctx.fillStyle = LEAF[f.c]!;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.s, f.s * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const f of this.petals) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.ph);
      ctx.fillStyle = PETAL[f.c]!;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.s, f.s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
