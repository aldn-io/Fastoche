import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import data from "./questions/countries.json";
import { type Countries, type Country, inCommon, most, pictures, SHOWN } from "./countries";
import { LEVELS } from "./rules";

const ALL = data as unknown as Countries;

test("every country has a name, a flag on disk, and traits that have a name", () => {
  expect(ALL.countries.length).toBeGreaterThan(190);
  for (const c of ALL.countries) {
    expect(c.fr, c.code).toMatch(/\S/);
    expect(c.en, c.code).toMatch(/\S/);
    if (c.flag) expect(existsSync(`public${c.flag.src}`), c.code).toBe(true);
    if (c.shape) expect(existsSync(`public${c.shape.src}`), c.code).toBe(true);
    for (const t of [...c.traits, ...c.also]) expect(ALL.traits[t], `${c.code}: ${t}`).toBeDefined();
  }
});

test("flags and outlines name three other countries", () => {
  const questions = pictures(ALL);
  expect(questions.length).toBeGreaterThan(340);
  for (const q of questions) expect(new Set([q.fr.answer, ...q.fr.wrong]).size, q.fr.answer).toBe(4);
});

test("In common: the answer is true of every flag, a wrong one false of one at least", () => {
  const questions = inCommon(ALL);
  for (const level of LEVELS) expect(questions.filter((q) => q.level === level).length, `level ${level}`).toBeGreaterThanOrEqual(10);
  const of = (label: string) => Object.keys(ALL.traits).filter((k) => ALL.traits[k].fr.includes(label));
  const by = new Map(ALL.countries.map((c) => [c.flag?.src, c]));
  for (const q of questions) {
    const shown = q.images!.map((i) => by.get(i.src)!);
    expect(shown).toHaveLength(SHOWN[q.level]);
    expect(of(q.fr.answer).some((k) => shown.every((c) => c.traits.includes(k))), q.fr.answer).toBe(true);
    for (const wrong of q.fr.wrong)
      for (const k of of(wrong)) expect(shown.every((c) => [...c.traits, ...c.also].includes(k)), wrong).toBe(false);
  }
});

test("In common: the four answers come from four families, so none gives the answer away", () => {
  const family = (label: string) => Object.values(ALL.traits).find((t) => t.fr.includes(label))!.family;
  for (const q of inCommon(ALL)) {
    const offered = [q.fr.answer, ...q.fr.wrong];
    expect(new Set(offered.map(family)).size, offered.join(" / ")).toBe(4);
  }
});

test("In common names each country under its flag, without its article", () => {
  for (const q of inCommon(ALL))
    for (const { name } of q.images!) {
      expect(name?.fr).toMatch(/^\p{Lu}/u);
      expect(name?.en).toMatch(/^[A-Z]/);
      expect(name?.en).not.toMatch(/^The /);
    }
});

test("Which has the most: four countries of the level, the answer well ahead of the next", () => {
  const questions = most(ALL);
  for (const level of LEVELS) expect(questions.filter((q) => q.level === level).length, `level ${level}`).toBeGreaterThanOrEqual(30);
  const by = new Map(ALL.countries.map((c) => [c.fr, c]));
  const people = (c: Country) => c.population!;
  for (const q of questions.filter((q) => q.fr.text.includes("habitants"))) {
    const [answer, ...wrong] = [q.fr.answer, ...q.fr.wrong].map((name) => by.get(name)!);
    expect(wrong).toHaveLength(3);
    for (const w of wrong) expect(people(answer), `${answer.code} ${w.code}`).toBeGreaterThanOrEqual(people(w) * 1.3);
    for (const c of [answer, ...wrong]) expect([q.level, q.level - 1]).toContain(c.level);
  }
  for (const q of questions) expect(q.en?.text).toMatch(/of these countries/);
});
