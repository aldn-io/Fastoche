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
/** The categories of questions. */
export type Topic = (typeof CATEGORIES)[number];
/** What « Images » shows: sorted like the questions, under them. */
export const ALBUMS = ["Drapeaux", "Pays", "Personnalités", "Animaux"] as const;
export type Album = (typeof ALBUMS)[number];
export type Category = Topic | Album;
/** Every category, the questions' first. */
export const EVERY: readonly Category[] = [...CATEGORIES, ...ALBUMS];

/** The albums « Point commun » shows: faces and flags. */
export const GROUPED: readonly Album[] = ["Drapeaux", "Personnalités"];

/** The categories that sort these games: the questions', and the albums of Images or Point commun. */
export const sorting = (games: readonly GameId[]): readonly Category[] => [
  ...(games.some((g) => g === "quiz" || g === "first") ? CATEGORIES : []),
  ...(games.includes("picture") ? ALBUMS : games.includes("common") ? GROUPED : []),
];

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

/** What « Images » shows above the answers: a flag, or a country's outline in the text's colour. */
export interface Picture {
  src: string;
  kind: "flag" | "shape" | "photo";
  /** A flag's or a photo's width over its height. */
  ratio?: number;
  /** Not a rectangle: shown without a frame. */
  bare?: boolean;
  /** When it is not in the public domain: shown as the source, linked to its page. */
  credit?: { author?: string; licence: string; url: string };
}

export interface Question {
  level: Level;
  category: Category;
  /** The quiz API it comes from (credits in README.md). Without it, written for the game. */
  source?: keyof typeof SOURCES;
  /** For a figure or an opinion: the study it was read in, linked under the answer. */
  study?: Study;
  /** Only in « Images », which plays nothing else. */
  image?: Picture;
  /** Only in « Point commun »: the people to find what they share. */
  images?: readonly Picture[];
  /** Only played when the adult rounds are switched on, and then one round in four. */
  adult?: boolean;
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
export const GAMES = ["quiz", "picture", "common", "seconds", "potato", "figure", "bid", "first"] as const;
export type GameId = (typeof GAMES)[number];

/** How long the clock runs, in seconds, for the games that show one. */
export const CLOCK = { seconds: 7, bid: 30 } as const;

/** How many can race each other in « Qui le premier »: from 2 up to this, or to all but the reader. */
export const MAX_RIVALS = 7;

/**
 * A round as it is played. A quiz question comes with its answers in the order shown, a race with an
 * order of players (from 0 to MAX_PLAYERS - 1) to draw the rivals from and, from 0 to 1, how many of
 * the ones possible to draw.
 */
export type Turn =
  | { game: "quiz" | "picture" | "common"; card: Question; choices: readonly Choice[] }
  | { game: "figure"; card: Question }
  | { game: "first"; card: Question; order: readonly number[]; crowd: number }
  | { game: "seconds"; card: Theme }
  | { game: "potato"; card: Theme }
  | { game: "bid"; card: Theme };
export type Card = Question | Theme;

/** Whether a round is for several players at once: it is then nobody's turn. */
export const isShared = ({ game }: Turn) =>
  game === "figure" || game === "bid" || game === "first";

/** A game, and what it can be played with. */
export type Deck =
  | { game: "quiz"; cards: readonly Question[] }
  | { game: "picture"; cards: readonly Question[] }
  | { game: "common"; cards: readonly Question[] }
  | { game: "figure"; cards: readonly Question[] }
  | { game: "first"; cards: readonly Question[] }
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
export const MIN_PLAYERS = 1;
/**
 * How many players each game needs: the quizzes can be played alone, the others need someone to pass
 * the phone to or to beat, and a race takes two rivals and a reader.
 */
export const NEEDS: Record<GameId, number> = { quiz: 1, picture: 1, common: 1, seconds: 2, potato: 2, figure: 2, bid: 2, first: 3 };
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

/** What a question says of where it comes from, shown under its answer. */
export type Credited = Pick<Question, "study" | "source" | "image" | "images">;

/** Whether everyone can have a guess at it: a figure from a study, or a year. */
export const isFigure = ({ study, fr }: Question) =>
  [fr.answer, ...fr.wrong].every((a) => NUMBER.test(a)) &&
  (study !== undefined || /^(En quelle année|Quand) /.test(fr.text));

/** « Lequel de ces pays… », « Quel pays n'a pas… ». */
const NEEDS_CHOICES =
  /(?<!\p{L})(ces|parmi|lequel|laquelle|lesquels|lesquelles|suivante?s?|ne|n['’]\p{L}+)(?!\p{L})|vrai ou faux|following|of these/iu;

/** What can follow « peut me dire… »: the question word comes first, and no « a-t-il ». */
const FOLLOWS =
  /^(qui|que|quel(le)?s?|comment|combien|où|((à|de|dans|en|sur|sous|par|avec|pour|contre|chez|vers) (qui|quoi|quel(le)?s?|combien)))(?!\p{L})(?!.*-(t-)?(ils?|elles?|on)(?!\p{L}))/iu;

/**
 * Whether it can be read out loud as the end of a sentence and answered without seeing the choices:
 * a short question and answer, no exact figure, and nothing only a specialist knows, or most races would have no
 * winner.
 */
export const isOpen = ({ level, study, fr, en }: Question) =>
  level < 5 &&
  study === undefined &&
  fr.wrong.length > 1 &&
  fr.answer.length <= 30 &&
  Math.max(fr.text.length, en?.text.length ?? 0) <= 110 &&
  !/\d{3}|%/.test(fr.answer) &&
  FOLLOWS.test(fr.text) &&
  !NEEDS_CHOICES.test(fr.text) &&
  !NEEDS_CHOICES.test(en?.text ?? "");

/** The games played with questions. The others have themes. */
export const ASKING: readonly GameId[] = ["quiz", "picture", "common", "figure", "first"];

/** The games where whoever plays picks one of the answers shown. */
export const isChoice = (turn: Turn): turn is Extract<Turn, { game: "quiz" | "picture" | "common" }> =>
  turn.game === "quiz" || turn.game === "picture" || turn.game === "common";

/** The games the categories sort. */
export const SORTED: readonly GameId[] = ["quiz", "picture", "common", "first"];

/** What each game switched on is played with, if there are players enough. The adult cards only when asked. */
export const decks = (
  games: readonly GameId[],
  all: readonly Question[],
  themes: readonly Theme[],
  levels: readonly Level[],
  categories: readonly Category[],
  players = MAX_PLAYERS,
  adult = false,
): Deck[] => {
  const questions = adult ? all : all.filter((q) => !q.adult);
  const pictures = questions.filter((q) => q.image);
  const groups = questions.filter((q) => q.images);
  const plain = questions.filter((q) => !q.image && !q.images);
  return games.map((game) => {
    if (players < NEEDS[game]) return { game, cards: [] };
    if (game === "quiz") return { game, cards: choose(plain, levels, categories) };
    if (game === "picture") return { game, cards: choose(pictures, levels, categories) };
    if (game === "common") return { game, cards: choose(groups, levels, categories) };
    if (game === "first")
      return { game, cards: choose(plain, levels, categories).filter(isOpen) };
    if (game === "figure")
      return { game, cards: choose(plain, levels, CATEGORIES).filter(isFigure) };
    return { game, cards: themes.filter((t) => levels.includes(t.level)) };
  });
};

/** How many rounds these allow: a card is played once, whatever the game. */
export const countCards = (from: readonly Deck[]) =>
  new Set(from.flatMap<Card>((deck) => deck.cards)).size;

/** The length wanted, or the longest there are questions for; below the shortest, all there is. */
export function playableCount(available: number, wanted: number) {
  const fits = COUNTS.filter((c) => c <= Math.min(wanted, available));
  return fits.length ? Math.max(...fits) : available;
}

/** How many cards each category has given so far. */
type Tally = Map<Category | null, number>;

/**
 * Cards in the order to play them, whatever is in `used` left out. Each comes from the category that
 * has given the fewest, however small it is, then from the level that has, and is one not seen yet
 * if there is any.
 */
function* pile<T extends Card>(
  cards: readonly T[],
  seen: ReadonlySet<Card>,
  used: ReadonlySet<Card>,
  given: Tally,
): Generator<T> {
  const groups = new Map<string, { category: Category | null; level: Level; cards: T[] }>();
  for (const card of shuffle(cards)) {
    const category = "category" in card ? card.category : null;
    const key = `${card.level} ${category}`;
    const group = groups.get(key);
    if (group) group.cards.push(card);
    else groups.set(key, { category, level: card.level, cards: [card] });
  }
  // Taken from the end: the ones not seen yet go last.
  for (const group of groups.values())
    group.cards.sort((a, b) => Number(seen.has(b)) - Number(seen.has(a)));
  const levels = new Map<Level, number>();
  for (;;) {
    let best: { category: Category | null; level: Level; cards: T[] } | undefined;
    let rank: number[] = [];
    for (const group of shuffle([...groups.values()])) {
      while (group.cards.length && used.has(group.cards.at(-1)!)) group.cards.pop();
      const next = group.cards.at(-1);
      if (!next) continue;
      const own = [given.get(group.category) ?? 0, levels.get(group.level) ?? 0, Number(seen.has(next))];
      const i = own.findIndex((n, k) => n !== rank[k]);
      if (best && (i < 0 || own[i] > rank[i])) continue;
      best = group;
      rank = own;
    }
    if (!best) return;
    given.set(best.category, rank[0] + 1);
    levels.set(best.level, rank[1] + 1);
    yield best.cards.pop()!;
  }
}

function* toTurns(deck: Deck, seen: ReadonlySet<Card>, used: ReadonlySet<Card>, given: Tally): Generator<Turn> {
  if (deck.game === "quiz" || deck.game === "picture" || deck.game === "common")
    for (const card of pile(deck.cards, seen, used, given))
      yield { game: deck.game, card, choices: shuffle([RIGHT, ...card.fr.wrong.map((_, i) => i + 1)]) };
  else if (deck.game === "first")
    for (const card of pile(deck.cards, seen, used, given))
      yield {
        game: "first",
        card,
        order: shuffle(Array.from({ length: MAX_PLAYERS }, (_, i) => i)),
        crowd: Math.random(),
      };
  else if (deck.game === "figure")
    for (const card of pile(deck.cards, seen, used, given)) yield { game: "figure", card };
  else for (const card of pile(deck.cards, seen, used, given)) yield { game: deck.game, card };
}

/** How many rounds in all for one adult, when they are switched on. */
export const ADULT_EVERY = 4;
export const isAdult = (card: Card) => "adult" in card && card.adult === true;

/**
 * A game's rounds: as many of each game, spread evenly over the categories and levels, no card twice.
 * With adult cards, one round in four is one of them, as long as there are some left.
 */
export function deal(
  from: readonly Deck[],
  count: number,
  seen: ReadonlySet<Card> = new Set(),
): Turn[] {
  const part = (adult: boolean) =>
    from.map((d) => ({ ...d, cards: (d.cards as readonly Card[]).filter((c) => isAdult(c) === adult) }) as Deck);
  const grown = part(true);
  if (!countCards(grown)) return dealSome(from, count, seen);
  const adult = dealSome(grown, Math.floor(count / ADULT_EVERY), seen);
  return shuffle([...adult, ...dealSome(part(false), count - adult.length, seen)]);
}

function dealSome(
  from: readonly Deck[],
  count: number,
  seen: ReadonlySet<Card> = new Set(),
): Turn[] {
  const used = new Set<Card>();
  // The games the categories sort share a tally, so that the whole game is even.
  const sorted: Tally = new Map();
  const piles = shuffle(from).map((deck) =>
    toTurns(deck, seen, used, SORTED.includes(deck.game) ? sorted : new Map()),
  );
  const picked: Turn[] = [];
  for (let found = true; found && picked.length < count; ) {
    found = false;
    for (const turns of piles) {
      const next = picked.length < count ? turns.next() : undefined;
      if (!next || next.done) continue;
      found = true;
      used.add(next.value.card);
      picked.push(next.value);
    }
  }
  return shuffle(picked);
}
