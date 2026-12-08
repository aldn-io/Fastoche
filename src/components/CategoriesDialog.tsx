"use client";

import { type Dispatch, Fragment, type RefObject } from "react";
import { CATEGORIES, type Category, SOURCES } from "@/game/rules";
import type { Action } from "@/game/state";
import { plural } from "@/lib/text";
import { Sheet } from "./Sheet";

/** The sheet where categories are switched on and off. */
export function CategoriesDialog({
  ref,
  categories,
  available,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  categories: readonly Category[];
  /** Questions left with the levels and categories chosen; null until they are loaded. */
  available: number | null;
  dispatch: Dispatch<Action>;
}) {
  const all = categories.length === CATEGORIES.length;

  return (
    <Sheet
      ref={ref}
      id="categories"
      title="Catégories"
      action={
        <button
          className="link"
          type="button"
          onClick={() => dispatch({ type: "categories", categories: all ? [] : CATEGORIES })}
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
        </p>
      }
    >
      <div className="cats">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={categories.includes(c)}
            onClick={() =>
              dispatch({
                type: "categories",
                categories: CATEGORIES.filter((x) => categories.includes(x) !== (x === c)),
              })
            }
          >
            {c}
          </button>
        ))}
      </div>
      <p id="catCount" aria-live="polite">
        {available === null
          ? "Les questions arrivent…"
          : `${available ? plural(available, "question") : "Aucune question"} avec ces choix.`}
      </p>
    </Sheet>
  );
}
