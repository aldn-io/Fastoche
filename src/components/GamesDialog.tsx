"use client";

import type { Dispatch, RefObject } from "react";
import { COPY } from "@/game/copy";
import { type Deck, type GameId, GAMES, SOLO } from "@/game/rules";
import type { Action } from "@/game/state";
import { shake } from "@/lib/motion";
import { GameIcon } from "./GameIcon";
import { Sheet } from "./Sheet";

/** The sheet where the games that make up the rounds are switched on and off. */
export function GamesDialog({
  ref,
  games,
  decks,
  solo,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  games: readonly GameId[];
  decks: readonly Deck[];
  /** One player: the games that need several stay in sight, greyed. */
  solo: boolean;
  dispatch: Dispatch<Action>;
}) {
  const empty = decks
    .filter((d) => !d.cards.length && !(solo && !SOLO.includes(d.game)))
    .map((d) => COPY.fr.games[d.game].name);
  return (
    <Sheet ref={ref} id="games" title="Jeux">
      <div className="games">
        {GAMES.map((game) => {
          const { name, rule } = COPY.fr.games[game];
          const on = games.includes(game);
          const alone = solo && !SOLO.includes(game);
          return (
            <button
              key={game}
              type="button"
              className={alone ? "off" : undefined}
              disabled={alone}
              aria-pressed={on}
              // The last one stays on.
              onClick={(e) =>
                on && games.length === 1
                  ? shake(e.currentTarget)
                  : dispatch({ type: "game", game })
              }
            >
              <b className="big">
                <GameIcon game={game} />
                {name}
              </b>
              <span>{rule}</span>
            </button>
          );
        })}
      </div>
      {solo && <p className="why">Seul, les jeux grisés ne se jouent pas&nbsp;: ajoute un joueur.</p>}
      {empty.length > 0 && <p>Rien à jouer avec ces choix&nbsp;: {empty.join(", ")}.</p>}
    </Sheet>
  );
}
