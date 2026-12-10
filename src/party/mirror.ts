import { choiceText, COPY, wording } from "@/game/copy";
import { isChoice, isShared, RIGHT } from "@/game/rules";
import { currentPlayer, currentTurn, opener, rivals, stake, type State } from "@/game/state";
import { bare, capitalize, tidy } from "@/lib/text";
import type { Mirror } from "./protocol";

/**
 * What only the phone's screens know, which the big screen shows too: the step a party game's round
 * is at (once past « ready », a « Juste chiffre » shows its answer; « pick » after the potato blew
 * up), and the sips being handed out, as they are.
 */
export interface Live {
  /** The round it is about: what is left from another is not shown. */
  turn: number;
  step: string;
  given: readonly number[] | null;
  /** A clock running (« 7 secondes », « Enchères »): seconds left, of how many. */
  clock: { left: number; total: number } | null;
}
export const NOTHING: Live = { turn: -1, step: "ready", given: null, clock: null };

/**
 * What the phone shows, as the big screen shows it in « Écran » mode. `shared`: what only the
 * phone's screens know (phone.ts).
 */
export function mirror(state: State, shared?: Live): Mirror {
  // Only what is about this round: the rest is left from another.
  const live: Live = shared?.turn === state.turn ? shared : { ...NOTHING, turn: state.turn };
  // A party game's round past its announcement: its answer is out (« Juste chiffre »).
  const past = live.step !== "ready";
  if (state.screen === "setup") return { phase: "idle", players: state.names };
  if (state.screen === "end")
    return {
      phase: "end",
      players: [...state.players]
        .sort((a, b) => b.drunk - a.drunk)
        .map(({ name, drunk, given }) => ({ name, drunk, given })),
    };
  const turn = currentTurn(state);
  const t = COPY[state.lang];
  const race = turn.game === "first";
  // An answer shows at once on the phone, before its verdict. Past its announcement, a party game's
  // answer is out; a race's only once someone won it.
  const played = state.screen !== "play" || state.picked !== null || (past && !isChoice(turn) && !race);
  // A game without answers to pick is announced, as on the phone: who plays, and how.
  const party = !isChoice(turn) && !race;
  // « Qui le premier entre A, B… »: called out until the reader goes on; then the question has the room.
  const calling = race && !past && state.screen === "play";
  let say: string | null = calling ? t.among : race ? "" : null;
  if (party) {
    const { name } = currentPlayer(state);
    say = isShared(turn) ? t.everyone : t.turnOf(name);
    if (turn.game === "potato") say = t.starts(name);
    if (turn.game === "bid") say = t.starts(state.players[opener(state, state.turn)].name);
  }
  const round = {
    phase: "round" as const,
    game: t.games[turn.game].name,
    kind: turn.game,
    say,
    rule: party || race ? t.games[turn.game].rule : null,
    // « Qui le premier »: who races, as the phone calls them.
    racing: calling ? rivals(state, state.turn).map((i) => state.players[i].name) : null,
    // The clock of a dare, as it runs down.
    clock: party && state.screen === "play" ? live.clock : null,
    // The potato blew up: whoever held it drinks.
    boom: turn.game === "potato" && live.step === "pick",
    // The sips being handed out, as the phone's buttons go.
    giving:
      state.screen === "give" && live.given
        ? {
            who: currentPlayer(state).name,
            left: stake(state) - live.given.reduce((a, b) => a + b, 0),
            to: state.players.map(({ name }, i) => ({ name, n: live.given![i] ?? 0 })).filter((_, i) => i !== state.player),
          }
        : null,
    // A shared round is nobody's until it is over.
    who: turn.game === "figure" || turn.game === "bid" || turn.game === "first" ? null : currentPlayer(state).name,
    level: turn.card.level,
    sips: stake(state),
    picked: null,
    right: null,
    answer: null,
    image: null,
    images: null,
    choices: null,
    category: null,
  };
  if (!("category" in turn.card)) {
    const theme = turn.card[state.lang];
    // Against the clock, the theme stays hidden until it runs, as on the phone.
    const hidden = (turn.game === "seconds" || turn.game === "potato") && !past && state.screen === "play";
    if (hidden) return { ...round, text: "" };
    return { ...round, text: tidy(turn.game === "seconds" ? t.name(turn.card.n, theme) : capitalize(theme)) };
  }
  const { card } = turn;
  const words = wording(card, state.lang);
  const shown = {
    ...round,
    category: capitalize(t.category(card.category)),
    // A race's question shows once the reader goes on to it, as on the phone.
    text: calling ? "" : tidy(words.text),
    image: card.image ?? null,
    images: card.images ?? null,
  };
  if (!isChoice(turn)) return { ...shown, answer: played ? tidy(words.answer) : null };
  const countries = (card.image && card.image.kind !== "photo") || !!card.images;
  return {
    ...shown,
    choices: turn.choices.map((c) => {
      const text = choiceText(words, c);
      return tidy(capitalize(countries ? bare(text) : text));
    }),
    picked: played && state.picked !== null ? turn.choices.indexOf(state.picked) : null,
    // Handing out, the answers give way to the names: the right one stays, written large.
    answer: state.screen === "give" ? tidy(words.answer) : null,
    right: played ? turn.choices.indexOf(RIGHT) : null,
  };
}
