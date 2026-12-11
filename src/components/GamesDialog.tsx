"use client";

import type { Dispatch, RefObject } from "react";
import { COPY } from "@/i18n";
import { useLang } from "@/lib/settings";
import { type Deck, type GameId, GAMES, NEEDS } from "@/game/rules";
import { EVENT_NEEDS, type EventSettings } from "@/game/events";
import type { Action } from "@/game/state";
import { shake } from "@/lib/motion";
import { GameIcon } from "./GameIcon";
import { Sheet } from "./Sheet";

/** The sheet where the games that make up the rounds are switched on and off. */
export function GamesDialog({
  ref,
  games,
  decks,
  players,
  only = GAMES,
  events,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  games: readonly GameId[];
  decks: readonly Deck[];
  /** How many there are: the games that need more stay in sight, greyed. None yet, none greyed. */
  players: number;
  /** The games that can be chosen here. */
  only?: readonly GameId[];
  /** Offered as one more game; left out where there are none (the rooms). */
  events?: EventSettings;
  dispatch: Dispatch<Action>;
}) {
  const t = COPY[useLang()];
  const few = (game: GameId) => players > 0 && players < NEEDS[game];
  // The greyed ones are kept as they are; when all go, the first stays on, as the last one does.
  const open = only.filter((g) => !few(g));
  const lonely = players > 0 && players < EVENT_NEEDS;
  const all = open.every((g) => games.includes(g)) && (!events || lonely || events.on);
  const every = (on: boolean) => {
    dispatch({
      type: "games",
      games: GAMES.filter((g) => (open.includes(g) ? on || g === open[0] : games.includes(g))),
    });
    if (events && !lonely) dispatch({ type: "events", events: { on } });
  };
  const empty = decks
    .filter((d) => !d.cards.length && !few(d.game))
    .map((d) => t.games[d.game].name);
  return (
    <Sheet
      ref={ref}
      id="games"
      title={t.setup.gamesTitle}
      action={
        open.length > 1 && (
          <button className="link" type="button" onClick={() => every(!all)}>
            {all ? t.gamesSheet.removeAll : t.gamesSheet.restoreAll}
          </button>
        )
      }
    >
      <div className="games">
        {only.map((game) => {
          const { name, rule } = t.games[game];
          const on = games.includes(game);
          const alone = few(game);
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
        {events && (
          <button
            type="button"
            id="eventsGame"
            className={lonely ? "off" : undefined}
            disabled={lonely}
            aria-pressed={events.on}
            onClick={() => dispatch({ type: "events", events: { on: !events.on } })}
          >
            <b className="big">
              <GameIcon game="events" />
              {t.events.title}
            </b>
            <span>{t.events.rule}</span>
          </button>
        )}
      </div>
      {only.some(few) && <p className="why">{t.gamesSheet.greyed}</p>}
      {empty.length > 0 && <p>{t.gamesSheet.nothing(empty.join(", "))}</p>}
    </Sheet>
  );
}
