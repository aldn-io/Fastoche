import type { Category, Choice, Level, Question, Wording } from "./rules";

/** A game is played in French; the flag on a question switches it to English and back. */
export type Lang = "fr" | "en";

interface Copy {
  levels: Record<Level, string>;
  category: (c: Category) => string;
  progress: (n: number, total: number) => string;
  stop: string;
  missed: (name: string) => string;
  /** Around the right answer: before, then after with the answer given. */
  itWas: string;
  not: (answer: string) => string;
  sips: (n: number) => string;
  itWasIndeed: string;
  source: string;
  spared: (name: string) => string;
  turnOf: (name: string) => string;
  results: string;
  gives: (name: string) => string;
  whoDrinks: string;
  less: (name: string) => string;
  more: (name: string) => string;
  left: (n: number) => string;
  upright: string;
  turnPhone: string;
  cheers: string;
  nobody: string;
  thirstiest: (people: number) => string;
  and: string;
  drunk: string;
  given: string;
  score: (right: number, asked: number) => string;
  again: string;
  edit: string;
}

const ENGLISH_CATEGORY: Record<Category, string> = {
  Arts: "art",
  "Cinéma et séries": "film and TV",
  Culture: "general knowledge",
  Gastronomie: "food and drink",
  Géographie: "geography",
  Histoire: "history",
  Littérature: "literature",
  Musique: "music",
  Sciences: "science",
  Jeux: "games",
  Société: "society",
  Sport: "sport",
};

export const COPY: Record<Lang, Copy> = {
  fr: {
    levels: { 1: "Bébé Cadum", 2: "Facile", 3: "Moyen", 4: "Difficile", 5: "Impossible" },
    category: (c) => c.toLowerCase(),
    progress: (n, total) => `Question ${n} sur ${total}`,
    stop: "Terminer",
    missed: (name) => `Raté, ${name}`,
    itWas: "C'était ",
    not: (answer) => `, pas ${answer}.`,
    sips: (n) => (n > 1 ? "gorgées" : "gorgée"),
    itWasIndeed: "C'était bien ",
    source: "Source\u00a0: ",
    spared: (name) => `${name} ne boit pas.`,
    turnOf: (name) => `Au tour de ${name}`,
    results: "Voir le bilan",
    gives: (name) => `${name} distribue`,
    whoDrinks: "Qui boit\u00a0?",
    less: (name) => `Une gorgée de moins pour ${name}`,
    more: (name) => `Une gorgée de plus pour ${name}`,
    left: (n) => `Encore ${n}`,
    upright: "Redresse ton verre",
    turnPhone: "Le jeu se joue téléphone debout.",
    cheers: "Santé",
    nobody: "Personne n'a bu.",
    thirstiest: (people) =>
      people > 1 ? "Les plus grosses soifs de la partie\u00a0:" : "La plus grosse soif de la partie\u00a0:",
    and: "et",
    drunk: "bues",
    given: "distribuées",
    score: (right, asked) => `${right} ${right > 1 ? "bonnes" : "bonne"} sur ${asked}`,
    again: "Rejouer",
    edit: "Changer les joueurs",
  },
  en: {
    levels: { 1: "Baby", 2: "Easy", 3: "Medium", 4: "Hard", 5: "Impossible" },
    category: (c) => ENGLISH_CATEGORY[c],
    progress: (n, total) => `Question ${n} of ${total}`,
    stop: "Finish",
    missed: (name) => `Missed, ${name}`,
    itWas: "It was ",
    not: (answer) => `, not ${answer}.`,
    sips: (n) => (n > 1 ? "sips" : "sip"),
    itWasIndeed: "It was indeed ",
    source: "Source: ",
    spared: (name) => `${name} doesn't drink.`,
    turnOf: (name) => `${name}'s turn`,
    results: "See the results",
    gives: (name) => `${name} gives`,
    whoDrinks: "Who drinks?",
    less: (name) => `One sip less for ${name}`,
    more: (name) => `One sip more for ${name}`,
    left: (n) => `${n} left`,
    upright: "Hold your glass upright",
    turnPhone: "The game is played with the phone upright.",
    cheers: "Cheers",
    nobody: "Nobody drank.",
    thirstiest: (people) => (people > 1 ? "The biggest thirsts of the game:" : "The biggest thirst of the game:"),
    and: "and",
    drunk: "drunk",
    given: "given",
    score: (right, asked) => `${right} of ${asked} right`,
    again: "Play again",
    edit: "Change players",
  },
};

/** The question in this language, or in French when it has no translation. */
export const wording = (q: Question, lang: Lang): Wording => q[lang] ?? q.fr;

export const choiceText = ({ answer, wrong }: Wording, choice: Choice) => [answer, ...wrong][choice];
