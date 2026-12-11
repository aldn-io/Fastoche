import { expect, test } from "vitest";
import { type Question, RIGHT } from "@/game/rules";
import { allIn, allReady, begin, close, hear, next, type Round, view } from "./match";
import type { Event } from "./protocol";
import { create, join, openGuest, openHost, reset, say, show } from "./rooms";
import { type Answer, isFair, settle } from "./sips";

const answers = (list: [string, boolean, number][]) =>
  new Map<string, Answer>(list.map(([id, right, at]) => [id, { right, pick: 0, at }]));

test("the first right answer hands out, a wrong one drinks, the last drinks too, and twice when wrong", () => {
  const { results, giver } = settle(["a", "b", "c", "d"], answers([["b", false, 1], ["a", true, 2], ["c", true, 3], ["d", false, 4]]), 3);
  expect(giver).toBe("a");
  expect(results.a).toMatchObject({ right: true, drink: 0, first: true });
  expect(results.b).toMatchObject({ right: false, drink: 3 });
  expect(results.c).toMatchObject({ right: true, drink: 0 });
  expect(results.d).toMatchObject({ right: false, drink: 6, last: true });
});

test("no answer is a wrong one, and every one without an answer is last", () => {
  const { results, giver } = settle(["a", "b", "c"], answers([["a", true, 5]]), 2);
  expect(giver).toBe("a");
  expect(results.a.drink).toBe(0);
  expect(results.b).toMatchObject({ pick: null, drink: 4, last: true });
  expect(results.c).toMatchObject({ pick: null, drink: 4, last: true });
});

test("a right last answer drinks once; with all wrong nobody hands out; alone nobody is last", () => {
  expect(settle(["a", "b"], answers([["a", true, 1], ["b", true, 2]]), 1).results.b).toMatchObject({ drink: 1, last: true });
  const wrong = settle(["a", "b"], answers([["a", false, 1], ["b", false, 2]]), 1);
  expect(wrong.giver).toBeNull();
  expect([wrong.results.a.drink, wrong.results.b.drink]).toEqual([1, 2]);
  expect(settle(["a"], answers([["a", false, 1]]), 4).results.a).toEqual({ pick: 0, right: false, drink: 4 });
});

test("a hand-out gives all the sips, to others in the round", () => {
  expect(isFair({ b: 2, c: 1 }, "a", ["a", "b", "c"], 3)).toBe(true);
  expect(isFair({ b: 2 }, "a", ["a", "b", "c"], 3)).toBe(false);
  expect(isFair({ a: 3 }, "a", ["a", "b", "c"], 3)).toBe(false);
  expect(isFair({ z: 3 }, "a", ["a", "b", "c"], 3)).toBe(false);
  expect(isFair({ b: 1.5, c: 1.5 }, "a", ["a", "b", "c"], 3)).toBe(false);
});

const question = (level: 1 | 2 | 3 | 4 | 5): Round => ({
  game: "quiz",
  card: { level, category: "arts", fr: { text: "Who?", answer: "the right one", wrong: ["one", "two", "three"] } } as Question,
  choices: [2, RIGHT, 3, 1],
});

test("a game: answers in time count once, the giver hands out, the totals add up", () => {
  let m = begin([question(2), question(5)], "easy", 20, ["a", "b"], 0);
  expect(view(m, { a: "Alice", b: "Bob" }, 5000, "fr")).toMatchObject({ phase: "question", n: 1, left: 15_000, choices: ["Two", "The right one", "Three", "One"] });
  m = hear(m, "a", { type: "answer", n: 1, pick: 1 }, 10, 100);
  m = hear(m, "a", { type: "answer", n: 1, pick: 0 }, 11, 100); // once only
  m = hear(m, "z", { type: "answer", n: 1, pick: 0 }, 12, 100); // not playing
  expect(allIn(m)).toBe(false);
  m = hear(m, "b", { type: "answer", n: 1, pick: 0 }, 20, 200);
  expect(allIn(m)).toBe(true);
  m = close(m, 1);
  // Easy mode, level 2: 4 sips. Bob is wrong and last.
  expect(m.totals).toEqual({ a: { drunk: 0, given: 0 }, b: { drunk: 8, given: 0 } });
  expect(view(m, { a: "Alice", b: "Bob" }, 0, "fr")).toMatchObject({ phase: "reveal", right: 1, giver: "a", sips: 4 });
  m = hear(m, "b", { type: "give", n: 1, to: { a: 4 } }, 30, 300); // not the giver
  m = hear(m, "a", { type: "give", n: 1, to: { b: 4 } }, 31, 300);
  m = hear(m, "a", { type: "give", n: 1, to: { b: 4 } }, 32, 300); // once only
  expect(m.totals).toEqual({ a: { drunk: 0, given: 4 }, b: { drunk: 12, given: 0 } });
  m = next(m, ["a", "b"], 1000);
  // Too late: past the deadline and the grace.
  m = hear(m, "a", { type: "answer", n: 2, pick: 1 }, 99, 1000 + 21_000);
  m = close(m, 2);
  expect(m.stage).toMatchObject({ phase: "reveal", giver: null });
  expect(next(m, ["a", "b"], 0).stage.phase).toBe("end");
});

test("the next question comes once everyone still here has tapped next", () => {
  let m = begin([question(1), question(1)], "easy", 20, ["a", "b", "c"], 0);
  expect(allReady(m, ["a", "b", "c"])).toBe(false); // still asking
  m = hear(m, "a", { type: "next", n: 1 }, 1, 1); // not yet the answer
  m = close(m, 1);
  m = hear(m, "a", { type: "next", n: 1 }, 2, 2);
  m = hear(m, "a", { type: "next", n: 1 }, 3, 3); // once only
  m = hear(m, "z", { type: "next", n: 1 }, 4, 4); // not playing
  m = hear(m, "b", { type: "next", n: 0 }, 5, 5); // another round
  expect(view(m, {}, 0, "fr")).toMatchObject({ ready: ["a"] });
  expect(allReady(m, ["a", "b", "c"])).toBe(false);
  m = hear(m, "b", { type: "next", n: 1 }, 6, 6);
  expect(allReady(m, ["a", "b", "c"])).toBe(false);
  expect(allReady(m, ["a", "b"])).toBe(true); // c is gone: nobody waits for them
  expect(allReady(m, [])).toBe(false); // nobody here: the screen's button
  m = next(m, ["a", "b"], 10);
  expect(m.stage).toMatchObject({ phase: "question", n: 2 });
});

test("the server passes the views to the phones and their answers to the computer, timed", () => {
  reset();
  const room = create()!;
  expect(room.code).toMatch(/^[A-HJ-NP-Z]{4}$/);
  const host: Event[] = [];
  openHost(room.code, (d) => host.push(JSON.parse(d)));
  expect(join(room.code, "phone0001", "  Alice  ")).toBe("ok");
  expect(join(room.code, "phone0002", "alice")).toBe("taken");
  expect(join(room.code, "phone0002", "   ")).toBe("empty");
  expect(join("ZZZZ", "phone0002", "Bob")).toBe("missing");
  show(room.code, JSON.stringify({ phase: "lobby" }));
  const phone: string[] = [];
  const leave = openGuest(room.code, "phone0001", (d) => phone.push(d));
  expect(phone).toEqual(['{"phase":"lobby"}']); // late, it gets what shows now
  expect(host.at(-1)).toEqual({ type: "guests", guests: [{ id: "phone0001", name: "Alice", online: true }] });
  expect(say(room.code, "phone0001", { type: "answer", n: 1, pick: 2 }, 1234)).toBe(true);
  expect(say(room.code, "stranger1", { type: "answer", n: 1, pick: 2 })).toBe(false);
  expect(host.at(-1)).toEqual({ type: "says", id: "phone0001", at: 1234, says: { type: "answer", n: 1, pick: 2 } });
  leave();
  expect(host.at(-1)).toMatchObject({ guests: [{ online: false }] });
});

test("the mirror shows the phone's round: whose turn, the answers in its order, then what was right", async () => {
  const { reducer, INITIAL } = await import("@/game/state");
  const { mirror } = await import("./mirror");
  let s = reducer(INITIAL, { type: "add", name: "Alice" });
  expect(mirror(s)).toEqual({ phase: "idle", lang: "fr", players: ["Alice"] });
  s = reducer(s, { type: "start", turns: [question(1)], lang: "fr" });
  expect(mirror(s)).toMatchObject({ phase: "round", game: "Quiz", who: "Alice", choices: ["Two", "The right one", "Three", "One"], picked: null, right: null, sips: 5 });
  s = reducer(s, { type: "answer", choice: 3 });
  expect(mirror(s)).toMatchObject({ picked: 2, right: 1 });
});

test("the mirror announces a party game, keeps a timed theme hidden, and shows a figure once out", async () => {
  const { reducer, INITIAL } = await import("@/game/state");
  const { mirror } = await import("./mirror");
  let s = reducer(reducer(INITIAL, { type: "add", name: "Alice" }), { type: "add", name: "Bob" });
  s = reducer(s, { type: "start", turns: [{ game: "seconds", card: { level: 2, n: 3, fr: "cheeses", en: "cheeses" } }], lang: "en" } as never);
  expect(mirror(s)).toMatchObject({ kind: "seconds", say: expect.stringContaining("Alice"), text: "" });
  expect(mirror(s, { turn: s.turn, step: "run", given: null, clock: null })).toMatchObject({ text: expect.stringContaining("cheeses") });
  // What a round before left behind, arriving late, says nothing of this one.
  expect(mirror(s, { turn: s.turn + 7, step: "pick", given: null, clock: null })).toMatchObject({ text: "", boom: false });
});

test("a scanned code leads to a room, a big screen, or nowhere", async () => {
  const { destination } = await import("./scan");
  const here = "https://fastoche.aldn.io";
  expect(destination("https://fastoche.aldn.io/j/ABCD", here)).toBe("/j/ABCD");
  expect(destination("http://127.0.0.1:3994/j/abcd", "http://127.0.0.1:3994")).toBe("/j/ABCD");
  expect(destination("https://fastoche.aldn.io/?screen=WXYZ", "http://localhost:3000")).toBe("/?screen=WXYZ");
  expect(destination(" abcd ", here)).toBe("/j/ABCD");
  expect(destination("https://example.com/j/ABCD", here)).toBeNull();
  expect(destination("https://fastoche.aldn.io/", here)).toBeNull();
  expect(destination("https://fastoche.aldn.io/j/ABIO", here)).toBeNull(); // no I or O in a code
  expect(destination("hello", here)).toBeNull();
});

test("the mirror shows the sips being handed out, live", async () => {
  const { reducer, INITIAL } = await import("@/game/state");
  const { RIGHT } = await import("@/game/rules");
  const { mirror } = await import("./mirror");
  let s = reducer(reducer(INITIAL, { type: "add", name: "Alice" }), { type: "add", name: "Bob" });
  // In hard mode, a right answer hands its sips out.
  s = reducer(s, { type: "mode", mode: "hard" });
  s = reducer(s, { type: "start", turns: [question(1)], lang: "fr" });
  s = reducer(reducer(s, { type: "answer", choice: RIGHT }), { type: "reveal" });
  expect(s.screen).toBe("give");
  expect(mirror(s)).toMatchObject({ giving: null });
  expect(mirror(s, { turn: s.turn, step: "ready", given: [0, 1], clock: null })).toMatchObject({
    giving: { who: "Alice", left: 0, to: [{ name: "Bob", n: 1 }] },
  });
});
