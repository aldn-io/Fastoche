export type Level = 1 | 2 | 3 | 4 | 5;

export const CATEGORIES = [
  "Arts",
  "Cinéma et séries",
  "Culture",
  "Gastronomie",
  "Géographie",
  "Histoire",
  "Littérature",
  "Musique",
  "Sciences",
  "Sport et jeux",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** A question in one language. Answers are written as they read after « C'était » or "It was". */
export interface Wording {
  text: string;
  answer: string;
  wrong: readonly [string, string, string];
}

export interface Question {
  level: Level;
  category: Category;
  fr: Wording;
  /** Wrong answers in the same order as in French. Without it, the question stays in French. */
  en?: Wording;
}

/** An answer, whatever the language: 0 is the right one, 1 to 3 the wrong ones. */
export type Choice = 0 | 1 | 2 | 3;
export const RIGHT: Choice = 0;
const CHOICES: readonly Choice[] = [0, 1, 2, 3];

/** A question as it is asked: its four answers in the order shown. */
export interface Turn {
  question: Question;
  choices: readonly Choice[];
}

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

/** Game lengths: multiples of 5, so each level gets as many questions. */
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

/** The length wanted, or the longest there are questions for; below the shortest, all there is. */
export function playableCount(available: number, wanted: number) {
  const fits = COUNTS.filter((c) => c <= Math.min(wanted, available));
  return fits.length ? Math.max(...fits) : available;
}

/** A game's questions: spread evenly over their levels, the ones not seen yet first. */
export function deal(
  questions: readonly Question[],
  count: number,
  seen: ReadonlySet<Question> = new Set(),
): Turn[] {
  const piles = shuffle(LEVELS).map((level) =>
    shuffle(questions.filter((q) => q.level === level)).sort(
      (a, b) => Number(seen.has(a)) - Number(seen.has(b)),
    ),
  );
  // One from each pile in turn, so a level that runs out is made up for by the others.
  const picked: Question[] = [];
  for (let i = 0; picked.length < count && piles.some((pile) => i < pile.length); i++)
    picked.push(...piles.flatMap((pile) => pile.slice(i, i + 1)));
  return shuffle(picked.slice(0, count)).map((question) => ({
    question,
    choices: shuffle(CHOICES),
  }));
}
