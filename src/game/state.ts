import type { Lang } from "./copy";
import { CATEGORIES, type Category, type Choice, type Level, LEVELS, MAX_PLAYERS, MODES, type ModeId, type Question, RIGHT, type Turn } from "./rules";

export interface Player {
  name: string;
  drunk: number;
  given: number;
  right: number;
  asked: number;
}

export type Screen = "setup" | "question" | "miss" | "win" | "give" | "end";

export interface State {
  screen: Screen;
  lang: Lang;
  names: readonly string[];
  mode: ModeId;
  /** The levels played: at least one. */
  levels: readonly Level[];
  categories: readonly Category[];
  count: number;
  players: readonly Player[];
  turns: readonly Turn[];
  turn: number;
  /** The answer given to the current question, or null while it is open. */
  picked: Choice | null;
  /** Asked in earlier games since the page was opened. */
  seen: ReadonlySet<Question>;
}

export type Action =
  | { type: "restore"; names: readonly string[] }
  | { type: "add"; name: string }
  | { type: "remove"; name: string }
  | { type: "mode"; mode: ModeId }
  | { type: "level"; level: Level }
  | { type: "categories"; categories: readonly Category[] }
  | { type: "count"; count: number }
  | { type: "start"; turns: readonly Turn[] }
  | { type: "answer"; choice: Choice }
  | { type: "lang"; lang: Lang }
  | { type: "reveal" }
  | { type: "next" }
  | { type: "give"; given: readonly number[] }
  | { type: "stop" }
  | { type: "edit" };

export const INITIAL: State = {
  screen: "setup",
  lang: "fr",
  names: [],
  mode: "fastoche",
  levels: LEVELS,
  categories: CATEGORIES,
  count: 20,
  players: [],
  turns: [],
  turn: 0,
  picked: null,
  seen: new Set(),
};

export const currentQuestion = (s: State) => s.turns[s.turn].question;
export const currentIndex = (s: State) => s.turn % s.players.length;
export const currentPlayer = (s: State) => s.players[currentIndex(s)];
export const stake = (s: State) => MODES[s.mode].sips(currentQuestion(s).level);
export const isRight = (s: State) => s.picked === RIGHT;

export function canAdd(names: readonly string[], name: string) {
  return (
    name !== "" &&
    names.length < MAX_PLAYERS &&
    !names.some((n) => n.toLowerCase() === name.toLowerCase())
  );
}

function finish(s: State): State {
  const asked = s.turns.slice(0, s.turn + 1).map((t) => t.question);
  return { ...s, screen: "end", seen: new Set([...s.seen, ...asked]) };
}

function advance(s: State): State {
  if (s.turn + 1 >= s.turns.length) return finish(s);
  return { ...s, screen: "question", turn: s.turn + 1, picked: null };
}

/** The whole game. An action that does not fit the current screen (a double tap) changes nothing. */
export function reducer(s: State, action: Action): State {
  switch (action.type) {
    case "restore":
      return { ...s, names: action.names.slice(0, MAX_PLAYERS) };
    case "add":
      return canAdd(s.names, action.name) ? { ...s, names: [...s.names, action.name] } : s;
    case "remove":
      return { ...s, names: s.names.filter((n) => n !== action.name) };
    case "mode":
      return { ...s, mode: action.mode };
    case "level": {
      const levels = LEVELS.filter((l) => s.levels.includes(l) !== (l === action.level));
      return levels.length ? { ...s, levels } : s;
    }
    case "categories":
      return { ...s, categories: action.categories };
    case "count":
      return { ...s, count: action.count };
    case "start":
      if (!action.turns.length) return s;
      return {
        ...s,
        screen: "question",
        players: s.names.map((name) => ({ name, drunk: 0, given: 0, right: 0, asked: 0 })),
        turns: action.turns,
        turn: 0,
        picked: null,
      };
    case "answer": {
      if (s.screen !== "question" || s.picked !== null) return s;
      const right = action.choice === RIGHT;
      const me = currentIndex(s);
      const players = s.players.map((p, i) =>
        i !== me
          ? p
          : {
              ...p,
              asked: p.asked + 1,
              right: p.right + (right ? 1 : 0),
              drunk: p.drunk + (right ? 0 : stake(s)),
            },
      );
      return { ...s, players, picked: action.choice };
    }
    case "lang":
      return { ...s, lang: action.lang };
    case "reveal":
      if (s.screen !== "question" || s.picked === null) return s;
      if (!isRight(s)) return { ...s, screen: "miss" };
      return { ...s, screen: MODES[s.mode].gives ? "give" : "win" };
    case "next":
      return s.screen === "miss" || s.screen === "win" ? advance(s) : s;
    case "give": {
      const total = action.given.reduce((a, b) => a + b, 0);
      const me = currentIndex(s);
      if (s.screen !== "give" || total !== stake(s) || action.given[me]) return s;
      const players = s.players.map((p, i) => ({
        ...p,
        drunk: p.drunk + action.given[i],
        given: p.given + (i === me ? total : 0),
      }));
      return advance({ ...s, players });
    }
    case "stop":
      return s.screen === "question" && s.picked === null ? finish(s) : s;
    case "edit":
      // The home screen is in French only.
      return { ...s, screen: "setup", lang: "fr" };
  }
}
