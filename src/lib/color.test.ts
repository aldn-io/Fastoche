import { expect, test } from "vitest";
import { blend, toCss, toLight } from "./color";

test("a blend goes from one colour to the other", () => {
  const coral = toLight("#FF5A4F");
  const mint = toLight("#6FE3B8");
  expect(toCss(blend(coral, mint, 0))).toBe("rgb(255,90,79)");
  expect(toCss(blend(coral, mint, 1))).toBe("rgb(111,227,184)");
});
