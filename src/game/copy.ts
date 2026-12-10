import type { Category, Choice, GameId, Level, Question, Wording } from "./rules";

/** A game is played in French; the flag on a question switches it to English and back. */
export type Lang = "fr" | "en";

/** The games played on PartyScreen. */
export type PartyId = Exclude<GameId, "quiz" | "picture" | "common" | "first">;

interface Copy {
  levels: Record<Level, string>;
  category: (c: Category) => string;
  progress: (n: number, total: number) => string;
  round: (n: number, total: number) => string;
  games: Record<GameId, { name: string; rule: string }>;
  /** The button that starts each game. */
  go: Record<PartyId, string>;
  /** « Qui le premier »: who races, up to the question, then the question as the end of that sentence. */
  among: string;
  canTell: string;
  goesOn: (question: string) => string;
  goOn: string;
  passPhone: string;
  noOne: string;
  name: (n: number, theme: string) => string;
  done: string;
  failed: string;
  boom: string;
  /** What is asked above the list of players. */
  who: Record<Exclude<PartyId, "seconds">, string>;
  start: string;
  /** After a dare: what was asked for, then how it went. */
  inTime: (n: number, theme: string) => string;
  tooMuch: string;
  kept: string;
  lost: string;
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
  everyone: string;
  everyonesTurn: string;
  starts: (name: string) => string;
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
  Drapeaux: "flags",
  Pays: "countries",
  Personnalités: "famous people",
  Animaux: "animals",
};

export const COPY: Record<Lang, Copy> = {
  fr: {
    levels: { 1: "Bébé Cadum", 2: "Facile", 3: "Moyen", 4: "Difficile", 5: "Impossible" },
    category: (c) => c.toLowerCase(),
    progress: (n, total) => `Question ${n} sur ${total}`,
    round: (n, total) => `Tour ${n} sur ${total}`,
    games: {
      quiz: { name: "Quiz", rule: "Une question, des réponses au choix." },
      picture: { name: "Images", rule: "Un drapeau, un pays, un visage, une bête\u00a0: trouve ce que c'est." },
      common: { name: "Point commun", rule: "Des visages ou des drapeaux, sans leurs noms\u00a0: trouve ce qu'ils ont en commun." },
      seconds: { name: "7\u00a0secondes", rule: "Un thème s'affiche. Tu as 7\u00a0secondes pour citer ce qu'il demande." },
      potato: { name: "Patate chaude", rule: "Cite un truc du thème, passe le téléphone. S'il explose dans tes mains, tu bois." },
      figure: { name: "Juste chiffre", rule: "Chacun annonce un chiffre. Le plus loin boit." },
      bid: { name: "Enchères", rule: "Chacun son tour, pariez sur combien vous pouvez en citer en 30\u00a0secondes. Le plus gros pari joue." },
      first: { name: "Qui le premier", rule: "Un joueur lit la question. Le premier qui trouve distribue. Dès 3\u00a0joueurs." },
    },
    go: { seconds: "Vas-y", potato: "Allume la mèche", figure: "Voir la réponse", bid: "Adjugé" },
    among: "entre",
    canTell: "peut me dire…",
    goesOn: (question) => question[0].toLowerCase() + question.slice(1),
    goOn: "Suite",
    passPhone: "Dans la liste ? Passe le téléphone.",
    noOne: "Personne",
    name: (n, theme) => `Cite ${n} ${theme}`,
    done: "Réussi",
    failed: "Raté",
    boom: "Boum !",
    who: { potato: "Qui tenait le téléphone ?", figure: "Qui est le plus loin ?", bid: "Qui a fait le plus gros pari ?" },
    start: "30\u00a0secondes",
    inTime: (n, theme) => `${n} ${theme} en 7\u00a0secondes`,
    tooMuch: ", c'était trop demander.",
    kept: "Pari tenu",
    lost: "Fallait pas s'emballer.",
    stop: "Terminer",
    missed: (name) => `Raté, ${name}`,
    itWas: "C'était ",
    not: (answer) => `, pas ${answer}.`,
    sips: (n) => (n > 1 ? "gorgées" : "gorgée"),
    itWasIndeed: "C'était bien ",
    source: "Source\u00a0: ",
    spared: (name) => `${name} ne boit pas.`,
    turnOf: (name) => `Au tour ${/^[aeiouyàâäéèêëîïôöûü]/i.test(name) ? "d'" : "de "}${name}`,
    everyone: "Tout le monde",
    everyonesTurn: "Au tour de tous",
    starts: (name) => `${name} commence`,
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
    round: (n, total) => `Round ${n} of ${total}`,
    games: {
      quiz: { name: "Quiz", rule: "A question, and answers to choose from." },
      picture: { name: "Pictures", rule: "A flag, a country, a face, a beast: tell what it is." },
      common: { name: "In common", rule: "Faces or flags, without their names: tell what they share." },
      seconds: { name: "7\u00a0seconds", rule: "A theme shows up. You have 7\u00a0seconds to name what it asks for." },
      potato: { name: "Hot potato", rule: "Name something that fits, pass the phone. If it blows up in your hands, you drink." },
      figure: { name: "Best guess", rule: "Everyone calls out a number. The furthest off drinks." },
      bid: { name: "Bidding", rule: "Take turns betting on how many you can name in 30\u00a0seconds. The highest bid plays." },
      first: { name: "Who's first", rule: "One player reads the question. The first to get it hands out sips. From 3\u00a0players." },
    },
    go: { seconds: "Go", potato: "Light the fuse", figure: "See the answer", bid: "Sold" },
    among: "between",
    canTell: "can tell me…",
    // Some do not start with the question itself: "Rubeus is the first name of which character?"
    goesOn: (question) => question.replace(/^(Wh|How|In w|On w|Of w|To w|From w|At w|By w)/, (w) => w.toLowerCase()),
    goOn: "Go on",
    passPhone: "On the list? Pass the phone.",
    noOne: "Nobody",
    name: (n, theme) => `Name ${n} ${theme}`,
    done: "Done",
    failed: "Missed",
    boom: "Boom!",
    who: { potato: "Who was holding the phone?", figure: "Who is the furthest off?", bid: "Who made the highest bid?" },
    start: "30\u00a0seconds",
    inTime: (n, theme) => `${n} ${theme} in 7\u00a0seconds`,
    tooMuch: " was too much to ask.",
    kept: "Bet won",
    lost: "Should have aimed lower.",
    stop: "Finish",
    missed: (name) => `Missed, ${name}`,
    itWas: "It was ",
    not: (answer) => `, not ${answer}.`,
    sips: (n) => (n > 1 ? "sips" : "sip"),
    itWasIndeed: "It was indeed ",
    source: "Source: ",
    spared: (name) => `${name} doesn't drink.`,
    turnOf: (name) => `${name}'s turn`,
    everyone: "Everyone",
    everyonesTurn: "Everyone's turn",
    starts: (name) => `${name} starts`,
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
