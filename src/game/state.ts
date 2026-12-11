import type { Lang } from "@/i18n";
import { EVENT_KINDS, type EventSettings, type GameEvent, spawn, spread, type Transfer } from "./events";
import {
  type Card,
  type Category,
  type Choice,
  EVERY,
  type GameId,
  GAMES,
  isShared,
  type Level,
  LEVELS,
  MAX_PLAYERS,
  MAX_RIVALS,
  MODES,
  type ModeId,
  RIGHT,
  type Turn,
} from "./rules";

export interface Player {
  name: string;
  drunk: number;
  given: number;
  right: number;
  asked: number;
}

/**
 * "event": between two rounds, the events that start and end. "linked": after a round that shows no
 * verdict, the sips that events moved.
 */
export type Screen = "setup" | "event" | "play" | "miss" | "win" | "give" | "linked" | "end";

export interface State {
  screen: Screen;
  lang: Lang;
  names: readonly string[];
  mode: ModeId;
  /** What the rounds can be: at least one. */
  games: readonly GameId[];
  /** The levels played: at least one. */
  levels: readonly Level[];
  categories: readonly Category[];
  /** Adult rounds: one in four when on. Off at first. */
  adult: boolean;
  /** The passive events that can start between rounds, now and then. Off at first. */
  events: EventSettings;
  count: number;
  players: readonly Player[];
  turns: readonly Turn[];
  turn: number;
  /** Who plays this round: each in turn, or whoever won the bidding or the race. In a shared round, who is next. */
  player: number;
  /** The answer given in the current round, or null while it is open. A dare has only two: RIGHT and 1. */
  picked: Choice | null;
  /** Played in earlier games since the page was opened. */
  seen: ReadonlySet<Card>;
  /** Random numbers for each round, to decide which event starts before it (events.ts). */
  dice: readonly (readonly number[])[];
  /** The events going on, this round included. */
  active: readonly GameEvent[];
  /** The ones that started just before this round, and the ones that just ended: told on the event screen. */
  news: readonly GameEvent[];
  over: readonly GameEvent[];
  /** The sips that events moved in this round, from one player to another. */
  transfers: readonly Transfer[];
}

export type Action =
  | { type: "restore"; names: readonly string[] }
  | { type: "add"; name: string }
  | { type: "remove"; name: string }
  | { type: "mode"; mode: ModeId }
  | { type: "game"; game: GameId }
  | { type: "games"; games: readonly GameId[] }
  | { type: "level"; level: Level }
  | { type: "categories"; categories: readonly Category[] }
  | { type: "adult"; adult: boolean }
  | { type: "events"; events: Partial<EventSettings> }
  /** Past the announcement of events: on to the round. */
  | { type: "go" }
  | { type: "count"; count: number }
  /** In the language chosen in the settings, when one is given. */
  | { type: "start"; turns: readonly Turn[]; lang?: Lang; dice?: readonly (readonly number[])[] }
  | { type: "answer"; choice: Choice }
  | { type: "bidder"; player: number }
  | { type: "losers"; players: readonly number[] }
  /** Who was first to say the answer; null when nobody was. */
  | { type: "first"; player: number | null }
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
  mode: "easy",
  games: ["quiz"],
  levels: LEVELS,
  categories: EVERY,
  adult: false,
  events: { on: false, kinds: EVENT_KINDS },
  count: 20,
  players: [],
  turns: [],
  turn: 0,
  player: 0,
  picked: null,
  seen: new Set(),
  dice: [],
  active: [],
  news: [],
  over: [],
  transfers: [],
};

export const currentTurn = (s: State) => s.turns[s.turn];
export const currentPlayer = (s: State) => s.players[s.player];

/** Whether a game handed sips out: its mode does, or someone did anyway. */
export const handedOut = (s: Pick<State, "mode" | "players">) => MODES[s.mode].gives || s.players.some((p) => p.given);
export const stake = (s: State) => MODES[s.mode].sips(currentTurn(s).card.level);
/**
 * Whether succeeding hands sips out. A bid always does: nobody would raise for nothing. A race too.
 * Alone, there is nobody to hand them to.
 */
export const gives = (s: State) =>
  s.players.length > 1 && (MODES[s.mode].gives || ["bid", "first"].includes(currentTurn(s).game));
export const isRight = (s: State) => s.picked === RIGHT;

export function canAdd(names: readonly string[], name: string) {
  return (
    name !== "" &&
    names.length < MAX_PLAYERS &&
    !names.some((n) => n.toLowerCase() === name.toLowerCase())
  );
}

/** Whose turn it is at a round. The shared ones before it took nobody's turn. */
export const playerAt = ({ turns, players }: Pick<State, "turns" | "players">, turn: number) =>
  turns.slice(0, turn).filter((t) => !isShared(t)).length % players.length;

/**
 * Who opens the bidding at a round of the bid; the others raise in turn, around the circle. Whoever
 * would play next, moved one seat on for each bidding just before, so that bids in a row change hands.
 */
export function opener({ turns, players }: Pick<State, "turns" | "players">, turn: number) {
  let before = 0;
  while (before < turn && turns[turn - 1 - before].game === "bid") before++;
  return (playerAt({ turns, players }, turn) + before) % players.length;
}

/**
 * Who races at a round of who's first: drawn among those who have raced the least so far, and
 * not whoever has just played, who still holds the phone and can read.
 */
export function rivals({ turns, players }: Pick<State, "turns" | "players">, turn: number) {
  const races = players.map(() => 0);
  const most = Math.min(MAX_RIVALS, players.length - 1);
  let drawn: readonly number[] = [];
  for (const [at, t] of turns.slice(0, turn + 1).entries()) {
    if (t.game !== "first") continue;
    const holder = at && !isShared(turns[at - 1]) ? playerAt({ turns, players }, at - 1) : -1;
    drawn = t.order
      .filter((i) => i < players.length && i !== holder)
      .sort((a, b) => races[a] - races[b])
      .slice(0, 2 + Math.floor(t.crowd * (most - 1)));
    for (const i of drawn) races[i]++;
  }
  return drawn;
}

function finish(s: State): State {
  const asked = s.turns.slice(0, s.turn + 1).map((t) => t.card);
  return { ...s, screen: "end", seen: new Set([...s.seen, ...asked]) };
}

/**
 * Sips drunk on their own, by seat, once the events have done their part: those that link players
 * make others drink too, or instead.
 */
function drink(s: State, own: readonly number[]): State {
  const { drinks, transfers } = spread(s.active, own);
  return {
    ...s,
    players: s.players.map((p, i) => ({ ...p, drunk: p.drunk + drinks[i] })),
    transfers,
  };
}

/** The next round; before it, the events that end and the one that may start, told on their own screen. */
function advance(s: State): State {
  if (s.turn + 1 >= s.turns.length) return finish(s);
  const turn = s.turn + 1;
  const ticked = s.active.map((e) => ({ ...e, left: e.left - 1 }));
  const over = ticked.filter((e) => e.left <= 0);
  const kept = ticked.filter((e) => e.left > 0);
  const born = spawn({
    dice: s.dice[turn],
    settings: s.events,
    // Not one that just ended either: its end and its start would contradict each other.
    active: ticked,
    drunk: s.players.map((p) => p.drunk),
    rounds: s.turns.length - turn,
  });
  const news = born ? [born] : [];
  return {
    ...s,
    screen: news.length || over.length ? "event" : "play",
    turn,
    player: playerAt(s, turn),
    picked: null,
    active: [...kept, ...news],
    news,
    over,
    transfers: [],
  };
}

/** On from a round that shows no verdict: first, the sips that events moved, if any. */
const moveOn = (s: State): State => (s.transfers.length ? { ...s, screen: "linked" } : advance(s));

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
    case "game": {
      const games = GAMES.filter((g) => s.games.includes(g) !== (g === action.game));
      return games.length ? { ...s, games } : s;
    }
    case "games": {
      const games = GAMES.filter((g) => action.games.includes(g));
      return games.length ? { ...s, games } : s;
    }
    case "level": {
      const levels = LEVELS.filter((l) => s.levels.includes(l) !== (l === action.level));
      return levels.length ? { ...s, levels } : s;
    }
    case "categories":
      return { ...s, categories: action.categories };
    case "adult":
      return { ...s, adult: action.adult };
    case "events":
      return { ...s, events: { ...s.events, ...action.events } };
    case "go":
      return s.screen === "event" ? { ...s, screen: "play" } : s;
    case "count":
      return { ...s, count: action.count };
    case "start":
      if (!action.turns.length) return s;
      return {
        ...s,
        screen: "play",
        lang: action.lang ?? s.lang,
        players: s.names.map((name) => ({ name, drunk: 0, given: 0, right: 0, asked: 0 })),
        turns: action.turns,
        turn: 0,
        player: 0,
        picked: null,
        dice: action.dice ?? [],
        active: [],
        news: [],
        over: [],
        transfers: [],
      };
    case "answer": {
      if (s.screen !== "play" || s.picked !== null) return s;
      const right = action.choice === RIGHT;
      const players = s.players.map((p, i) =>
        i !== s.player ? p : { ...p, asked: p.asked + 1, right: p.right + (right ? 1 : 0) },
      );
      const own = s.players.map((_, i) => (i === s.player && !right ? stake(s) : 0));
      return { ...drink({ ...s, players }, own), picked: action.choice };
    }
    case "bidder":
      if (s.screen !== "play" || s.picked !== null || currentTurn(s).game !== "bid") return s;
      return { ...s, player: action.player };
    case "losers": {
      const { game } = currentTurn(s) ?? {};
      if (s.screen !== "play" || !action.players.length) return s;
      if (game !== "potato" && game !== "figure") return s;
      return moveOn(drink(s, s.players.map((_, i) => (action.players.includes(i) ? stake(s) : 0))));
    }
    case "first": {
      const { player } = action;
      if (s.screen !== "play" || currentTurn(s).game !== "first") return s;
      if (player === null) return advance(s);
      return rivals(s, s.turn).includes(player) ? { ...s, screen: "give", player, picked: RIGHT } : s;
    }
    case "lang":
      return { ...s, lang: action.lang };
    case "reveal":
      if (s.screen !== "play" || s.picked === null) return s;
      if (!isRight(s)) return { ...s, screen: "miss" };
      return { ...s, screen: gives(s) ? "give" : "win" };
    case "next":
      return ["miss", "win", "linked"].includes(s.screen) ? advance(s) : s;
    case "give": {
      const total = action.given.reduce((a, b) => a + b, 0);
      const me = s.player;
      if (s.screen !== "give" || total !== stake(s) || action.given[me]) return s;
      const handed = drink(s, action.given);
      return moveOn({
        ...handed,
        players: handed.players.map((p, i) => ({ ...p, given: p.given + (i === me ? total : 0) })),
      });
    }
    case "stop":
      return s.screen === "event" || s.screen === "linked" || (s.screen === "play" && s.picked === null)
        ? finish(s)
        : s;
    case "edit":
      return { ...s, screen: "setup" };
  }
}
