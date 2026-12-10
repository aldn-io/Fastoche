"use client";

import { type Dispatch, type MouseEvent, type SubmitEvent, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import {
  sorting,
  type Category,
  countCards,
  COUNTS,
  type Deck,
  type GameId,
  GAMES,
  type Level,
  LEVEL,
  LEVELS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MODE_IDS,
  MODES,
  type ModeId,
  SORTED,
} from "@/game/rules";
import { type Action, canAdd } from "@/game/state";
import { shake } from "@/lib/motion";
import { plural } from "@/lib/text";
import { CategoriesDialog } from "./CategoriesDialog";
import { GamesDialog } from "./GamesDialog";
import { SettingsDialog } from "./SettingsDialog";
import { ScanDialog } from "./ScanDialog";
import { openSheet } from "./Sheet";
import { Cta, Glass, Logo, Screen, vars } from "./ui";

export function SetupScreen({
  names,
  mode,
  games,
  decks,
  levels,
  count,
  categories,
  adult,
  available,
  loading,
  focus,
  dispatch,
  onStart,
}: {
  names: readonly string[];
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
  focus: boolean;
  dispatch: Dispatch<Action>;
  onStart: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const categoriesDialog = useRef<HTMLDialogElement>(null);
  const gamesDialog = useRef<HTMLDialogElement>(null);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const scanDialog = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState("");
  const missing = MIN_PLAYERS - names.length;
  const sorted = decks.filter((d) => SORTED.includes(d.game));
  /** A round of the quiz alone is a question. */
  const unit = games.every((g) => g === "quiz" || g === "picture" || g === "common") ? "question" : "tour";
  const shown = sorting(games);
  const on = shown.filter((c) => categories.includes(c)).length;
  const all = on === shown.length;
  const full = names.length >= MAX_PLAYERS;

  let startLabel = "C'est parti";
  if (!available) startLabel = "Rien à jouer";
  if (loading) startLabel = "Ça arrive…";
  else if (names.length === 1) startLabel = "Jouer en solo";
  if (missing > 0) startLabel = "Ajoute un joueur";

  function add(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = input.current!.value.trim();
    if (canAdd(names, name)) {
      dispatch({ type: "add", name });
      setAdded(name);
    }
    input.current!.value = "";
    input.current!.focus();
  }

  /** A tap on a glass takes its level out of the game, or back in. The last one only shakes. */
  function toggle(e: MouseEvent<HTMLButtonElement>, level: Level) {
    if (levels.length > 1 || levels[0] !== level) dispatch({ type: "level", level });
    else shake(e.currentTarget);
  }

  return (
    <Screen id="setup" focus={focus}>
      <div className="scroll">
        <div className="col">
          <div>
            <Logo />
            <p className="lead">{MODES[mode].lead}</p>
          </div>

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

          <div className="block">
            <label className="lab" htmlFor="nameIn">
              Qui joue ?
            </label>
            <form className="add" id="addForm" autoComplete="off" onSubmit={add}>
              <input
                ref={input}
                id="nameIn"
                type="text"
                maxLength={16}
                disabled={full}
                placeholder={full ? "Complet" : "Prénom"}
              />
              <button type="submit">Ajouter</button>
            </form>
            <ul className="chips" id="chips">
              {names.map((name) => (
                <li key={name} className={name === added ? "new" : undefined}>
                  <button
                    type="button"
                    aria-label={`Retirer ${name}`}
                    onClick={() => dispatch({ type: "remove", name })}
                  >
                    {name}
                    <svg
                      aria-hidden
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="var(--mute)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M2 2 L10 10 M10 2 L2 10" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>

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
                    ? `${games.length} sur ${GAMES.length}`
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
            <div className="links">
              <button
                className="link more"
                id="openSettings"
                type="button"
                aria-haspopup="dialog"
                onClick={() => openSheet(settingsDialog.current!)}
              >
                Plus de réglages
              </button>
              <button
                className="link"
                id="openScan"
                type="button"
                aria-haspopup="dialog"
                onClick={() => openSheet(scanDialog.current!)}
              >
                Scanner un QR code
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="dock">
        <Cta id="go" disabled={missing > 0 || loading || !available} onClick={onStart}>
          {startLabel}
        </Cta>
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
      <SettingsDialog ref={settingsDialog} />
      <ScanDialog ref={scanDialog} />
      <GamesDialog
        ref={gamesDialog}
        games={games}
        decks={loading ? [] : decks}
        players={names.length}
        dispatch={dispatch}
      />
    </Screen>
  );
}
