export type Level = 1 | 2 | 3 | 4 | 5;

export const CATEGORIES = [
  "Arts",
  "Cinéma et séries",
  "Culture",
  "Gastronomie",
  "Géographie",
  "Histoire",
  "Jeux",
  "Littérature",
  "Musique",
  "Sciences",
  "Société",
  "Sport",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Quiz APIs some questions come from, with the credit each one's licence asks for. `short` goes under the answer. */
export const SOURCES = {
  opentdb: {
    name: "Open Trivia DB",
    short: "Open Trivia DB",
    licence: "CC BY-SA 4.0",
    url: "https://opentdb.com/",
  },
  "the-trivia-api": {
    name: "The Trivia API",
    short: "The Trivia API",
    licence: "CC BY-NC 4.0",
    url: "https://the-trivia-api.com/",
  },
  quizapi: {
    name: "Quiz API v2 - Jonathan Moreschi",
    short: "Quiz API",
    licence: "usage non commercial",
    url: "https://quizzapi.jomoreschi.fr/",
  },
} as const;

/** A question in one language. Answers are written as they read after « C'était » or "It was". */
export interface Wording {
  text: string;
  answer: string;
  /** At least one. */
  wrong: readonly [string, ...string[]];
}

export interface Study {
  /** Who ran it, and the year of the figures: what the players see. */
  by: string;
  year: number;
  /** The full reference: for whom, how many people, when. */
  details: string;
  /** Where the figure can be read. */
  url: string;
}

export interface Question {
  level: Level;
  category: Category;
  /** The quiz API it comes from (credits in README.md). Without it, written for the game. */
  source?: keyof typeof SOURCES;
  /** For a figure or an opinion: the study it was read in, linked under the answer. */
  study?: Study;
  fr: Wording;
  /** As many wrong answers as in French, in the same order. Without it, the question stays in French. */
  en?: Wording;
}

/** An answer, whatever the language: 0 is the right one, the wrong ones follow. */
export type Choice = number;
export const RIGHT: Choice = 0;

/** A list of things to name, worded to read after a number: "3" + "fromages qui puent". */
export interface Theme {
  level: Level;
  /** How many to name in « 7 secondes ». */
  n: number;
  fr: string;
  en: string;
}

/** What a round can be. */
export const GAMES = ["quiz", "seconds", "potato", "figure", "bid"] as const;
export type GameId = (typeof GAMES)[number];

/** How long the clock runs, in seconds, for the games that show one. */
export const CLOCK = { seconds: 7, bid: 30 } as const;

/** A round as it is played. A quiz question comes with its answers in the order shown. */
export type Turn =
  | { game: "quiz"; card: Question; choices: readonly Choice[] }
  | { game: "figure"; card: Question }
  | { game: "seconds"; card: Theme }
  | { game: "potato"; card: Theme }
  | { game: "bid"; card: Theme };
export type Card = Question | Theme;

/** Whether a round is for everyone at once: it is then nobody's turn. */
export const isShared = ({ game }: Turn) => game === "figure" || game === "bid";

/** A game, and what it can be played with. */
export type Deck =
  | { game: "quiz"; cards: readonly Question[] }
  | { game: "figure"; cards: readonly Question[] }
  | { game: "seconds" | "potato" | "bid"; cards: readonly Theme[] };

export const NUIT = "#0E1F47";
export const CREME = "#F6F3EA";
export const PASTIS = "#FFC83D";
export const MUTE = "#A4B5DE";

export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];

/** Per level: the colour of the drink, and the text colour that reads on it. */
export const LEVEL: Record<Level, { color: string; ink: string }> = {
  1: { color: "#FFB0CB", ink: NUIT },
  2: { color: "#FF5A4F", ink: NUIT },
  3: { color: PASTIS, ink: NUIT },
  4: { color: "#6FE3B8", ink: NUIT },
  5: { color: "#A3195B", ink: CREME },
};

export type ModeId = "fastoche" | "baleze";

/** Per mode: the sips at stake for a level, and whether a right answer hands them out. */
export const MODES: Record<
  ModeId,
  { name: string; lead: string; sips: (level: Level) => number; gives: boolean }
> = {
  fastoche: {
    name: "Fastoche",
    lead: "Tu rates, tu bois.\nSurtout les questions de bébé.",
    sips: (level) => 6 - level,
    gives: false,
  },
  baleze: {
    name: "Balèze",
    lead: "Tu rates, tu bois.\nTu réussis, tu distribues.",
    sips: (level) => level,
    gives: true,
  },
};
export const MODE_IDS: readonly ModeId[] = ["fastoche", "baleze"];

/** Game lengths: multiples of 5, so a quiz has as many questions from each level. */
export const COUNTS: readonly number[] = [10, 20, 30, 50];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 16;

export function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The questions of these levels and categories. */
export const choose = (
  questions: readonly Question[],
  levels: readonly Level[],
  categories: readonly Category[],
) => questions.filter((q) => levels.includes(q.level) && categories.includes(q.category));

const NUMBER = /^\d[\d\s.,h]*(%|ans|kilos)?$/;

/** Whether everyone can have a guess at it: a figure from a study, or a year. */
export const isFigure = ({ study, fr }: Question) =>
  [fr.answer, ...fr.wrong].every((a) => NUMBER.test(a)) &&
  (study !== undefined || /^(En quelle année|Quand) /.test(fr.text));

/** What each game switched on is played with. The categories only sort the quiz. */
export const decks = (
  games: readonly GameId[],
  questions: readonly Question[],
  themes: readonly Theme[],
  levels: readonly Level[],
  categories: readonly Category[],
): Deck[] =>
  games.map((game) => {
    if (game === "quiz") return { game, cards: choose(questions, levels, categories) };
    if (game === "figure")
      return { game, cards: choose(questions, levels, CATEGORIES).filter(isFigure) };
    return { game, cards: themes.filter((t) => levels.includes(t.level)) };
  });

/** How many rounds these allow: a card is played once, whatever the game. */
export const countCards = (from: readonly Deck[]) =>
  new Set(from.flatMap<Card>((deck) => deck.cards)).size;

/** The length wanted, or the longest there are questions for; below the shortest, all there is. */
export function playableCount(available: number, wanted: number) {
  const fits = COUNTS.filter((c) => c <= Math.min(wanted, available));
  return fits.length ? Math.max(...fits) : available;
}

/** Cards in the order to play them: one from each level in turn, the ones not seen yet first. */
function pile<T extends Card>(cards: readonly T[], seen: ReadonlySet<Card>): T[] {
  const piles = shuffle(LEVELS).map((level) =>
    shuffle(cards.filter((c) => c.level === level)).sort(
      (a, b) => Number(seen.has(a)) - Number(seen.has(b)),
    ),
  );
  // A level that runs out is made up for by the others.
  const longest = Math.max(...piles.map((p) => p.length));
  return Array.from({ length: longest }, (_, i) => piles.flatMap((p) => p.slice(i, i + 1))).flat();
}

const toTurns = (deck: Deck, seen: ReadonlySet<Card>): Turn[] => {
  if (deck.game === "quiz")
    return pile(deck.cards, seen).map((card) => ({
      game: "quiz",
      card,
      choices: shuffle([RIGHT, ...card.fr.wrong.map((_, i) => i + 1)]),
    }));
  if (deck.game === "figure")
    return pile(deck.cards, seen).map((card) => ({ game: "figure", card }));
  const { game } = deck;
  return pile(deck.cards, seen).map((card) => ({ game, card }));
};

/** A game's rounds: as many of each game, spread evenly over the levels, no card twice. */
export function deal(
  from: readonly Deck[],
  count: number,
  seen: ReadonlySet<Card> = new Set(),
): Turn[] {
  const piles = shuffle(from).map((deck) => toTurns(deck, seen)[Symbol.iterator]());
  const used = new Set<Card>();
  const picked: Turn[] = [];
  /** The next round of this pile whose card is still free. */
  const draw = (turns: Iterator<Turn>) => {
    for (let next = turns.next(); !next.done; next = turns.next())
      if (!used.has(next.value.card)) return next.value;
  };
  for (let found = true; found && picked.length < count; ) {
    found = false;
    for (const turns of piles) {
      const turn = picked.length < count ? draw(turns) : undefined;
      if (!turn) continue;
      found = true;
      used.add(turn.card);
      picked.push(turn);
    }
  }
  return shuffle(picked);
}
