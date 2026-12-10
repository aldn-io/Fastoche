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
  /** Whether a game switched on has adult cards: Images or Point commun, for now. */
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
  /** A section of the games switched off stays in sight, greyed, with why. */
  const section = (list: readonly Category[], why: string) => {
    const off = !shown.includes(list[0]);
    return (
      <>
        <div className={off ? "cats off" : "cats"}>
          {list.map((c) => (
            <button
              key={c}
              type="button"
              disabled={off}
              aria-pressed={categories.includes(c)}
              onClick={() => toggle(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {off && <p className="why">{why}</p>}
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
      {section(ALBUMS, `Pour ${COPY.fr.games.picture.name}, coupé dans Jeux.`)}
      <p className="lab album">Pour adultes</p>
      <div className={adultGames ? "cats" : "cats off"}>
        <button
          type="button"
          id="adult"
          disabled={!adultGames}
          aria-pressed={adult}
          onClick={() => dispatch({ type: "adult", adult: !adult })}
        >
          +18
        </button>
      </div>
      <p className="why">
        {adultGames
          ? "Un tour sur quatre pour adultes. Pour l'instant : acteurs et actrices X dans Images et Point commun."
          : `Pour ${COPY.fr.games.picture.name} et ${COPY.fr.games.common.name}, coupés dans Jeux.`}
      </p>
      <p id="catCount" aria-live="polite">
        {available === null
          ? "Les questions arrivent…"
          : `${available ? plural(available, "question") : "Aucune question"} avec ces choix.`}
      </p>
    </Sheet>
  );
}
