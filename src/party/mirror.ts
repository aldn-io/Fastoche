import { choiceText, COPY, wording } from "@/game/copy";
import { isChoice, isShared, RIGHT } from "@/game/rules";
import { currentPlayer, currentTurn, opener, stake, type State } from "@/game/state";
import { bare, capitalize, tidy } from "@/lib/text";
import type { Live } from "./phone";
import type { Mirror } from "./protocol";

/** What the phone shows, as the big screen shows it in « Écran » mode. */
/** `live`: what only the phone's screens know (phone.ts). */
export function mirror(state: State, live: Live = { step: "ready", given: null }): Mirror {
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
  // An answer shows at once on the phone, before its verdict.
  const played = state.screen !== "play" || state.picked !== null || past;
  // A game without answers to pick is announced, as on the phone: who plays, and how.
  const party = !isChoice(turn) && turn.game !== "first";
  let say: string | null = null;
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
    rule: party ? t.games[turn.game].rule : null,
    // The clock of a dare, as it runs down.
    clock: party && state.screen === "play" ? (live.clock ?? null) : null,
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
    const hidden = (turn.game === "seconds" || turn.game === "potato") && !past;
    if (hidden) return { ...round, text: "" };
    return { ...round, text: tidy(turn.game === "seconds" ? t.name(turn.card.n, theme) : capitalize(theme)) };
  }
  const { card } = turn;
  const words = wording(card, state.lang);
  const shown = {
    ...round,
    category: capitalize(t.category(card.category)),
    text: tidy(words.text),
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
    right: played ? turn.choices.indexOf(RIGHT) : null,
  };
}
