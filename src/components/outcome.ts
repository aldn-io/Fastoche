import { choiceText, COPY, wording } from "@/game/copy";
import { isChoice } from "@/game/rules";
import { currentTurn, isRight, type State } from "@/game/state";
import { capitalize, tidy } from "@/lib/text";

/** What the verdict says of the round: a few words in bold, with what goes before and after. */
export function outcome(state: State): { before: string; bold: string; after: string } {
  const t = COPY[state.lang];
  const right = isRight(state);
  const turn = currentTurn(state);
  if (isChoice(turn) || turn.game === "first") {
    const words = wording(turn.card, state.lang);
    return {
      before: right ? t.itWasIndeed : t.itWas,
      bold: tidy(words.answer),
      after: right ? "." : t.not(choiceText(words, state.picked!)),
    };
  }
  if (turn.game === "seconds") {
    const bold = tidy(t.inTime(turn.card.n, turn.card[state.lang]));
    return { before: "", bold, after: right ? "." : t.tooMuch };
  }
  if (right || turn.game !== "bid") return { before: "", bold: t.kept, after: "." };
  return { before: "", bold: tidy(capitalize(turn.card[state.lang])), after: `. ${t.lost}` };
}
