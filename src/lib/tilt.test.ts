import { expect, test } from "vitest";
import { lean } from "./tilt";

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
