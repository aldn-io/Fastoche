import { isCalm } from "./motion";
import { sea } from "./sea";
import { settings } from "./settings";

/** Past this the liquid stops leaning: about 24 degrees held still, a little more in a jolt. */
const MAX = 0.45;
const JOLT = 0.5;
/** How much of a jolt the liquid feels: all of it would throw it about at every move of the hand. */
const FELT = 0.55;
const G = 9.81;

/**
 * How much the surface leans on the screen for a pull along the phone's own sides (`px` towards its
 * right, `py` towards its top, in g): 0 when level, positive when the right side is down. `angle` is
 * how far the page itself is rotated (landscape).
 */
export function slope(px: number, py: number, angle = 0, max = MAX) {
  const rad = Math.PI / 180;
  const x = px * Math.cos(angle * rad) - py * Math.sin(angle * rad);
  const y = px * Math.sin(angle * rad) + py * Math.cos(angle * rad);
  // Lying on a table, a phone has no "down" on its screen: the floor keeps the liquid calm.
  return Math.max(-max, Math.min(max, x / Math.max(0.4, Math.abs(y))));
}

/** Gravity alone, along the phone's sides, for a phone held this way. */
export const gravity = (beta: number, gamma: number) => {
  const rad = Math.PI / 180;
  return { px: Math.cos(beta * rad) * Math.sin(gamma * rad), py: -Math.sin(beta * rad) };
};

export const lean = (beta: number, gamma: number, angle = 0) => {
  const { px, py } = gravity(beta, gamma);
  return slope(px, py, angle);
};

/**
 * The pull the liquid feels: gravity, plus the phone's own acceleration the other way. Moved fast
 * to the right then stopped, the liquid runs on to the right. `f` is what the accelerometer reads,
 * pointing up at rest; `sign` is -1 on a browser that reads it the other way round.
 */
export const pull = (fx: number, fy: number, sign = 1) => ({ px: (-sign * fx) / G, py: (-sign * fy) / G });

/** Which way this browser's accelerometer reads, voted on while the phone is held up. */
let vote = 0;
let held: { px: number; py: number } | null = null;
let moving = false;

const angle = () => screen.orientation?.angle ?? 0;

function follow({ beta, gamma }: DeviceOrientationEvent) {
  if (beta === null || gamma === null) return;
  held = gravity(beta, gamma);
  // The accelerometer says more, when there is one: the tilt only stands in for it.
  if (!moving && settings().tilt) sea.lean(lean(beta, gamma, angle()));
}

function shake({ accelerationIncludingGravity: f }: DeviceMotionEvent) {
  if (f?.x == null || f.y == null) return;
  if (held && Math.abs(held.py) > 0.5) {
    vote = Math.max(-20, Math.min(20, vote + (f.y * held.py < 0 ? 1 : -1)));
  }
  // Until the vote is clear, the tilt alone leans the liquid.
  if (Math.abs(vote) < 5) return;
  moving = true;
  if (!settings().tilt) return;
  const { px, py } = pull(f.x, f.y, Math.sign(vote));
  // The tilt, plus part of what the hand adds to it.
  const still = held ?? { px, py };
  sea.lean(slope(still.px + FELT * (px - still.px), still.py + FELT * (py - still.py), angle(), JOLT));
}

let asked = false;

/**
 * Makes the liquid follow the phone: its tilt, and its jolts where there is an accelerometer. Call
 * it from a tap: an iPhone only lets a page ask for its sensors then. Refused, missing or switched
 * off, the liquid simply stays level.
 */
export function followTilt() {
  if (asked || !settings().tilt || isCalm() || !matchMedia("(pointer:coarse)").matches) return;
  if (typeof DeviceOrientationEvent === "undefined") return;
  asked = true;
  // Refused, no event ever comes: there is no need to wait for the answer.
  addEventListener("deviceorientation", follow);
  addEventListener("devicemotion", shake);
  for (const sensor of [DeviceOrientationEvent, globalThis.DeviceMotionEvent]) {
    const { requestPermission } = (sensor ?? {}) as { requestPermission?: () => Promise<string> };
    requestPermission?.call(sensor).catch(() => {});
  }
}
