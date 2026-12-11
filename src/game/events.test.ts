import { expect, test } from "vitest";
import { mirror } from "@/party/mirror";
import { announcement } from "./announce";
import { DICE, EVENT_CHANCE, EVENT_KINDS, EVENT_ROUNDS, type EventKind, type GameEvent, isLink, spawn, spread } from "./events";
import { type Question, RIGHT, type Turn } from "./rules";
import { type Action, INITIAL, reducer, type State } from "./state";

const [MIN, MAX] = EVENT_ROUNDS;
const link = (kind: EventKind, ...players: number[]): GameEvent => ({ kind, players, variant: 0, left: MIN });

/** Dice that start this event, for as few rounds as can be, about the first player, then the second. */
const dice = (kind: EventKind, { length = 0, how = 0 } = {}) => [
  0,
  (EVENT_KINDS.indexOf(kind) + 0.5) / EVENT_KINDS.length,
  length,
  how,
  0,
  0,
  0,
];
const random = () => [0, ...Array.from({ length: DICE - 1 }, () => Math.random())];
const draw = (change: Partial<Parameters<typeof spawn>[0]>) =>
  spawn({ dice: random(), settings: { on: true, kinds: EVENT_KINDS }, active: [], drunk: [0, 0, 0], rounds: 20, ...change });

test("twins drink together, a shield drinks instead, a mirror copies one way", () => {
  expect(spread([link("twins", 0, 1)], [3, 0, 0]).drinks).toEqual([3, 3, 0]);
  expect(spread([link("twins", 0, 1)], [2, 3, 0]).drinks).toEqual([5, 5, 0]);
  expect(spread([link("shield", 0, 1)], [0, 4, 0]).drinks).toEqual([4, 0, 0]);
  expect(spread([link("shield", 0, 1)], [4, 0, 0]).drinks).toEqual([4, 0, 0]);
  expect(spread([link("mirror", 0, 1)], [0, 2, 0]).drinks).toEqual([2, 2, 0]);
  expect(spread([link("mirror", 0, 1)], [2, 0, 0]).drinks).toEqual([2, 0, 0]);
});

test("links follow one another", () => {
  // 1 misses, their twin 0 drinks too, and so does 2, who copies 0.
  expect(spread([link("mirror", 2, 0), link("twins", 0, 1)], [0, 3, 0])).toEqual({
    drinks: [3, 3, 3],
    transfers: [
      { kind: "twins", from: 1, to: 0, n: 3 },
      { kind: "mirror", from: 0, to: 2, n: 3 },
    ],
  });
});

test("a spared player sets nothing off", () => {
  expect(spread([link("shield", 0, 1), link("twins", 1, 2)], [0, 3, 0])).toEqual({
    drinks: [3, 0, 0],
    transfers: [{ kind: "shield", from: 1, to: 0, n: 3 }],
  });
});

test("the same sips are never drunk twice by anyone", () => {
  for (const players of [[0, 1], [1, 0]])
    for (const own of [[3, 0, 0], [0, 3, 0]])
      expect(spread([link("twins", 0, 1), link("shield", ...players), link("mirror", 1, 0)], own).drinks.sort()).toEqual([0, 0, 3]);
});

test("an event starts only on a lucky roll, when chosen, one of a kind at a time", () => {
  expect(draw({ dice: undefined })).toBeNull();
  expect(draw({ dice: [EVENT_CHANCE, ...random().slice(1)] })).toBeNull();
  expect(draw({ settings: { on: false, kinds: EVENT_KINDS } })).toBeNull();
  expect(draw({ settings: { on: true, kinds: [] } })).toBeNull();
  const settings = { on: true, kinds: ["vous"] as const };
  expect(draw({ settings })?.kind).toBe("vous");
  expect(draw({ settings, active: [link("vous", 0)] })).toBeNull();
});

test("an event lasts 4 to 10 rounds, and never more than there are left", () => {
  expect(draw({ dice: dice("statue") })?.left).toBe(4);
  expect(draw({ dice: dice("statue", { length: 0.999 }) })?.left).toBe(10);
  expect(draw({ dice: dice("statue", { length: 0.999 }), rounds: 6 })?.left).toBe(6);
  expect(draw({ rounds: MIN - 1 })).toBeNull();
  for (let i = 0; i < 200; i++) {
    const { left } = draw({})!;
    expect(left >= MIN && left <= MAX).toBe(true);
  }
});

test("a link is between two players, and alone there are no events", () => {
  for (let i = 0; i < 300; i++) {
    const { kind, players } = draw({ drunk: [5, 0, 2, 9] })!;
    expect(new Set(players).size).toBe(isLink(kind) ? 2 : 1);
    expect(players.every((p) => p >= 0 && p < 4)).toBe(true);
    expect(draw({ drunk: [0] })).toBeNull();
  }
});

test("a link can join one who drank little to one who drank a lot", () => {
  expect(draw({ dice: dice("twins", { how: 0.5 }), drunk: [9, 0, 5, 1] })?.players).toEqual([1, 0]);
});

const card = (text: string): Question => ({ level: 1, category: "food", fr: { text, answer: "oui", wrong: ["non"] } });
const wrong: Action = { type: "answer", choice: 1 };
const play = (s: State, ...actions: Action[]) => actions.reduce(reducer, s);
const miss = (s: State) => play(s, wrong, { type: "reveal" }, { type: "next" });
/** A game of three where these dice are rolled before the second round, and nothing else starts. */
const start = (roll: number[], { on = true, game = "quiz" as "quiz" | "figure" } = {}) =>
  play(
    INITIAL,
    ...["Alice", "Bob", "Chloe"].map((name): Action => ({ type: "add", name })),
    { type: "events", events: { on } },
    {
      type: "start",
      turns: Array.from({ length: 12 }, (_, i): Turn => {
        const c = card(`Question ${i + 1}`);
        return i && game === "figure" ? { game, card: c } : { game: "quiz", card: c, choices: [RIGHT, 1] };
      }),
      dice: Array.from({ length: 12 }, (_, i) => (i === 1 ? roll : Array(DICE).fill(0.99))),
    },
  );

test("switched off, no event ever starts", () => {
  const s = miss(start(dice("twins"), { on: false }));
  expect(s.screen).toBe("play");
  expect(s.active).toEqual([]);
});

test("an event is told when it starts, not while it lasts, and when it ends", () => {
  let s = miss(start(dice("statue")));
  expect(s.screen).toBe("event");
  expect(announcement(s)).toMatchObject({ title: "Statue", full: true, about: [{ names: ["Alice"] }] });
  s = play(s, { type: "go" });
  for (let round = 1; round < MIN; round++) {
    s = miss(s);
    expect(s.screen).toBe("play");
    expect(s.active).toHaveLength(1);
  }
  s = miss(s);
  expect(s.screen).toBe("event");
  expect(s.active).toEqual([]);
  expect(announcement(s)).toMatchObject({ title: "Fin d'événement", full: false, about: [{ names: ["Alice"] }] });
  expect(play(s, { type: "go" }).screen).toBe("play");
});

test("a miss makes the twin drink too, said under the verdict", () => {
  const before = play(miss(start(dice("twins"))), { type: "go" });
  // Alice missed the first round; Bob, her twin, plays the second.
  expect(before.players.map((p) => p.drunk)).toEqual([5, 0, 0]);
  const s = play(before, wrong, { type: "reveal" });
  expect(s.screen).toBe("miss");
  expect(s.players.map((p) => p.drunk)).toEqual([10, 5, 0]);
  expect(s.transfers).toEqual([{ kind: "twins", from: 1, to: 0, n: 5 }]);
  expect(play(s, { type: "next" }).transfers).toEqual([]);
});

test("after a round without a verdict, the sips a link moved get their own screen", () => {
  const before = play(miss(start(dice("twins"), { game: "figure" })), { type: "go" });
  const s = play(before, { type: "losers", players: [1] });
  expect(s.screen).toBe("linked");
  expect(s.turn).toBe(1);
  expect(announcement(s).about).toEqual([{ names: ["Alice"], text: "Alice boit aussi 5 gorgées, comme Bob." }]);
  expect(mirror(s).phase).toBe("event");
  expect(play(s, { type: "next" })).toMatchObject({ screen: "play", turn: 2 });
  // Nothing moved: straight to the next round.
  expect(play(before, { type: "losers", players: [2] })).toMatchObject({ screen: "play", turn: 2 });
});

test("the big screen keeps the next question hidden while an event is told", () => {
  const s = miss(start(dice("statue")));
  expect(mirror(s)).toMatchObject({ phase: "event", title: "Statue" });
  expect(JSON.stringify(mirror(s))).not.toContain("Question 2");
  expect(mirror(play(s, { type: "go" }))).toMatchObject({ phase: "round", text: "Question 2" });
});
