import { isCalm } from "./motion";
import { sea } from "./sea";

/** Past this the liquid stops leaning: about 24 degrees. */
const MAX = 0.45;

/**
 * How much the surface leans on the screen for a phone held this way: 0 when level, positive when
 * its right side is down. `angle` is how far the page itself is rotated (landscape).
 */
export function lean(beta: number, gamma: number, angle = 0) {
  const rad = Math.PI / 180;
  // Gravity along the phone's own sides, then along the page's.
  const px = Math.cos(beta * rad) * Math.sin(gamma * rad);
  const py = -Math.sin(beta * rad);
  const x = px * Math.cos(angle * rad) - py * Math.sin(angle * rad);
  const y = px * Math.sin(angle * rad) + py * Math.cos(angle * rad);
  // Lying on a table, a phone has no "down" on its screen: the floor keeps the liquid calm.
  return Math.max(-MAX, Math.min(MAX, x / Math.max(0.4, Math.abs(y))));
}

function follow({ beta, gamma }: DeviceOrientationEvent) {
  if (beta !== null && gamma !== null) sea.lean(lean(beta, gamma, screen.orientation?.angle ?? 0));
}

let asked = false;

/**
 * Makes the liquid follow the phone's tilt. Call it from a tap: an iPhone only lets a page ask for
 * its sensors then. Refused or missing, the liquid simply stays level.
 */
export function followTilt() {
  if (asked || isCalm() || !matchMedia("(pointer:coarse)").matches) return;
  if (typeof DeviceOrientationEvent === "undefined") return;
  asked = true;
  const { requestPermission } = DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<string>;
  };
  // Refused, no event ever comes: there is no need to wait for the answer.
  addEventListener("deviceorientation", follow);
  requestPermission?.call(DeviceOrientationEvent).catch(() => {});
}
