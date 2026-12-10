import { expect, test } from "vitest";
import data from "./questions/people.json";
import { inCommon, type People, SHOWN, whoIs } from "./people";
import { LEVELS } from "./rules";

const ALL = data as unknown as People;

test("every person has a photo from Commons, a level, and traits that have a name", () => {
  expect(ALL.people.length).toBeGreaterThan(3000);
  for (const p of ALL.people) {
    expect(p.photo.src, p.name).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    expect(LEVELS, p.name).toContain(p.level);
    for (const t of [...p.traits, ...p.also]) expect(ALL.traits[t], `${p.name}: ${t}`).toBeDefined();
  }
});

test("who is this: names someone else of the same family and sex, never twice", () => {
  const questions = whoIs(ALL);
  expect(questions.length).toBeGreaterThan(ALL.people.length * 0.9);
  // Two can share a name: any of them will do.
  const byName = new Map<string, string[]>();
  for (const p of ALL.people) byName.set(p.name, [...(byName.get(p.name) ?? []), p.family]);
  const families = (name: string) => byName.get(name) ?? [];
  for (const q of questions) {
    expect(new Set([q.fr.answer, ...q.fr.wrong]).size, q.fr.answer).toBe(4);
    for (const name of q.fr.wrong)
      expect(families(name).some((f) => families(q.fr.answer).includes(f)), name).toBe(true);
  }
});

test("In common: the answer is what all of them are, a wrong one what one of them at least is not", () => {
  const questions = inCommon(ALL);
  for (const level of LEVELS) expect(questions.filter((q) => q.level === level).length, `level ${level}`).toBeGreaterThanOrEqual(20);
  const traits = Object.entries(ALL.traits);
  const of = (label: string) => traits.filter(([, t]) => t.fr.includes(label)).map(([k]) => k);
  const by = new Map(ALL.people.map((p) => [p.photo.src, p]));
  for (const q of questions) {
    const shown = q.images!.map((i) => by.get(i.src)!);
    expect(shown).toHaveLength(SHOWN[q.level]);
    expect(of(q.fr.answer).some((k) => shown.every((p) => p.traits[0] === k)), q.fr.answer).toBe(true);
    for (const wrong of q.fr.wrong)
      for (const k of of(wrong)) expect(shown.every((p) => [...p.traits, ...p.also].includes(k)), wrong).toBe(false);
  }
});

test("In common: the four answers come from four families, so none gives the answer away", () => {
  const family = (label: string) => Object.values(ALL.traits).find((t) => t.fr.includes(label))!.family;
  for (const q of inCommon(ALL).filter((q) => !q.adult)) {
    const offered = [q.fr.answer, ...q.fr.wrong];
    expect(new Set(offered.map(family)).size, offered.join(" / ")).toBe(4);
  }
});

test("adult performers stay out of the plain rounds, as answers and as wrong ones", () => {
  const adult = new Set(ALL.people.filter((p) => p.adult).map((p) => p.name));
  expect(adult.size).toBeGreaterThan(50);
  for (const q of [...whoIs(ALL), ...inCommon(ALL)]) {
    if (q.adult) continue;
    for (const name of [q.fr.answer, ...q.fr.wrong]) expect(adult.has(name), name).toBe(false);
    for (const name of [q.fr.answer, ...q.fr.wrong]) expect(ALL.traits.porn.fr).not.toContain(name);
  }
  for (const q of whoIs(ALL).filter((q) => q.adult))
    for (const name of [q.fr.answer, ...q.fr.wrong]) expect(adult.has(name), name).toBe(true);
});
