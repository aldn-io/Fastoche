"use client";

import { type Dispatch, type MouseEvent, type SubmitEvent, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import {
  CATEGORIES,
  type Category,
  COUNTS,
  type Level,
  LEVEL,
  LEVELS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MODE_IDS,
  MODES,
  type ModeId,
} from "@/game/rules";
import { type Action, canAdd } from "@/game/state";
import { isCalm } from "@/lib/motion";
import { plural } from "@/lib/text";
import { CategoriesDialog } from "./CategoriesDialog";
import { Cta, Glass, Logo, Screen, vars } from "./ui";

export function SetupScreen({
  names,
  mode,
  levels,
  count,
  categories,
  available,
  focus,
  dispatch,
  onStart,
}: {
  names: readonly string[];
  mode: ModeId;
  levels: readonly Level[];
  count: number;
  categories: readonly Category[];
  /** Questions left with the levels and categories chosen. */
  available: number;
  focus: boolean;
  dispatch: Dispatch<Action>;
  onStart: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState("");
  const missing = MIN_PLAYERS - names.length;
  const all = categories.length === CATEGORIES.length;
  const full = names.length >= MAX_PLAYERS;

  let startLabel = "C'est parti";
  if (!available) startLabel = "Aucune question";
  if (missing > 0) startLabel = `Ajoute ${plural(missing, "joueur")}`;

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
    else if (!isCalm())
      e.currentTarget.animate(
        [0, -6, 6, -6, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        260,
      );
  }

  return (
    <Screen id="setup" focus={focus}>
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
            Combien de questions ?
          </span>
          <div className="seg" id="seg" role="group" aria-labelledby="countLab">
            {COUNTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={c === count}
                disabled={c > available}
                onClick={() => dispatch({ type: "count", count: c })}
              >
                {c}
              </button>
            ))}
          </div>
          <button
            className="open"
            id="openCats"
            type="button"
            aria-haspopup="dialog"
            onClick={() => dialog.current!.showModal()}
          >
            Catégories
            <span>{all ? "toutes" : `${categories.length} sur ${CATEGORIES.length}`}</span>
          </button>
          {available < COUNTS[0] && available > 0 && (
            <p>Seulement {plural(available, "question")} avec ces choix.</p>
          )}
        </div>

        <Cta id="go" className="push" disabled={missing > 0 || !available} onClick={onStart}>
          {startLabel}
        </Cta>
      </div>
      <CategoriesDialog
        ref={dialog}
        categories={categories}
        available={available}
        dispatch={dispatch}
      />
    </Screen>
  );
}
