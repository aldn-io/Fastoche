/**
 * Passive events: now and then, between two questions, something starts that lasts a few rounds
 * and that the players keep up on their own. The game draws them, says when they start and end, and
 * counts the sips that the links between players move.
 */

import { LEVEL } from "./rules";

export const EVENT_KINDS = [
  "twins",
  "shield",
  "mirror",
  "endWord",
  "forbidden",
  "vous",
  "title",
  "statue",
  "toast",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

/** The colour of the drink behind each: the links, what one says, what one does. */
export const EVENT_COLOR: Record<EventKind, string> = {
  twins: LEVEL[4].color,
  shield: LEVEL[4].color,
  mirror: LEVEL[4].color,
  endWord: LEVEL[1].color,
  forbidden: LEVEL[1].color,
  vous: LEVEL[1].color,
  title: LEVEL[1].color,
  statue: LEVEL[3].color,
  toast: LEVEL[3].color,
};

/** The chance that an event starts between two questions. */
export const EVENT_CHANCE = 0.25;
/** How many rounds one lasts, at least and at most. None starts with fewer left to play. */
export const EVENT_ROUNDS = [4, 10] as const;
/** Random numbers drawn for each round: see `spawn`. */
export const DICE = 7;

/** The kinds that link two players' sips: the others concern one player. */
const LINKS = ["twins", "shield", "mirror"] as const;
export type LinkKind = (typeof LINKS)[number];
export const isLink = (kind: EventKind): kind is LinkKind => (LINKS as readonly EventKind[]).includes(kind);

/** What the players chose: events are switched on like a game, then sorted like the categories. */
export interface EventSettings {
  on: boolean;
  kinds: readonly EventKind[];
}
/** How many players events need: most take someone else. */
export const EVENT_NEEDS = 2;

export interface GameEvent {
  kind: EventKind;
  /**
   * Who it is about, by seat: one player, or two for a link. Twins: both, in any order; shield: who
   * drinks, then who is spared; mirror: who copies, then who is copied.
   */
  players: readonly number[];
  /** Picks the word or the title in the language's list; any whole number. */
  variant: number;
  /** Rounds still to go, this one included. */
  left: number;
}

/** Sips that a link moved: `to` drinks `n` as well as `from` or, for a shield, instead. */
export interface Transfer {
  kind: LinkKind;
  from: number;
  to: number;
  n: number;
}

/** The names an event is about, in the order it reads them: `a`, then `b` for a pair. */
export const eventNames = (e: GameEvent, names: readonly string[]) =>
  [names[e.players[0]], isLink(e.kind) ? names[e.players[1]] : ""] as const;

/** Fresh random numbers for every round of a game. */
export const rollDice = (rounds: number): number[][] =>
  Array.from({ length: rounds }, () => Array.from({ length: DICE }, () => Math.random()));

/**
 * The event that starts before a round, if one does. One of a kind at a time. Half the links are
 * drawn at random; the others join someone who drank little to someone who drank a lot.
 */
export function spawn({
  dice,
  settings,
  active,
  drunk,
  rounds,
}: {
  /** Seven numbers from 0 to 1; without them, nothing starts. */
  dice: readonly number[] | undefined;
  settings: EventSettings;
  /** The ones going on. */
  active: readonly GameEvent[];
  /** What each player drank so far. */
  drunk: readonly number[];
  /** Rounds left to play, the one about to start included. */
  rounds: number;
}): GameEvent | null {
  const count = drunk.length;
  if (!dice || !settings.on || count < EVENT_NEEDS) return null;
  const [luck, which, length, how, first, second, word] = dice;
  const [min, max] = EVENT_ROUNDS;
  if (luck >= EVENT_CHANCE || rounds < min) return null;
  const kinds = settings.kinds.filter((k) => !active.some((e) => e.kind === k));
  if (!kinds.length) return null;
  const draw = (die: number, n: number) => Math.floor(die * n);
  const kind = kinds[draw(which, kinds.length)];
  const left = Math.min(rounds, min + draw(length, max - min + 1));
  const variant = draw(word, 1000);
  const one = draw(first, count);
  if (!isLink(kind)) return { kind, players: [one], variant, left };
  if (how < 0.5) {
    const other = draw(second, count - 1);
    return { kind, players: [one, other >= one ? other + 1 : other], variant, left };
  }
  const soberest = drunk.map((_, i) => i).sort((a, b) => drunk[a] - drunk[b]);
  const half = Math.floor(count / 2);
  return { kind, players: [soberest[draw(first, half)], soberest[count - 1 - draw(second, half)]], variant, left };
}

/**
 * What everyone drinks once the links have done their part, from what each has to drink. Links
 * follow one another: whoever drinks because of one sets off the next. Nobody drinks the same sips
 * twice, so that they never go round in circles, and a spared player sets nothing off.
 */
export function spread(
  events: readonly GameEvent[],
  own: readonly number[],
): { drinks: number[]; transfers: Transfer[] } {
  const drinks = own.map(() => 0);
  const transfers: Transfer[] = [];
  const note = (kind: LinkKind, from: number, to: number, n: number) => {
    const same = transfers.find((t) => t.kind === kind && t.from === from && t.to === to);
    if (same) same.n += n;
    else transfers.push({ kind, from, to, n });
  };
  /** Who drinks along with a player, and because of which link. */
  const along = (player: number): { kind: LinkKind; to: number }[] =>
    events.flatMap<{ kind: LinkKind; to: number }>(({ kind, players: [a, b] }) => {
      if (kind === "twins" && (player === a || player === b)) return [{ kind, to: player === a ? b : a }];
      return kind === "mirror" && player === b ? [{ kind, to: a }] : [];
    });
  for (const [player, n] of own.entries()) {
    if (!n) continue;
    const done = new Set<number>();
    const queue: { to: number; from?: number; kind?: LinkKind }[] = [{ to: player }];
    for (const { to, from, kind } of queue) {
      const shield = events.find((e) => e.kind === "shield" && e.players[1] === to);
      const drinker = shield ? shield.players[0] : to;
      if (done.has(drinker)) continue;
      done.add(drinker);
      drinks[drinker] += n;
      if (shield) note("shield", to, drinker, n);
      else if (kind && from !== undefined) note(kind, from, to, n);
      queue.push(...along(drinker).map((link) => ({ ...link, from: drinker })));
    }
  }
  return { drinks, transfers };
}
