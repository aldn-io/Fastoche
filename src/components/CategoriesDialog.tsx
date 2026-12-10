"use client";

import { type Dispatch, Fragment, type RefObject } from "react";
import { COPY } from "@/game/copy";
import { ALBUMS, CATEGORIES, type Category, EVERY, SOURCES } from "@/game/rules";
import type { Action } from "@/game/state";
import { plural } from "@/lib/text";
import { Sheet } from "./Sheet";

/** The sheet where categories are switched on and off. */
export function CategoriesDialog({
  ref,
  categories,
  adult,
  adultGames,
  shown,
  available,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  categories: readonly Category[];
  adult: boolean;
  /** Whether a game switched on has adult cards: the quiz, Qui le premier, Images or Point commun. */
  adultGames: boolean;
  /** The ones the games switched on use: the questions', the albums of Images, or both. */
  shown: readonly Category[];
  /** Questions left with the levels and categories chosen; null until they are loaded. */
  available: number | null;
  dispatch: Dispatch<Action>;
}) {
  const all = shown.every((c) => categories.includes(c));
  // Those of the games switched off are kept as they are.
  const every = (on: boolean) => EVERY.filter((c) => (shown.includes(c) ? on : categories.includes(c)));
  const toggle = (c: Category) =>
    dispatch({ type: "categories", categories: EVERY.filter((x) => categories.includes(x) !== (x === c)) });
  /** What the games switched off use stays in sight, greyed, with why. */
  const section = (list: readonly Category[], why: string) => {
    const off = list.filter((c) => !shown.includes(c));
    return (
      <>
        <div className={off.length === list.length ? "cats off" : "cats"}>
          {list.map((c) => (
            <button
              key={c}
              type="button"
              className={off.includes(c) && off.length < list.length ? "off" : undefined}
              disabled={off.includes(c)}
              aria-pressed={categories.includes(c)}
              onClick={() => toggle(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {off.length > 0 && (
          <p className="why">{off.length < list.length ? `${off.join(" et ")}\u00a0: ${why[0].toLowerCase()}${why.slice(1)}` : why}</p>
        )}
      </>
    );
  };

  return (
    <Sheet
      ref={ref}
      id="categories"
      title="Catégories"
      action={
        <button
          className="link"
          type="button"
          onClick={() => dispatch({ type: "categories", categories: every(!all) })}
        >
          {all ? "Tout enlever" : "Tout remettre"}
        </button>
      }
      footer={
        <p className="credits">
          Questions de Fastoche, ou traduites et adaptées de{" "}
          {Object.values(SOURCES).map(({ name, licence, url }, i) => (
            <Fragment key={url}>
              {i > 0 && ", "}
              <a href={url} target="_blank" rel="noreferrer">
                {name}
              </a>{" "}
              ({licence})
            </Fragment>
          ))}
          .
          {shown.includes(ALBUMS[0]) && (
            <>
              {" "}
              Drapeaux et photos de{" "}
              <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer">
                Wikimedia Commons
              </a>
              , avec l&apos;auteur et la licence de chaque photo sous sa réponse ; cartes de{" "}
              <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
                Natural Earth
              </a>{" "}
              (domaine public).
            </>
          )}
        </p>
      }
    >
      {section(CATEGORIES, `Pour ${COPY.fr.games.quiz.name} et ${COPY.fr.games.first.name}, coupés dans Jeux.`)}
      <p className="lab album">Images</p>
      {section(
        ALBUMS,
        shown.includes(ALBUMS[0])
          ? `Pour ${COPY.fr.games.picture.name}, coupé dans Jeux.`
          : `Pour ${COPY.fr.games.picture.name} et ${COPY.fr.games.common.name}, coupés dans Jeux.`,
      )}
      {/* A switch, as in the phone's settings: it is not a subject like the others. */}
      <button
        type="button"
        id="adult"
        role="switch"
        className="toggle"
        disabled={!adultGames}
        aria-checked={adult}
        onClick={() => dispatch({ type: "adult", adult: !adult })}
      >
        <span>
          <b>Questions +18</b>
          <small>Un tour sur quatre. Des questions pour adultes, et des acteurs et actrices X en images.</small>
        </span>
        <i aria-hidden />
      </button>
      {!adultGames && (
        <p className="why">{`Pour ${COPY.fr.games.quiz.name}, ${COPY.fr.games.first.name}, ${COPY.fr.games.picture.name} et ${COPY.fr.games.common.name}, coupés dans Jeux.`}</p>
      )}
      <p id="catCount" aria-live="polite">
        {available === null
          ? "Les questions arrivent…"
          : `${available ? plural(available, "question") : "Aucune question"} avec ces choix.`}
      </p>
    </Sheet>
  );
}
