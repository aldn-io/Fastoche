import { type ModeId, MODES, RIGHT, type Turn } from "@/game/rules";
import { bare, choiceText, type Lang, wording } from "@/i18n";
import { capitalize, tidy } from "@/lib/text";
import type { Result, Says, Totals, View } from "./protocol";
import { type Answer, isFair, settle } from "./sips";

/** The rounds a room plays: the ones with answers to pick. */
export type Round = Extract<Turn, { game: "quiz" | "picture" | "common" }>;

interface Playing {
  /** From 1. */
  n: number;
  turn: Round;
  /** The ones connected when it started. */
  playing: readonly string[];
  answers: ReadonlyMap<string, Answer>;
  /** When answers stop, on the computer's clock. */
  deadline: number;
}

export type Stage =
  | { phase: "lobby" }
  | ({ phase: "question" } & Playing)
  | ({
      phase: "reveal";
      sips: number;
      results: Readonly<Record<string, Result>>;
      giver: string | null;
      given: Readonly<Record<string, number>> | null;
      ready: ReadonlySet<string>;
    } & Playing)
  | { phase: "end" };

/** A game in a room, as the computer runs it. */
export interface Match {
  stage: Stage;
  turns: readonly Round[];
  totals: Readonly<Record<string, Totals>>;
  mode: ModeId;
  /** How long to answer. */
  seconds: number;
}

/** Answers a little late still count: the network takes its time. */
const GRACE = 800;

export const LOBBY: Match = { stage: { phase: "lobby" }, turns: [], totals: {}, mode: "easy", seconds: 20 };

function ask(match: Match, n: number, playing: readonly string[], now: number): Match {
  if (n > match.turns.length) return { ...match, stage: { phase: "end" } };
  return {
    ...match,
    stage: { phase: "question", n, turn: match.turns[n - 1], playing, answers: new Map(), deadline: now + match.seconds * 1000 },
  };
}

export const begin = (
  turns: readonly Round[],
  mode: ModeId,
  seconds: number,
  playing: readonly string[],
  now: number,
): Match => ask({ stage: { phase: "lobby" }, turns, totals: {}, mode, seconds }, 1, playing, now);

/** The next round, for whoever is connected now; or the end. */
export const next = (match: Match, playing: readonly string[], now: number): Match =>
  match.stage.phase === "reveal" ? ask(match, match.stage.n + 1, playing, now) : match;

const add = (totals: Readonly<Record<string, Totals>>, id: string, drunk: number, given: number) => {
  const old = totals[id] ?? { drunk: 0, given: 0 };
  return { ...totals, [id]: { drunk: old.drunk + drunk, given: old.given + given } };
};

/** Time is up, or everyone answered: who drinks, who hands out. */
export function close(match: Match, n: number): Match {
  const { stage } = match;
  if (stage.phase !== "question" || stage.n !== n) return match;
  const sips = MODES[match.mode].sips(stage.turn.card.level);
  const { results, giver } = settle(stage.playing, stage.answers, sips);
  let totals = match.totals;
  for (const [id, r] of Object.entries(results)) totals = add(totals, id, r.drink, 0);
  return { ...match, totals, stage: { ...stage, phase: "reveal", sips, results, giver, given: null, ready: new Set() } };
}

/**
 * Whether everyone playing and still connected has tapped next: the next question can come. The ones
 * gone hold nobody back.
 */
export function allReady({ stage }: Match, online: readonly string[]) {
  if (stage.phase !== "reveal") return false;
  const here = stage.playing.filter((id) => online.includes(id));
  return here.length > 0 && here.every((id) => stage.ready.has(id));
}

/** Whether everyone playing has answered. */
export const allIn = ({ stage }: Match) =>
  stage.phase === "question" && stage.playing.every((id) => stage.answers.has(id));

/** What a phone says, when it is its turn to say it; anything else is left out. */
export function hear(match: Match, id: string, says: Says, at: number, now: number): Match {
  const { stage } = match;
  if (says.type === "answer") {
    if (stage.phase !== "question" || says.n !== stage.n || !stage.playing.includes(id) || stage.answers.has(id))
      return match;
    if (now > stage.deadline + GRACE || !Number.isInteger(says.pick)) return match;
    const choice = stage.turn.choices[says.pick];
    if (choice === undefined) return match;
    const answers = new Map(stage.answers).set(id, { pick: says.pick, right: choice === RIGHT, at });
    return { ...match, stage: { ...stage, answers } };
  }
  if (says.type === "give") {
    if (stage.phase !== "reveal" || says.n !== stage.n || stage.giver !== id || stage.given) return match;
    if (!says.to || typeof says.to !== "object" || !isFair(says.to, id, stage.playing, stage.sips)) return match;
    let totals = add(match.totals, id, 0, stage.sips);
    for (const [to, sips] of Object.entries(says.to)) totals = add(totals, to, sips, 0);
    return { ...match, totals, stage: { ...stage, given: says.to } };
  }
  if (says.type === "next") {
    if (stage.phase !== "reveal" || says.n !== stage.n || !stage.playing.includes(id) || stage.ready.has(id)) return match;
    return { ...match, stage: { ...stage, ready: new Set(stage.ready).add(id) } };
  }
  return match;
}

/** The answers as a sentence says them, as on the phone passed around: lower case, with their article. */
export function said({ card, choices }: Round, lang: Lang): string[] {
  const words = wording(card, lang);
  return choices.map((c) => tidy(choiceText(words, c)));
}

/** The answers as they read on the buttons. */
export function choices({ card, choices }: Round, lang: Lang): string[] {
  const words = wording(card, lang);
  // A country or a trait loses its article, as in the game on one phone.
  const countries = (card.image && card.image.kind !== "photo") || !!card.images;
  return choices.map((c) => {
    const text = choiceText(words, c);
    return tidy(capitalize(countries ? bare(text) : text));
  });
}

export const questionText = (round: Round, lang: Lang) => tidy(wording(round.card, lang).text);

/** What the phones show now, in the room's language. */
export function view(match: Match, names: Readonly<Record<string, string>>, now: number, lang: Lang): View {
  const { stage } = match;
  if (stage.phase === "lobby") return { phase: "lobby", lang };
  if (stage.phase === "end") {
    const ids = Object.keys(match.totals);
    return { phase: "end", lang, totals: match.totals, names: Object.fromEntries(ids.map((id) => [id, names[id] ?? "?"])) };
  }
  const common = {
    lang,
    n: stage.n,
    total: match.turns.length,
    level: stage.turn.card.level,
    text: questionText(stage.turn, lang),
    choices: choices(stage.turn, lang),
  };
  if (stage.phase === "question")
    return {
      phase: "question",
      ...common,
      left: Math.max(0, stage.deadline - now),
      answered: [...stage.answers.keys()],
      playing: stage.playing,
    };
  return {
    phase: "reveal",
    ...common,
    right: stage.turn.choices.indexOf(RIGHT),
    sips: stage.sips,
    results: stage.results,
    giver: stage.giver,
    given: stage.given,
    names: Object.fromEntries(stage.playing.map((id) => [id, names[id] ?? "?"])),
    credit: (({ study, source, image, images }) => ({ study, source, image, images }))(stage.turn.card),
    said: said(stage.turn, lang),
    ready: [...stage.ready],
  };
}
