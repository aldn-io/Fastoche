import { expect, test } from "vitest";
import { QUESTIONS } from "./questions";
import { CATEGORIES, choose, deal, LEVELS, MODES, type ModeId, playableCount, RIGHT } from "./rules";
import { type Action, INITIAL, reducer, stake, type State } from "./state";

const play = (s: State, ...actions: Action[]) => actions.reduce(reducer, s);
const start = (mode: ModeId, names = ["Alice", "Bob", "Chloé"]) =>
  play(
    INITIAL,
    ...names.map((name): Action => ({ type: "add", name })),
    { type: "mode", mode },
    { type: "start", turns: deal(QUESTIONS, 10) },
  );
const right: Action = { type: "answer", choice: RIGHT };
const wrong: Action = { type: "answer", choice: 1 };

test("the two modes' scales", () => {
  expect(LEVELS.map(MODES.fastoche.sips)).toEqual([5, 4, 3, 2, 1]);
  expect(LEVELS.map(MODES.baleze.sips)).toEqual([1, 2, 3, 4, 5]);
});

test("a game has as many questions from each level, unseen ones first", () => {
  const first = deal(QUESTIONS, 30).map((t) => t.question);
  for (const level of LEVELS) expect(first.filter((q) => q.level === level)).toHaveLength(6);
  const second = deal(QUESTIONS, 30, new Set(first)).map((t) => t.question);
  expect(second.filter((q) => first.includes(q))).toEqual([]);
});

test("levels switch off and on, but one always stays", () => {
  const toggle = (level: 1 | 2 | 3 | 4 | 5): Action => ({ type: "level", level });
  expect(play(INITIAL, toggle(2)).levels).toEqual([1, 3, 4, 5]);
  expect(play(INITIAL, toggle(2), toggle(2)).levels).toEqual([1, 2, 3, 4, 5]);
  expect(play(INITIAL, ...LEVELS.map(toggle)).levels).toEqual([5]);
});

test("any choice of levels gives a full game of only those levels", () => {
  for (let mask = 1; mask < 32; mask++) {
    const levels = LEVELS.filter((l) => mask & (1 << (l - 1)));
    const pool = choose(QUESTIONS, levels, CATEGORIES);
    const count = playableCount(pool.length, 50);
    expect(count).toBeGreaterThanOrEqual(10);
    const asked = deal(pool, count).map((t) => t.question);
    expect(new Set(asked).size).toBe(count);
    expect(LEVELS.filter((l) => asked.some((q) => q.level === l))).toEqual(levels);
  }
});

test("every category has questions, and a small one gives a short game", () => {
  for (const c of CATEGORIES) {
    const pool = choose(QUESTIONS, LEVELS, [c]);
    expect(pool.length, c).toBeGreaterThan(0);
    const turns = deal(pool, playableCount(pool.length, 50));
    expect(turns.every((t) => t.question.category === c)).toBe(true);
  }
  expect([3, 10, 24, 80].map((n) => playableCount(n, 50))).toEqual([3, 10, 20, 50]);
});

test("with no question left, the game does not start", () => {
  expect(play(INITIAL, { type: "start", turns: deal([], playableCount(0, 20)) })).toBe(INITIAL);
});

test("a miss drinks the stake, once even on a double tap", () => {
  const s = start("fastoche");
  const after = play(s, wrong, wrong, { type: "reveal" }, { type: "reveal" });
  expect(after.screen).toBe("miss");
  expect(after.players[0]).toMatchObject({ drunk: stake(s), asked: 1, right: 0 });
  const next = play(after, { type: "next" }, { type: "next" });
  expect(next).toMatchObject({ screen: "question", turn: 1, picked: null });
});

test("a right answer hands nothing out in Fastoche", () => {
  const s = start("fastoche");
  const after = play(s, right, { type: "reveal" });
  expect(after.screen).toBe("win");
  expect(after.players.map((p) => p.drunk)).toEqual([0, 0, 0]);
});

test("a right answer hands out exactly the stake in Balèze, never to oneself", () => {
  const s = start("baleze");
  const giving = play(s, right, { type: "reveal" });
  const n = stake(s);
  expect(giving.screen).toBe("give");
  expect(play(giving, { type: "give", given: [0, n - 1, 0] })).toBe(giving);
  expect(play(giving, { type: "give", given: [n, 0, 0] })).toBe(giving);
  const after = play(giving, { type: "give", given: [0, n, 0] });
  expect(after).toMatchObject({ screen: "question", turn: 1 });
  expect(after.players.map((p) => [p.drunk, p.given])).toEqual([[0, n], [n, 0], [0, 0]]);
});

test("the game ends after the last question", () => {
  let s = start("fastoche");
  for (let i = 0; i < 10; i++) s = play(s, right, { type: "reveal" }, { type: "next" });
  expect(s.screen).toBe("end");
  expect(s.seen.size).toBe(10);
  expect(s.players.map((p) => p.asked)).toEqual([4, 3, 3]);
});

test("names: no duplicate, 16 at most", () => {
  const add = (name: string): Action => ({ type: "add", name });
  expect(play(INITIAL, add("Bob"), add("bob"), add("")).names).toEqual(["Bob"]);
  const many = Array.from({ length: 20 }, (_, i) => add(`J${i}`));
  expect(play(INITIAL, ...many).names).toHaveLength(16);
});
