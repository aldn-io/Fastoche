import { choiceText, COPY, wording } from "@/game/copy";
import { isChoice, RIGHT } from "@/game/rules";
import { currentPlayer, currentTurn, stake, type State } from "@/game/state";
import { bare, capitalize, tidy } from "@/lib/text";
import type { Mirror } from "./protocol";

/** What the phone shows, as the big screen shows it in « Écran » mode. */
export function mirror(state: State): Mirror {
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
  const played = state.screen !== "play" || state.picked !== null;
  const round = {
    phase: "round" as const,
    game: t.games[turn.game].name,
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
