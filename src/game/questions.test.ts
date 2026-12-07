import { expect, test } from "vitest";
import { QUESTIONS } from "./questions";
import { CATEGORIES, COUNTS, LEVELS } from "./rules";

test("every question has a known level and category, and four different answers", () => {
  for (const q of QUESTIONS) {
    const label = q.fr?.text ?? JSON.stringify(q);
    expect(LEVELS, label).toContain(q.level);
    expect(CATEGORIES, label).toContain(q.category);
    for (const w of q.en ? [q.fr, q.en] : [q.fr]) {
      expect(w, label).toBeDefined();
      expect(w.wrong, label).toHaveLength(3);
      for (const s of [w.text, w.answer, ...w.wrong]) expect(s, label).toMatch(/\S/);
      expect(new Set([w.answer, ...w.wrong]).size, label).toBe(4);
    }
  }
});

test("no question is there twice", () => {
  expect(new Set(QUESTIONS.map((q) => q.fr.text)).size).toBe(QUESTIONS.length);
});

test("each level has enough questions for the longest game", () => {
  for (const count of COUNTS) expect(count % LEVELS.length).toBe(0);
  for (const level of LEVELS) {
    const available = QUESTIONS.filter((q) => q.level === level).length;
    expect(available, `level ${level}`).toBeGreaterThanOrEqual(Math.max(...COUNTS) / LEVELS.length);
  }
});
