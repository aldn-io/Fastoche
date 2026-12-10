import { expect, test } from "vitest";
import { loadQuestions } from "./questions";
import {
  isAdult,
  MAX_PLAYERS,
  CATEGORIES,
  EVERY,
  type Category,
  choose,
  COUNTS,
  countCards,
  deal,
  decks,
  type GameId,
  GAMES,
  isFigure,
  isOpen,
  LEVELS,
  MODES,
  type ModeId,
  playableCount,
  type Question,
  RIGHT,
} from "./rules";
import { type Action, currentTurn, INITIAL, opener, reducer, rivals, stake, type State } from "./state";
import { THEMES } from "./themes";

const QUESTIONS = await loadQuestions();

const play = (s: State, ...actions: Action[]) => actions.reduce(reducer, s);
const quiz = (cards: readonly Question[]) => [{ game: "quiz" as const, cards }];
const all = (...games: GameId[]) => decks(games, QUESTIONS, THEMES, LEVELS, EVERY);
const start = (mode: ModeId, names = ["Alice", "Bob", "Chloe"], game: GameId = "quiz") =>
  play(
    INITIAL,
    ...names.map((name): Action => ({ type: "add", name })),
    { type: "mode", mode },
    { type: "start", turns: deal(all(game), 10) },
  );
const right: Action = { type: "answer", choice: RIGHT };
const wrong: Action = { type: "answer", choice: 1 };

test("the two modes' scales", () => {
  expect(LEVELS.map(MODES.easy.sips)).toEqual([5, 4, 3, 2, 1]);
  expect(LEVELS.map(MODES.hard.sips)).toEqual([1, 2, 3, 4, 5]);
});

test("a game has as many questions from each level, unseen ones first", () => {
  // As in a game, the quiz deals no pictures: those are the picture game's.
  const plain = QUESTIONS.filter((q) => !q.image && !q.images && !q.adult);
  const first = deal(quiz(plain), 30).map((t) => t.card);
  for (const level of LEVELS) expect(first.filter((q) => q.level === level)).toHaveLength(6);
  const second = deal(quiz(plain), 30, new Set(first)).map((t) => t.card);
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
    // Without the adult questions, as by default: a game deals only one in four of them.
    const pool = choose(QUESTIONS.filter((q) => !q.adult), levels, CATEGORIES);
    const count = playableCount(pool.length, 50);
    expect(count).toBeGreaterThanOrEqual(10);
    const asked = deal(quiz(pool), count).map((t) => t.card);
    expect(new Set(asked).size).toBe(count);
    expect(LEVELS.filter((l) => asked.some((q) => q.level === l))).toEqual(levels);
  }
});

test("every category has questions, and a small one gives a short game", () => {
  for (const c of CATEGORIES) {
    const pool = choose(QUESTIONS, LEVELS, [c]);
    expect(pool.length, c).toBeGreaterThan(0);
    const turns = deal(quiz(pool), playableCount(pool.length, 50));
    expect(turns.every((t) => t.game === "quiz" && t.card.category === c)).toBe(true);
  }
  expect([3, 10, 24, 80].map((n) => playableCount(n, 50))).toEqual([3, 10, 20, 50]);
});

test("with no question left, the game does not start", () => {
  expect(play(INITIAL, { type: "start", turns: deal(quiz([]), playableCount(0, 20)) })).toBe(INITIAL);
});

test("a miss drinks the stake, once even on a double tap", () => {
  const s = start("easy");
  const after = play(s, wrong, wrong, { type: "reveal" }, { type: "reveal" });
  expect(after.screen).toBe("miss");
  expect(after.players[0]).toMatchObject({ drunk: stake(s), asked: 1, right: 0 });
  const next = play(after, { type: "next" }, { type: "next" });
  expect(next).toMatchObject({ screen: "play", turn: 1, picked: null });
});

test("a right answer hands nothing out in easy mode", () => {
  const s = start("easy");
  const after = play(s, right, { type: "reveal" });
  expect(after.screen).toBe("win");
  expect(after.players.map((p) => p.drunk)).toEqual([0, 0, 0]);
});

test("a right answer hands out exactly the stake in hard mode, never to oneself", () => {
  const s = start("hard");
  const giving = play(s, right, { type: "reveal" });
  const n = stake(s);
  expect(giving.screen).toBe("give");
  expect(play(giving, { type: "give", given: [0, n - 1, 0] })).toBe(giving);
  expect(play(giving, { type: "give", given: [n, 0, 0] })).toBe(giving);
  const after = play(giving, { type: "give", given: [0, n, 0] });
  expect(after).toMatchObject({ screen: "play", turn: 1 });
  expect(after.players.map((p) => [p.drunk, p.given])).toEqual([[0, n], [n, 0], [0, 0]]);
});

test("the game ends after the last question", () => {
  let s = start("easy");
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

test("the games switched on share the rounds, and no card comes up twice", () => {
  const turns = deal(all(...GAMES), 10 * GAMES.length);
  for (const game of GAMES) expect(turns.filter((t) => t.game === game)).toHaveLength(10);
  expect(new Set(turns.map((t) => t.card)).size).toBe(10 * GAMES.length);
});

test("every game alone is enough for the longest game, and mixes can use all their cards", () => {
  for (const game of GAMES) expect(deal(all(game), 50), game).toHaveLength(50);
  const themed = all("seconds", "potato", "bid");
  expect(countCards(themed)).toBe(THEMES.length);
  expect(deal(themed, 1000)).toHaveLength(THEMES.length);
  expect(deal(all("quiz", "picture", "common", "figure"), 50_000)).toHaveLength(QUESTIONS.filter((q) => !q.adult).length);
});

test("a game always stays on", () => {
  const toggle = (game: GameId): Action => ({ type: "game", game });
  expect(play(INITIAL, toggle("quiz"))).toBe(INITIAL);
  expect(play(INITIAL, toggle("seconds")).games).toEqual(["quiz", "seconds"]);
  expect(play(INITIAL, toggle("seconds"), toggle("quiz")).games).toEqual(["seconds"]);
});

test("a figure to guess is a number, and not one everybody knows", () => {
  const figures = QUESTIONS.filter(isFigure);
  for (const q of figures) {
    expect(q.fr.answer).toMatch(/^\d/);
    expect(q.fr.text).not.toMatch(/de ces|parmi/);
    expect(q.study !== undefined || /^\d{3,4}$/.test(q.fr.answer), q.fr.text).toBe(true);
  }
});

test("the losers of a round drink the stake, once, and the next round comes", () => {
  for (const game of ["potato", "figure"] as const) {
    const s = start("easy", undefined, game);
    const n = stake(s);
    expect(play(s, { type: "losers", players: [] })).toBe(s);
    const after = play(s, { type: "losers", players: [0, 2] });
    expect(after).toMatchObject({ screen: "play", turn: 1, player: game === "potato" ? 1 : 0 });
    expect(after.players.map((p) => p.drunk)).toEqual([n, 0, n]);
  }
  const quizzed = start("easy");
  expect(play(quizzed, { type: "losers", players: [0] })).toBe(quizzed);
});

test("the highest bidder plays, and hands out what they win even in easy mode", () => {
  const s = play(start("easy", undefined, "bid"), { type: "bidder", player: 2 });
  const n = stake(s);
  expect(play(s, wrong, { type: "reveal" }).players.map((p) => p.drunk)).toEqual([0, 0, n]);
  const giving = play(s, right, { type: "reveal" });
  expect(giving.screen).toBe("give");
  const after = play(giving, { type: "give", given: [n, 0, 0] });
  expect(after).toMatchObject({ turn: 1, player: 0 });
  expect(after.players.map((p) => [p.drunk, p.given])).toEqual([[n, 0], [0, 0], [0, n]]);
  expect(currentTurn(after).game).toBe("bid");
});

test("the bidding opens with whoever plays next, one seat on for each bidding in a row", () => {
  const [quizzed] = deal(all("quiz"), 1);
  const [bid] = deal(all("bid"), 1);
  const s = start("easy");
  const turns = [quizzed, bid, bid, bid, bid, quizzed, bid];
  const bids = [1, 2, 3, 4, 6].map((at) => opener({ turns, players: s.players }, at));
  expect(bids).toEqual([1, 2, 0, 1, 2]);
});

test("a game starts in the language of the settings", () => {
  const s = play(start("easy"), { type: "start", turns: deal(all("quiz"), 10), lang: "en" });
  expect(s.lang).toBe("en");
  expect(play(s, { type: "stop" }, { type: "edit" }).screen).toBe("setup");
});

test("a round for everyone takes nobody's turn", () => {
  const [quizzed] = deal(all("quiz"), 1);
  const [figure] = deal(all("figure"), 1);
  const turns = [quizzed, figure, quizzed];
  const s = play(start("easy"), { type: "start", turns }, right, { type: "reveal" }, { type: "next" });
  expect(play(s, { type: "losers", players: [0] })).toMatchObject({ turn: 2, player: 1 });
});

test("the first to answer hands out the stake, even in easy mode, and nobody drinks without a winner", () => {
  const s = start("easy", undefined, "first");
  const n = stake(s);
  expect(play(s, { type: "first", player: null })).toMatchObject({ screen: "play", turn: 1, player: 0 });
  const [winner, other] = rivals(s, 0);
  const giving = play(s, { type: "first", player: winner });
  expect(giving).toMatchObject({ screen: "give", player: winner });
  const given = s.players.map((_, i) => (i === other ? n : 0));
  const after = play(giving, { type: "give", given });
  expect(after).toMatchObject({ screen: "play", turn: 1, player: 0, picked: null });
  expect(after.players.map((p) => p.drunk)).toEqual(given);
  expect(after.players[winner].given).toBe(n);
});

test("two to seven players race, everyone as often, with one left to read", () => {
  for (const size of [3, 4, 5, 8, 16]) {
    const s = start("easy", Array.from({ length: size }, (_, i) => `J${i}`), "first");
    const races = s.players.map(() => 0);
    s.turns.forEach((_, turn) => {
      const drawn = rivals(s, turn);
      expect(new Set(drawn).size).toBe(drawn.length);
      expect(drawn.length).toBeGreaterThanOrEqual(2);
      expect(drawn.length).toBeLessThanOrEqual(Math.min(7, size - 1));
      for (const i of drawn) races[i]++;
    });
    expect(Math.max(...races) - Math.min(...races)).toBeLessThanOrEqual(1);
    const out = s.players.findIndex((_, i) => !rivals(s, 0).includes(i));
    expect(play(s, { type: "first", player: out })).toBe(s);
  }
  expect(countCards(decks(["first"], QUESTIONS, THEMES, LEVELS, CATEGORIES, 2))).toBe(0);
});

test("whoever has just played reads the next race", () => {
  const turns = deal(all("quiz", "first"), 2).toSorted((a) => (a.game === "quiz" ? -1 : 1));
  expect(rivals(play(start("easy"), { type: "start", turns }), 1).toSorted()).toEqual([1, 2]);
});

test("a question to race on makes sense without its choices", () => {
  const open = QUESTIONS.filter(isOpen);
  expect(open.length).toBeGreaterThan(300);
  for (const q of open) expect(q.fr.text).not.toMatch(/ ces |parmi|lequel|laquelle|vrai ou faux|-t-il/i);
});

test("the categories chosen share a game evenly, however small they are and whatever was seen", () => {
  const spread = (turns: ReturnType<typeof deal>, categories: readonly Category[]) => {
    const counts = categories.map((c) => turns.filter((t) => "category" in t.card && t.card.category === c).length);
    return Math.max(...counts) - Math.min(...counts);
  };
  const two: Category[] = ["society", "science"];
  const seen = new Set(QUESTIONS.filter((q) => q.category === "society"));
  for (const old of [new Set<Question>(), seen])
    expect(spread(deal(quiz(choose(QUESTIONS.filter((q) => !q.adult), LEVELS, two)), 30, old), two)).toBe(0);
  for (const count of COUNTS) {
    expect(spread(deal(all("quiz"), count), CATEGORIES)).toBeLessThan(2);
    const three: Category[] = ["arts", "science", "sport"];
    const both = decks(["quiz", "first"], QUESTIONS, THEMES, LEVELS, three);
    expect(spread(deal(both, count), three)).toBeLessThan(2);
  }
});

test("alone, only the games one can play alone deal, and nothing is handed out", () => {
  const alone = decks(GAMES, QUESTIONS, THEMES, LEVELS, EVERY, 1);
  expect(alone.filter((d) => d.cards.length).map((d) => d.game)).toEqual(["quiz", "picture", "common"]);
  const s = play(
    INITIAL,
    { type: "add", name: "Alice" },
    { type: "mode", mode: "hard" },
    { type: "start", turns: deal(alone.slice(0, 1), 10) },
  );
  // In hard mode, a right answer hands sips out, but there is nobody to hand them to.
  expect(play(s, right, { type: "reveal" }).screen).toBe("win");
});

test("a race needs three players", () => {
  const first = (n: number) => decks(["first"], QUESTIONS, THEMES, LEVELS, EVERY, n)[0].cards.length;
  expect(first(2)).toBe(0);
  expect(first(3)).toBeGreaterThan(0);
});

test("adult cards are never dealt unless asked, and then one round in four", () => {
  expect(QUESTIONS.some(isAdult)).toBe(true);
  const plain = deal(decks(["picture", "common"], QUESTIONS, THEMES, LEVELS, EVERY), 50);
  expect(plain.filter((t) => isAdult(t.card))).toHaveLength(0);
  const asked = deal(decks(["picture", "common"], QUESTIONS, THEMES, LEVELS, EVERY, MAX_PLAYERS, true), 40);
  expect(asked).toHaveLength(40);
  expect(asked.filter((t) => isAdult(t.card))).toHaveLength(10);
  const quiz = deal(decks(["quiz"], QUESTIONS, THEMES, LEVELS, EVERY, MAX_PLAYERS, true), 20);
  expect(quiz.filter((t) => isAdult(t.card))).toHaveLength(5);
  // Without adult cards in the games chosen, nothing changes.
  expect(deal(decks(["potato"], QUESTIONS, THEMES, LEVELS, EVERY, MAX_PLAYERS, true), 10)).toHaveLength(10);
});

test("games can be set all at once, never to none", () => {
  const s = play(start("easy"), { type: "games", games: ["bid", "quiz"] });
  expect(s.games).toEqual(["quiz", "bid"]);
  expect(play(s, { type: "games", games: [] }).games).toEqual(["quiz", "bid"]);
});
