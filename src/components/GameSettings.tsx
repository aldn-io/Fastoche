"use client";

import { type Dispatch, type MouseEvent, type ReactNode, useRef } from "react";
import { COPY } from "@/game/copy";
import {
  type Category,
  countCards,
  COUNTS,
  type Deck,
  type GameId,
  GAMES,
  type Level,
  LEVEL,
  LEVELS,
  MODE_IDS,
  MODES,
  type ModeId,
  sorting,
  SORTED,
} from "@/game/rules";
import type { Action } from "@/game/state";
import { shake } from "@/lib/motion";
import { plural } from "@/lib/text";
import { CategoriesDialog } from "./CategoriesDialog";
import { GamesDialog } from "./GamesDialog";
import { openSheet } from "./Sheet";
import { Glass, vars } from "./ui";

/**
 * The choices of a game, as the phone's home screen shows them: the mode, the glasses of the levels,
 * how many rounds, and the sheets of the games and categories. The big screen shows the same.
 */
export function GameSettings({
  mode,
  games,
  decks,
  levels,
  count,
  categories,
  adult,
  available,
  loading,
  players,
  only = GAMES,
  middle,
  children,
  dispatch,
}: {
  mode: ModeId;
  games: readonly GameId[];
  /** What each of these games can be played with. */
  decks: readonly Deck[];
  levels: readonly Level[];
  count: number;
  categories: readonly Category[];
  adult: boolean;
  /** Rounds there can be with the choices made. */
  available: number;
  /** The questions are still on their way. */
  loading: boolean;
  /** How many play: the games that need more are greyed. */
  players: number;
  /** The games that can be chosen here. */
  only?: readonly GameId[];
  /** Between the levels and the length: who plays, on the phone. */
  middle?: ReactNode;
  /** Under the length. */
  children?: ReactNode;
  dispatch: Dispatch<Action>;
}) {
  const categoriesDialog = useRef<HTMLDialogElement>(null);
  const gamesDialog = useRef<HTMLDialogElement>(null);
  const sorted = decks.filter((d) => SORTED.includes(d.game));
  /** A round of the quiz alone is a question. */
  const unit = games.every((g) => g === "quiz" || g === "picture" || g === "common") ? "question" : "tour";
  const shown = sorting(games);
  const on = shown.filter((c) => categories.includes(c)).length;
  const all = on === shown.length;

  /** A tap on a glass takes its level out of the game, or back in. The last one only shakes. */
  function toggle(e: MouseEvent<HTMLButtonElement>, level: Level) {
    if (levels.length > 1 || levels[0] !== level) dispatch({ type: "level", level });
    else shake(e.currentTarget);
  }

  return (
    <>
      <div className="block" style={{ gap: 18 }}>
        <div className="seg two" id="modes" role="group" aria-label="Mode de jeu">
          {MODE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === mode}
              onClick={() => dispatch({ type: "mode", mode: id })}
            >
              {MODES[id].name}
            </button>
          ))}
        </div>
        <ol className="levels" aria-label="Niveaux des questions">
          {LEVELS.map((level, i) => {
            const sips = MODES[mode].sips(level);
            const on = levels.includes(level);
            return (
              <li key={level} style={vars({ "--d": `${0.25 + i * 0.08}s` })}>
                <button type="button" aria-pressed={on} onClick={(e) => toggle(e, level)}>
                  <Glass full={on ? sips / 5 : -0.1} color={LEVEL[level].color} height={60} />
                  <b key={sips} className="bump">
                    {sips}
                  </b>
                  <span>{COPY.fr.levels[level]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {middle}

      <div className="block">
        <span className="lab" id="countLab">
          Combien de {unit}s ?
        </span>
        <div className="seg" id="seg" role="group" aria-labelledby="countLab">
          {COUNTS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === count}
              disabled={!loading && c > available}
              onClick={() => dispatch({ type: "count", count: c })}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="opens">
          <button
            className="open"
            id="openGames"
            type="button"
            aria-haspopup="dialog"
            onClick={() => openSheet(gamesDialog.current!)}
          >
            Jeux
            <span>
              {games.length > 1
                ? `${games.length} sur ${only.length}`
                : COPY.fr.games[games[0]].name.toLowerCase()}
            </span>
          </button>
          {(sorted.length > 0 || games.includes("common")) && (
            <button
              className="open"
              id="openCats"
              type="button"
              aria-haspopup="dialog"
              onClick={() => openSheet(categoriesDialog.current!)}
            >
              Catégories
              <span>
                {!shown.length ? "aucune" : all ? "toutes" : `${on} sur ${shown.length}`}
                {adult && ", +18"}
              </span>
            </button>
          )}
        </div>
        {!loading && available < COUNTS[0] && available > 0 && (
          <p>Seulement {plural(available, unit)} avec ces choix.</p>
        )}
        {children}
      </div>

      <CategoriesDialog
        ref={categoriesDialog}
        categories={categories}
        adult={adult}
        adultGames={games.some((g) => g === "quiz" || g === "first" || g === "picture" || g === "common")}
        shown={shown}
        available={loading ? null : countCards(sorted)}
        dispatch={dispatch}
      />
      <GamesDialog
        ref={gamesDialog}
        games={games}
        only={only}
        decks={loading ? [] : decks}
        players={players}
        dispatch={dispatch}
      />
    </>
  );
}
