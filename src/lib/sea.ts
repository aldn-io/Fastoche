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

/** Columns of water across the screen. */
const COLUMNS = 64;
/** How fast a wave crosses the screen, in screen widths a second. */
const SPEED = 2.4;

/**
 * The liquid behind (or over) every screen, drawn on one canvas. Its surface is shallow water: side
 * by side, columns of water push on each other, so a wave runs across the screen, hits the side and
 * comes back, and the water piles up against the side it is thrown to. Pours, taps and bubbles
 * disturb it; the phone's tilt and jolts pull it sideways.
 */
class Sea {
  private canvas: HTMLCanvasElement | null = null;
  private c: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private liquid: Liquid | null = null;
  /** How far the surface is above its mean, in each column; it always sums to nothing. */
  private rise = new Float64Array(COLUMNS);
  /** How fast water flows between two columns; the first and last are the sides of the glass. */
  private flow = new Float64Array(COLUMNS + 1);
  private bubbles = Array.from({ length: 10 }, (_, i) => ({ x: 0.5, y: 0, r: 2 + i / 2 }));
  /** The slope the pull on the liquid asks for: positive when the right side is down. */
  private slant = 0;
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
    const m = (this.liquid ??= { color: tint, tint, y: this.height + 20 + this.highest(), v: 0, to: y, gone: false });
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

  /** Pushes the surface down around `x` (0 to 1); the water it moves rises around. */
  kick(x: number, force: number) {
    if (isCalm()) return;
    const { rise } = this;
    let total = 0;
    const bump = rise.map((_, i) => {
      const d = ((i + 0.5) / COLUMNS - x) / 0.12;
      const h = (force / 5) * Math.exp(-d * d);
      total += h;
      return h;
    });
    for (let i = 0; i < COLUMNS; i++) rise[i] += total / COLUMNS - bump[i];
  }

  /**
   * Pulls the liquid sideways: the slope its surface would come to rest at, positive when the right
   * side is down. The water flows there, overshoots and swings back.
   */
  lean(slope: number) {
    this.slant = slope;
    if (slope) this.wake();
  }

  /** The highest the surface is above its mean. */
  private highest() {
    return Math.max(0, ...this.rise);
  }

  surface() {
    return Math.min(this.height, this.liquid?.y ?? this.height);
  }

  /** How far below its mean the surface is at `x` (0 to 1), in pixels. */
  private ripple(x: number) {
    const t = this.time;
    const swell = 6 * Math.sin(x * 2 * Math.PI + t * 1.3) + 2 * Math.sin(x * 5 * Math.PI - t * 2);
    // Between the middles of the two nearest columns.
    const at = Math.max(0, Math.min(COLUMNS - 1, x * COLUMNS - 0.5));
    const i = Math.min(COLUMNS - 2, Math.floor(at));
    const { rise } = this;
    return swell - (rise[i] + (rise[i + 1] - rise[i]) * (at - i));
  }

  /**
   * Linear shallow water. Each wall between two columns lets water through, faster the more one
   * stands above the other, against the pull sideways; each column rises by what flows in.
   */
  private water(dt: number) {
    const { rise, flow } = this;
    const dx = this.width / COLUMNS;
    const c = SPEED * this.width;
    // The longest waves swing on for a while, the short ones die out fast.
    const drag = 2;
    const smooth = 25;
    for (let i = 1; i < COLUMNS; i++) {
      const steep = (rise[i] - rise[i - 1]) / dx;
      // Water runs down the surface, to where the pull would have it rest.
      flow[i] += (c * c * (this.slant - steep) - drag * flow[i]) * dt;
    }
    for (let i = 0; i < COLUMNS; i++) rise[i] -= ((flow[i + 1] - flow[i]) / dx) * dt;
    // Smooths what the columns are too coarse to carry, and keeps it from ringing.
    const before = rise.slice();
    for (let i = 0; i < COLUMNS; i++) {
      const l = before[Math.max(0, i - 1)];
      const r = before[Math.min(COLUMNS - 1, i + 1)];
      rise[i] += smooth * (l - 2 * before[i] + r) * dt;
    }
  }

  private step(dt: number) {
    this.time += dt;
    if (this.width) this.water(dt);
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
    // 1/15 s at most: a slow phone slows down, it does not jump. In steps short enough that a wave
    // never crosses more than half a column in one.
    const dt = Math.max(0, Math.min(1 / 15, (now - this.last) / 1000));
    this.last = now;
    const steps = Math.max(4, Math.ceil(dt * SPEED * COLUMNS * 2));
    for (let i = 0; i < steps; i++) this.step(dt / steps);
    this.draw();
    if (this.liquid) this.frame = requestAnimationFrame(this.run);
  };
}

export const sea = new Sea();
