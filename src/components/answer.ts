import type { Dispatch } from "react";
import { type Choice, LEVEL, RIGHT } from "@/game/rules";
import { type Action, currentTurn, gives, type State } from "@/game/state";
import { later } from "@/lib/motion";
import { sea } from "@/lib/sea";

/** The button reacts first. On a miss the liquid then drowns the screen, before the verdict. */
export function giveAnswer(state: State, dispatch: Dispatch<Action>, choice: Choice) {
  if (state.picked !== null) return;
  dispatch({ type: "answer", choice });
  const reveal = () => dispatch({ type: "reveal" });
  if (choice !== RIGHT) {
    later(260, () => {
      sea.flood(LEVEL[currentTurn(state).card.level].color);
      later(430, reveal);
    });
    return;
  }
  if (!gives(state)) sea.drain();
  later(320, reveal);
}
