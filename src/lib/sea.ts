import { blend, type Light, toCss, toLight } from "./color";
import { isCalm } from "./motion";
import { soak } from "./soak";

/** What is in the glass: it springs to the height `to`, or falls out through the bottom. */
interface Liquid {
  color: Light;
  tint: Light;
  y: number;
  v: number;
  to: number;
  gone: boolean;
}

/**
 * The liquid behind (or over) every screen, drawn on one canvas. Its surface sloshes the way it
 * does in a glass: a few damped standing waves, kicked by pours, taps and bubbles.
 */
class Sea {
  private canvas: HTMLCanvasElement | null = null;
  private c: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private liquid: Liquid | null = null;
  private waves = [1, 2, 3, 4, 5].map((n) => ({ n, a: 0, v: 0 }));
  private bubbles = Array.from({ length: 10 }, (_, i) => ({ x: 0.5, y: 0, r: 2 + i / 2 }));
  /** How much the surface leans, springing to what the phone's tilt asks for. */
  private tilt = { now: 0, v: 0, to: 0 };
  private frame = 0;
  private last = 0;
  private time = 0;

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d");
    this.resize();
    return () => {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.liquid = null;
      this.width = 0;
      this.canvas = this.c = null;
    };
  }

  resize() {
    if (!this.canvas || !this.c) return;
    const w = document.body.clientWidth;
    const h = document.body.offsetHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    if (w === this.width && h === this.height && this.canvas.width === Math.round(w * d)) return;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(h * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    this.draw();
  }

  /** Brings the liquid to the height `y` while it turns to this colour. */
  pour(color: string, y: number) {
    const tint = toLight(color);
    const m = (this.liquid ??= { color: tint, tint, y: this.height + 20 + Math.abs(this.tilt.now * this.width) / 2, v: 0, to: y, gone: false });
    if (m.gone) {
      m.gone = false;
      m.v = 0;
    }
    m.tint = tint;
    m.to = y;
    this.kick(Math.random() < 0.5 ? 0 : 1, Math.min(90, Math.abs(y - m.y) / 3));
    this.wake();
  }

  drain() {
    if (!this.liquid || this.liquid.gone) return;
    this.liquid.gone = true;
    this.liquid.v = 500;
    this.wake();
  }

  /** Comes in front of the screen and drowns everything, until `settle`. */
  flood(color: string) {
    this.canvas?.classList.add("over");
    this.pour(color, -120);
  }

  settle() {
    this.canvas?.classList.remove("over");
  }

  /** Disturbs the surface at `x` (0 to 1). */
  kick(x: number, force: number) {
    if (isCalm()) return;
    for (const w of this.waves) w.v += (force * Math.cos(w.n * Math.PI * x)) / w.n;
  }

  /**
   * Leans the surface: the slope it has on the screen, positive when the right side is down. A sudden
   * change, a jolt, also throws the liquid against the side it runs to.
   */
  lean(slope: number) {
    const jump = slope - this.tilt.to;
    this.tilt.to = slope;
    if (Math.abs(jump) > 0.03) this.kick(jump > 0 ? 0 : 1, Math.min(120, Math.abs(jump) * 400));
  }

  surface() {
    return Math.min(this.height, this.liquid?.y ?? this.height);
  }

  private ripple(x: number) {
    const t = this.time;
    const swell = 6 * Math.sin(x * 2 * Math.PI + t * 1.3) + 2 * Math.sin(x * 5 * Math.PI - t * 2);
    const flat = swell - this.tilt.now * (x - 0.5) * this.width;
    return this.waves.reduce((h, w) => h + w.a * Math.cos(w.n * Math.PI * x), flat);
  }

  private step(dt: number) {
    this.time += dt;
    for (const w of this.waves) {
      w.v -= (34 * w.n * w.a + 4 * Math.sqrt(w.n) * w.v) * dt;
      w.a += w.v * dt;
    }
    const t = this.tilt;
    // Lightly damped: after a jolt the liquid swings back and forth a few times.
    t.v += (70 * (t.to - t.now) - 4 * t.v) * dt;
    t.now += t.v * dt;
    const m = this.liquid;
    if (!m) return;
    m.v += (m.gone ? 3500 : 90 * (m.to - m.y) - 16 * m.v) * dt;
    m.y += m.v * dt;
    m.color = blend(m.color, m.tint, 1 - Math.exp(-7 * dt));
    if (m.gone && m.y > this.height + 140) {
      this.liquid = null;
      return;
    }
    for (const b of this.bubbles) {
      b.y -= (30 + b.r * 9) * dt;
      const under = b.y - m.y - this.ripple(b.x);
      if (under >= b.r) continue;
      if (under > -20) this.kick(b.x, b.r);
      b.x = Math.random();
      b.y = this.height * (1 + Math.random() * 0.6) + 10;
    }
  }

  private draw() {
    const { c, width, height, liquid } = this;
    if (!c) return;
    c.clearRect(0, 0, width, height);
    const top = this.canvas!.getBoundingClientRect().top;
    soak((x) => top + (liquid ? liquid.y + this.ripple(x / width) : height + 1));
    if (!liquid) return;
    c.fillStyle = toCss(liquid.color);
    c.beginPath();
    c.moveTo(0, height + 200);
    for (let x = 0; x <= width + 8; x += 8) c.lineTo(x, liquid.y + this.ripple(x / width));
    c.lineTo(width + 8, height + 200);
    c.fill();
    if (isCalm()) return;
    c.fillStyle = "rgba(255,255,255,.2)";
    for (const b of this.bubbles) {
      c.beginPath();
      c.arc(b.x * width, b.y, b.r, 0, 7);
      c.fill();
    }
  }

  private wake() {
    if (!this.c) return;
    if (isCalm()) {
      if (this.liquid?.gone) this.liquid = null;
      const m = this.liquid;
      if (m) {
        m.y = m.to;
        m.v = 0;
        m.color = m.tint;
      }
      this.draw();
    } else if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.run);
    }
  }

  private run = (now: number) => {
    this.frame = 0;
    // 1/15 s at most, in small steps: a slow phone slows down, it does not jump.
    const dt = Math.max(0, Math.min(1 / 15, (now - this.last) / 1000));
    this.last = now;
    for (let i = 0; i < 4; i++) this.step(dt / 4);
    this.draw();
    if (this.liquid) this.frame = requestAnimationFrame(this.run);
  };
}

export const sea = new Sea();
