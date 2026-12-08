import { expect, test } from "vitest";
import { LEVELS } from "./rules";
import { THEMES } from "./themes";

test("every theme has a known level, a number to name and both languages", () => {
  for (const { level, n, fr, en } of THEMES) {
    expect(LEVELS, fr).toContain(level);
    expect(n, fr).toBeGreaterThan(1);
    for (const s of [fr, en]) expect(s, fr).toMatch(/^\S.*\S$/);
  }
  expect(new Set(THEMES.map((t) => t.fr)).size).toBe(THEMES.length);
});

test("any single level has enough themes for a game", () => {
  for (const level of LEVELS)
    expect(THEMES.filter((t) => t.level === level).length).toBeGreaterThanOrEqual(10);
});
