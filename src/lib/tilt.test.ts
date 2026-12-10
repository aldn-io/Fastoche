import { expect, test } from "vitest";
import { gravity, lean, pull, slope } from "./tilt";

test("level when upright, reclined or flat on a table", () => {
  for (const beta of [90, 45, 0]) expect(lean(beta, 0)).toBeCloseTo(0);
});

test("leans to the side that is down, up to a limit", () => {
  expect(lean(45, 10)).toBeGreaterThan(0.1);
  expect(lean(45, -10)).toBeCloseTo(-lean(45, 10));
  expect(lean(20, 80)).toBe(0.45);
});

test("in landscape, a phone held straight is level", () => {
  // Top of the phone to the left, then to the right.
  expect(lean(0, -80, 90)).toBeCloseTo(0);
  expect(lean(0, 80, 270)).toBeCloseTo(0);
});

test("held still, the accelerometer leans the liquid like the tilt does", () => {
  // Upright and turned 10 degrees to the right: what the accelerometer reads, up at rest.
  const { px, py } = gravity(80, 10);
  const still = pull(-px * 9.81, -py * 9.81);
  expect(slope(still.px, still.py)).toBeCloseTo(lean(80, 10));
  // A browser that reads it the other way round, once its sign is known.
  const reversed = pull(px * 9.81, py * 9.81, -1);
  expect(slope(reversed.px, reversed.py)).toBeCloseTo(lean(80, 10));
});

test("stopped hard after a move to the right, the liquid runs on to the right", () => {
  // Upright and level, braking at 6 m/s^2: the accelerometer reads the braking, to the left.
  const { px, py } = pull(-6, 9.81);
  expect(slope(px, py, 0, 0.6)).toBeGreaterThan(0.5);
});
