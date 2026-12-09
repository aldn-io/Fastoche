"use client";

import type { Dispatch } from "react";
import { COPY } from "@/game/copy";
import { CREME } from "@/game/rules";
import { type Action, currentTurn, type State } from "@/game/state";
import { Flag } from "./Flag";
import { GameIcon } from "./GameIcon";
import { Wet } from "./ui";

/** Above a round: how far the game is, the way out and the language. */
export function TopBar({
  state,
  ink,
  locked = false,
  dispatch,
}: {
  state: State;
  ink: string;
  /** Hides the buttons: the phone is going from hand to hand, or the clock is running. */
  locked?: boolean;
  dispatch: Dispatch<Action>;
}) {
  const t = COPY[state.lang];
  const other = state.lang === "fr" ? "en" : "fr";
  const progress = state.turns.every((turn) => turn.game === "quiz") ? t.progress : t.round;
  // With a single game there is nothing to tell apart.
  const { game } = currentTurn(state);
  const mixed = state.turns.some((turn) => turn.game !== game);
  return (
    <div className={locked ? "top locked" : "top"}>
      <span className="progress">
        {mixed && <GameIcon game={game} dry={CREME} wet={ink} />}
        <span>
          <Wet dry={CREME} wet={ink}>
            {progress(state.turn + 1, state.turns.length)}
          </Wet>
        </span>
      </span>
      {/* Its underline is a bar of its own: the surface can cut through it like through the word. */}
      <button className="stop" type="button" onClick={() => dispatch({ type: "stop" })}>
        <span>
          <Wet dry={CREME} wet={ink}>
            {t.stop}
          </Wet>
        </span>
        <span className="bar" aria-hidden data-dry={CREME} data-wet={ink} />
      </button>
      {/* Last, against the edge: it stays put whatever the length of the words. */}
      <button
        className="flag"
        id="lang"
        type="button"
        lang={other}
        aria-label={other === "en" ? "Switch to English" : "Passer en français"}
        onClick={() => dispatch({ type: "lang", lang: other })}
      >
        <Flag lang={other} />
      </button>
    </div>
  );
}
