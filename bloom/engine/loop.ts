/*
 * The frame loop. Aims for 60 frames a second; drops to 30 if a phone is working hard
 * (or always, in Battery saver), and goes back up to 60 once it's easy again; stops
 * completely when the app is in the background, and sleeps when nothing on screen is
 * moving, waking again on the next touch or change.
 */

export class Loop {
  private raf = 0;
  private last = 0;
  private running = false;
  private asleep = false;
  private busy: number[] = [];
  /** Frames per second to aim for (60, or 30 to save battery). */
  cap = 60;
  /** Set when the loop decided by itself to drop to 30. */
  throttled = false;
  /** Measured frames per second (for tests and the graphics setting). */
  fps = 0;
  private frames = 0;
  private fpsSince = 0;
  private reported = false;
  private oneOff = false;

  constructor(private readonly frame: (dt: number, now: number) => boolean) {}

  start() {
    if (this.running) return;
    this.running = true;
    this.asleep = false;
    this.last = performance.now();
    this.fpsSince = this.last;
    this.frames = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /**
   * This frame did work that's done once and kept (a new patch of ground, a new picture): it says
   * nothing about how hard the phone works to draw a frame, so it isn't counted.
   */
  discount() {
    this.oneOff = true;
  }

  /** Make sure a frame is drawn soon (after a touch, a state change, a resize). */
  wake() {
    if (!this.running) return;
    if (this.asleep) {
      this.asleep = false;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    if (!this.running) return;
    const interval = 1000 / this.cap;
    if (now - this.last < interval - 3) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const dt = Math.min(0.06, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const t0 = performance.now();
    let keepGoing = true;
    try {
      keepGoing = this.frame(dt, now);
    } catch (e) {
      // A drawing mistake must never freeze the garden: report it once, carry on.
      if (!this.reported) {
        this.reported = true;
        console.error("Secret Garden frame error", e);
      }
    }
    const spent = performance.now() - t0;

    this.frames += 1;
    if (now - this.fpsSince >= 1000) {
      this.fps = Math.round((this.frames * 1000) / (now - this.fpsSince));
      this.frames = 0;
      this.fpsSince = now;
    }
    // If drawing a frame keeps taking longer than a 60 fps frame allows, settle at 30; and once
    // it's comfortably quick again, back to 60.
    if (!this.oneOff) {
      this.busy.push(spent);
      if (this.busy.length > 90) this.busy.shift();
    }
    this.oneOff = false;
    if (this.busy.length === 90) {
      const avg = this.busy.reduce((a, b) => a + b, 0) / this.busy.length;
      if (this.cap === 60 && avg > 13) {
        this.cap = 30;
        this.throttled = true;
        this.busy = [];
      } else if (this.cap === 30 && this.throttled && avg < 8) {
        this.cap = 60;
        this.throttled = false;
        this.busy = [];
      }
    }

    if (keepGoing) this.raf = requestAnimationFrame(this.tick);
    else this.asleep = true;
  };
}
