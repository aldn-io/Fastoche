import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { loadQuestions } from "./questions";
import { COUNTS, EVERY, LEVELS, SOURCES } from "./rules";

const QUESTIONS = await loadQuestions();

test("every question has a known level and category, and different answers, as many in each language", () => {
  for (const q of QUESTIONS) {
    const label = q.fr?.text ?? JSON.stringify(q);
    expect(LEVELS, label).toContain(q.level);
    expect(EVERY, label).toContain(q.category);
    if (q.source) expect(Object.keys(SOURCES), label).toContain(q.source);
    if (q.category === "society") expect(q.study, label).toBeDefined();
    if (q.study) {
      expect(q.study.by, label).toMatch(/\S/);
      expect(q.study.year, label).toBeGreaterThan(1800);
      expect(q.study.url, label).toMatch(/^https:\/\//);
    }
    for (const w of q.en ? [q.fr, q.en] : [q.fr]) {
      expect(w, label).toBeDefined();
      expect(w.wrong.length, label).toBeGreaterThan(0);
      expect(w.wrong, label).toHaveLength(q.fr.wrong.length);
      for (const s of [w.text, w.answer, ...w.wrong]) expect(s, label).toMatch(/\S/);
      expect(new Set([w.answer, ...w.wrong]).size, label).toBe(w.wrong.length + 1);
    }
  }
});

test("every picture is there, and one of the right kind", () => {
  const pictures = QUESTIONS.filter((q) => q.image);
  expect(pictures.length).toBeGreaterThan(300);
  for (const { image } of pictures) {
    expect(["flag", "shape", "photo"]).toContain(image!.kind);
    // Photos are shown from Commons.
    if (image!.kind === "photo") expect(image!.src).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    else expect(existsSync(`public${image!.src}`), image!.src).toBe(true);
  }
});

test("no question is there twice", () => {
  // Every flag asks the same: its picture tells them apart.
  // In common asks the same of every group: its faces tell them apart.
  // "Which has the most" asks the same of every four countries: they tell them apart.
  const key = (q: (typeof QUESTIONS)[number]) =>
    q.fr.text + q.image?.src + q.images?.map((i) => i.src).join() + [q.fr.answer, ...q.fr.wrong].sort().join();
  expect(new Set(QUESTIONS.map(key)).size).toBe(QUESTIONS.length);
});

test("each level has enough questions for the longest game", () => {
  for (const count of COUNTS) expect(count % LEVELS.length).toBe(0);
  for (const level of LEVELS) {
    const available = QUESTIONS.filter((q) => q.level === level).length;
    expect(available, `level ${level}`).toBeGreaterThanOrEqual(Math.max(...COUNTS) / LEVELS.length);
  }
});
