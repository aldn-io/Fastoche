import type { Category, Choice, GameId, Level, ModeId, Question, Wording } from "@/game/rules";
import type { EventKind, LinkKind } from "@/game/events";
import { en } from "./en";
import { fr } from "./fr";

/** A game is played in French; the flag on a question switches it to English and back. */
/** What a country can have the most of, among four (src/game/countries.ts). */
export type Most =
  | "population"
  | "area"
  | "gdp"
  | "gdpPerHead"
  | "density"
  | "forest"
  | "hot"
  | "cold"
  | "rain"
  | "life";
export type Lang = "fr" | "en";

/** The games played on PartyScreen. */
export type PartyId = Exclude<GameId, "quiz" | "picture" | "common" | "first">;

/** Every text the app shows, in one language. The French and English ones live in fr.ts and en.ts. */
export interface Copy {
  /** How this language is called, in itself, and the button that switches to it. */
  self: string;
  switchTo: string;
  langName: Record<Lang, string>;

  /** An answer without its article, as a button shows it. */
  bare: (s: string) => string;
  /** What the questions written in this language look like, to sort them. */
  shape: {
    /** The question asks for a year. */
    year: RegExp;
    /** The answer is a figure. */
    figure: RegExp;
    /** The question cannot be answered without seeing the choices. */
    needsChoices: RegExp;
    /** The question can follow "... can tell me". */
    follows: RegExp;
  };

  levels: Record<Level, string>;
  /** Category names, in lower case, as they read inside a sentence. */
  categories: Record<Category, string>;
  modes: Record<ModeId, { name: string; lead: string }>;
  /** Licences the data names by a key, as each language writes them. */
  licences: Record<string, string>;
  /** Between two credits. */
  semicolon: string;
  progress: (n: number, total: number) => string;
  round: (n: number, total: number) => string;
  games: Record<GameId, { name: string; rule: string }>;
  /** The button that starts each game. */
  go: Record<PartyId, string>;
  /** The question each generated round asks. */
  asks: { flag: string; country: string; who: string; common: string; most: Record<Most, string> };

  /** Who's first: who races, up to the question, then the question as the end of that sentence. */
  among: string;
  canTell: string;
  goesOn: (question: string) => string;
  goOn: string;
  /** Closes a sheet. */
  close: string;
  passPhone: string;
  noOne: string;
  name: (n: number, theme: string) => string;
  done: string;
  failed: string;
  boom: string;
  blewUp: string;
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
  over: string;
  /** Counted things. */
  count: {
    sips: (n: number) => string;
    questions: (n: number) => string;
    rounds: (n: number) => string;
    players: (n: number) => string;
  };
  /** "3 of 5". */
  of: (n: number, total: number) => string;
  list: (items: readonly string[]) => string;

  home: {
    description: string;
    first: string;
    pitch: string;
    qrTo: (url: string) => string;
    scan: string;
    typeBefore: string;
    typeAfter: string;
    playHere: string;
    bigScreen: string;
  };
  setup: {
    who: string;
    add: string;
    name: string;
    full: string;
    remove: (name: string) => string;
    more: string;
    join: string;
    leave: string;
    start: string;
    nothing: string;
    loading: string;
    solo: string;
    needPlayer: string;
    modes: string;
    levels: string;
    howMany: (rounds: boolean) => string;
    gamesTitle: string;
    categoriesTitle: string;
    none: string;
    all: string;
    only: (what: string) => string;
  };
  /** Passive events, between two rounds (src/game/events.ts). */
  events: {
    /** As one of the games, and how many kinds are chosen. */
    title: string;
    rule: string;
    count: (n: number) => string;
    /** The announcement's title when events only end; one that starts has its own name. */
    ended: string;
    /** What forgetting one costs. */
    slip: string;
    kinds: Record<
      EventKind,
      {
        name: string;
        /** `a` is who it is about, `b` the second of a pair; `variant` picks the word or the title. */
        rule: (a: string, b: string, variant: number) => string;
        end: (a: string, b: string, variant: number) => string;
      }
    >;
    /** The title over the sips that links moved, when the round has no verdict to show them under. */
    linked: string;
    /** Whose sips a link moved. */
    moved: Record<LinkKind, (to: string, from: string, n: number) => string>;
    /** After the sips of a miss: who drinks them, instead of whoever missed. */
    instead: (name: string) => string;
    /** How long one lasts, once it starts. */
    lasts: (n: number) => string;
  };
  gamesSheet: {
    greyed: string;
    nothing: (games: string) => string;
    /** Every game but the first goes: one stays on. */
    removeAll: string;
    restoreAll: string;
  };
  categoriesSheet: {
    removeAll: string;
    restoreAll: string;
    pictures: string;
    cut: (games: readonly string[]) => string;
    creditQuestions: string;
    creditPictures: string;
    creditEach: string;
    creditMaps: string;
    publicDomain: string;
    /** Where the countries' figures come from, before the link to the World Bank. */
    creditFigures: string;
    bank: string;
    adult: string;
    adultAbout: string;
    loading: string;
    available: (n: number) => string;
  };
  settingsSheet: {
    title: string;
    lang: string;
    tilt: string;
    tiltAbout: string;
    sound: string;
    soundAndBuzz: string;
    soundAbout: string;
  };
  scanSheet: {
    title: string;
    lead: string;
    camera: string;
    noCamera: string;
    notOurs: string;
    code: string;
    badCode: string;
    join: string;
  };
  /** One phone and the screen: what the big screen says, as the phone running the game. */
  phone: (n: number) => string;
  room: {
    title: string;
    description: string;
    eachLead: string;
    screenLead: string;
    scanOr: string;
    linked: string;
    scanWithGamePhone: string;
    linkedAbout: string;
    notLinkedAbout: string;
    cannotCreate: string;
    creating: string;
    lost: string;
    onPhone: (n: number) => string;
    nobodyYet: string;
    howWePlay: string;
    each: { name: string; about: string };
    screen: { name: string; about: string };
    timeToAnswer: string;
    seconds: (n: number) => string;
    rule: string;
    loading: string;
    noQuestions: string;
    go: (questions: number) => string;
    waiting: string;
    screenChoices: string;
    answered: (n: number, of: number) => string;
    gave: (to: readonly { name: string; n: number }[]) => string;
    giving: (sips: number) => string;
    drinks: (n: number) => string;
    noAnswer: string;
    wrong: string;
    last: string;
    nobodyRight: string;
    next: string;
    totals: string;
  };
  player: {
    title: string;
    refused: Record<string, string>;
    noNetwork: string;
    failed: string;
    gone: (code: string) => string;
    lead: (code: string) => string;
    go: string;
    connecting: string;
    ok: string;
    waiting: string;
    leave: string;
    summary: (drunk: number, given: number) => string;
    nextOne: string;
    sent: string;
    late: string;
    wellPlayed: string;
    noAnswer: string;
    lastRight: string;
    lastWrong: string;
    wrong: string;
    from: (n: number, name: string, more: boolean) => string;
    handedOut: string;
    nothing: string;
    /** Seen the answer: on to the next question once everyone has. */
    next: string;
    /** How many tapped next, of how many. */
    waitingOthers: (ready: number, of: number) => string;
    give: (sips: number, left: number) => string;
    giveGo: string;
  };
}

export const COPY: Record<Lang, Copy> = { fr, en };

/** The question in this language, or in French when it has no translation. */
export const wording = (q: Question, lang: Lang): Wording => q[lang] ?? q.fr;

/** An answer without its article, whichever language it is written in. */
export const bare = (s: string) => fr.bare(en.bare(s));

export const choiceText = ({ answer, wrong }: Wording, choice: Choice) => [answer, ...wrong][choice];
