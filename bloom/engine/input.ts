/*
 * Touch first: tap, a long press, one-finger drag (pan, or move something she's holding), two-finger
 * pinch. Mouse and trackpad work too (drag, wheel), but nothing needs hover, right-click
 * or a keyboard. The page underneath never scrolls or zooms while her fingers are in the
 * garden.
 */

export type GestureHandlers = {
  tap(x: number, y: number): void;
  /** Return true to take a one-finger drag for yourself (moving a decoration) instead of panning. */
  grab?(x: number, y: number): boolean;
  drag?(x: number, y: number): void;
  release?(x: number, y: number): void;
  pan(dx: number, dy: number): void;
  /** Finger lifted after a pan, with its speed (points per second) for a gentle glide. */
  panEnd(vx: number, vy: number): void;
  /** Zoom by `factor` around (cx, cy) and move by (dx, dy). */
  pinch(factor: number, cx: number, cy: number, dx: number, dy: number): void;
  /** Any touch starting (stop gliding, wake the loop). */
  touch?(): void;
  /**
   * A finger held still in one place for a moment (a long press). True if it was something to
   * hold a finger on: no tap follows it. False, and the finger carries on as before (a drag still pans).
   */
  hold?(x: number, y: number): boolean;
};

type P = { x: number; y: number; t: number; sx: number; sy: number };

const TAP_SLOP = 10;
const TAP_MS = 450;
/** How long a finger rests in one place before it's a long press (a little longer than any tap). */
const HOLD_MS = 520;

export function attachGestures(el: HTMLElement, h: GestureHandlers): () => void {
  const pointers = new Map<number, P>();
  let mode: "idle" | "pending" | "pan" | "grab" | "pinch" | "held" = "idle";
  let holding: ReturnType<typeof setTimeout> | null = null;
  const stopHold = () => {
    if (holding) clearTimeout(holding);
    holding = null;
  };
  /** Whether a finger on something she's holding has moved it yet (until it does, it's a tap). */
  let dragged = false;
  let samples: { x: number; y: number; t: number }[] = [];
  let pinchDist = 0;
  let pinchMid: [number, number] = [0, 0];

  const local = (e: PointerEvent): [number, number] => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const two = () => {
    const [a, b] = [...pointers.values()];
    return { a: a!, b: b! };
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* some browsers refuse capture for synthetic events */
    }
    h.touch?.();
    const [x, y] = local(e);
    pointers.set(e.pointerId, { x, y, t: performance.now(), sx: x, sy: y });
    if (pointers.size === 1) {
      mode = h.grab?.(x, y) ? "grab" : "pending";
      dragged = false;
      samples = [{ x, y, t: performance.now() }];
      // (Held still there a moment, it's a long press instead of a tap.)
      stopHold();
      if (mode === "pending" && h.hold)
        holding = setTimeout(() => {
          holding = null;
          const p = pointers.get(e.pointerId);
          if (mode !== "pending" || pointers.size !== 1 || !p || Math.hypot(p.x - p.sx, p.y - p.sy) > TAP_SLOP) return;
          if (h.hold?.(p.sx, p.sy)) mode = "held";
        }, HOLD_MS);
    } else if (pointers.size === 2) {
      stopHold();
      if (mode === "grab") {
        const first = [...pointers.values()][0]!;
        h.release?.(first.x, first.y);
      }
      mode = "pinch";
      const { a, b } = two();
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      pinchMid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    }
  };

  const move = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const [x, y] = local(e);
    const dx = x - p.x;
    const dy = y - p.y;
    p.x = x;
    p.y = y;
    if (mode === "pending" && Math.hypot(x - p.sx, y - p.sy) > TAP_SLOP) {
      mode = "pan";
      stopHold();
    }
    if (mode === "pan") {
      h.pan(dx, dy);
      const now = performance.now();
      samples.push({ x, y, t: now });
      while (samples.length > 2 && now - samples[0]!.t > 100) samples.shift();
    } else if (mode === "grab") {
      // (A finger that wobbles a little while tapping doesn't drag it anywhere.)
      if (!dragged && Math.hypot(x - p.sx, y - p.sy) <= TAP_SLOP) return;
      dragged = true;
      h.drag?.(x, y);
    } else if (mode === "pinch" && pointers.size >= 2) {
      const { a, b } = two();
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid: [number, number] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      h.pinch(dist / pinchDist, mid[0], mid[1], mid[0] - pinchMid[0], mid[1] - pinchMid[1]);
      pinchDist = dist;
      pinchMid = mid;
    }
  };

  const up = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    stopHold();
    const [x, y] = local(e);
    const tapped = e.type === "pointerup" && performance.now() - p.t < TAP_MS && Math.hypot(x - p.sx, y - p.sy) <= TAP_SLOP;
    if (mode === "pending" && tapped) {
      h.tap(x, y);
    } else if (mode === "pan") {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = first && last ? (last.t - first.t) / 1000 : 0;
      h.panEnd(dt > 0.01 && first && last ? (last.x - first.x) / dt : 0, dt > 0.01 && first && last ? (last.y - first.y) / dt : 0);
    } else if (mode === "grab") {
      h.release?.(x, y);
      // A quick touch on (or right by) what she's holding that never moved it is a tap there.
      if (!dragged && tapped) h.tap(x, y);
    }
    if (pointers.size === 1 && mode === "pinch") {
      // One finger left after a pinch: carry on panning with it (no accidental tap).
      const rest = [...pointers.values()][0]!;
      rest.sx = rest.x;
      rest.sy = rest.y;
      samples = [{ x: rest.x, y: rest.y, t: performance.now() }];
      mode = "pan";
    } else if (pointers.size === 0) {
      mode = "idle";
    }
  };

  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    h.touch?.();
    const r = el.getBoundingClientRect();
    if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2) h.pinch(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top, 0, 0);
    else h.pan(-e.deltaX, -e.deltaY);
  };
  const stop = (e: Event) => e.preventDefault();

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", wheel, { passive: false });
  // iPhone: keep the page itself from scrolling, zooming or showing the long-press menu.
  el.addEventListener("touchmove", stop, { passive: false });
  // A tap on the garden is handled here (on pointerup). The browser's own click that follows a
  // touch would otherwise land on whatever that tap just opened (a sheet's backdrop: talking to
  // someone) and close it again at once.
  el.addEventListener("touchend", stop, { passive: false });
  el.addEventListener("gesturestart", stop);
  el.addEventListener("gesturechange", stop);
  el.addEventListener("contextmenu", stop);
  el.addEventListener("selectstart", stop);
  return () => {
    stopHold();
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("wheel", wheel);
    el.removeEventListener("touchmove", stop);
    el.removeEventListener("touchend", stop);
    el.removeEventListener("gesturestart", stop);
    el.removeEventListener("gesturechange", stop);
    el.removeEventListener("contextmenu", stop);
    el.removeEventListener("selectstart", stop);
  };
}
