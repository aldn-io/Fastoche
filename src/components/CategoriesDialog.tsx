"use client";

import { type Dispatch, Fragment, type RefObject } from "react";
import { ALBUMS, CATEGORIES, type Category, EVERY, SOURCES } from "@/game/rules";
import type { Action } from "@/game/state";
import { plural } from "@/lib/text";
import { Sheet } from "./Sheet";

/** The sheet where categories are switched on and off. */
export function CategoriesDialog({
  ref,
  categories,
  shown,
  available,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  categories: readonly Category[];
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
  const buttons = (list: readonly Category[]) =>
    list.map((c) => (
      <button key={c} type="button" aria-pressed={categories.includes(c)} onClick={() => toggle(c)}>
        {c}
      </button>
    ));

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
              Drapeaux de{" "}
              <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer">
                Wikimedia Commons
              </a>
              , cartes de{" "}
              <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
                Natural Earth
              </a>{" "}
              (domaine public).
            </>
          )}
        </p>
      }
    >
      {shown.includes(CATEGORIES[0]) && <div className="cats">{buttons(CATEGORIES)}</div>}
      {shown.includes(ALBUMS[0]) && (
        <>
          <p className="lab album">Images</p>
          <div className="cats">{buttons(ALBUMS)}</div>
        </>
      )}
      <p id="catCount" aria-live="polite">
        {available === null
          ? "Les questions arrivent…"
          : `${available ? plural(available, "question") : "Aucune question"} avec ces choix.`}
      </p>
    </Sheet>
  );
}
