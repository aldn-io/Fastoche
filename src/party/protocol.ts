import type { Announcement } from "@/game/announce";
import type { Credited, GameId, Picture } from "@/game/rules";
import type { Lang } from "@/i18n";

/**
 * A room: a game on a computer screen that every player answers from their own phone.
 * The computer runs the game; the server only passes messages between it and the phones.
 */

/** Four letters, none that reads like a figure: I and O are left out. */
export const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE = /^[A-HJ-NP-Z]{4}$/;
/** A phone's own id, made up by the phone and kept for the game. */
export const ID = /^[a-z0-9]{8,32}$/;
export const NAME_LENGTH = 20;
export const MAX_GUESTS = 24;

export interface Guest {
  id: string;
  name: string;
  /** Whether the phone is connected right now. */
  online: boolean;
}

/** One player's round, once the answers are in. */
export interface Result {
  /** The answer picked, as shown on the phones; null without an answer. */
  pick: number | null;
  right: boolean;
  /** Sips to drink: for a wrong answer, and again for the last one. */
  drink: number;
  first?: true;
  last?: true;
}

/** What the phones show, in the room's language: the computer sends it whole whenever it changes. */
export type View = { lang: Lang } & (
  | { phase: "lobby" }
  | {
      phase: "question";
      /** The round, from 1: an answer names it, so that a late one is not taken for the next. */
      n: number;
      total: number;
      level: number;
      text: string;
      choices: readonly string[];
      /** Milliseconds left when it was sent. */
      left: number;
      /** Who answered already. */
      answered: readonly string[];
      /** Who plays this round: the ones connected when it started. */
      playing: readonly string[];
    }
  | {
      phase: "reveal";
      n: number;
      total: number;
      level: number;
      text: string;
      choices: readonly string[];
      right: number;
      sips: number;
      results: Readonly<Record<string, Result>>;
      /** Who hands out the sips: the first right answer. */
      giver: string | null;
      /** Once handed out: how many to whom. */
      given: Readonly<Record<string, number>> | null;
      /** The names of the ones playing, for the giver to choose from. */
      names: Readonly<Record<string, string>>;
      /** Where the question comes from, shown under the answer. */
      credit: Credited;
      /** The choices, as a sentence says them. */
      said: readonly string[];
      /** Who tapped next: once everyone playing has, the next question comes. */
      ready: readonly string[];
    }
  | {
      phase: "end";
      totals: Readonly<Record<string, Totals>>;
      names: Readonly<Record<string, string>>;
    }
);

export interface Totals {
  drunk: number;
  given: number;
}

/**
 * With one phone and the screen: what the phone running the game shows, for the big screen to show
 * too, in the phone's language.
 */
export type Mirror = { lang: Lang } & (
  | { phase: "idle"; players: readonly string[] }
  | {
      phase: "round";
      /** The game's name. */
      game: string;
      /** Which game, for its icon. */
      kind: GameId;
      /** For a game without answers to pick: who plays, and its rule, as the phone announces it. */
      say: string | null;
      rule: string | null;
      /** Seconds or bid: the clock running, seconds left of how many. */
      clock: { left: number; total: number } | null;
      /** Who's first: who races. */
      racing: readonly string[] | null;
      /** Hot potato: it blew up. */
      boom: boolean;
      /** Sips being handed out right now, by whom, how many are left, and to whom. */
      giving: { who: string; left: number; to: readonly { name: string; n: number }[] } | null;
      /** Whose turn it is, when it is someone's. */
      who: string | null;
      level: number;
      category: string | null;
      text: string;
      /** The answers, in the order the phone shows them. */
      choices: readonly string[] | null;
      image: Picture | null;
      images: readonly Picture[] | null;
      sips: number;
      /** Once answered: the answer picked, and the right one. */
      picked: number | null;
      right: number | null;
      /** Once played, the answer of a question without choices. */
      answer: string | null;
      /** The sips that events moved in this round. */
      moves: readonly string[];
    }
  /** Outside the rounds: what the phone announces of the events. */
  | ({ phase: "event" } & Announcement)
  | {
      phase: "end";
      players: readonly { name: string; drunk: number; given: number; right: number; asked: number }[];
      /** Whether the game handed sips out: the column shows then, as on the phone. */
      given: boolean;
    }
);

/** From a phone to the computer. */
export type Says =
  | { type: "answer"; n: number; pick: number }
  | { type: "give"; n: number; to: Readonly<Record<string, number>> }
  /** Seen the answer: on to the next question once everyone has. */
  | { type: "next"; n: number }
  | { type: "mirror"; mirror: Mirror };

/** From the server to the computer. */
export type Event =
  | { type: "guests"; guests: readonly Guest[] }
  /** `at`: when the server got it, the one clock every answer is timed by. */
  | { type: "says"; id: string; at: number; says: Says };

/** How often the server says it is there on an open stream: a phone that hears nothing for long reconnects. */
export const BEAT = 15_000;
