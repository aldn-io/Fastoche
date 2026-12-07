"use client";

import { type Dispatch, Fragment, type RefObject } from "react";
import { CATEGORIES, type Category, SOURCES } from "@/game/rules";
import type { Action } from "@/game/state";
import { later } from "@/lib/motion";
import { plural } from "@/lib/text";

/** The sheet where categories are switched on and off. Opened with `ref.current.showModal()`. */
export function CategoriesDialog({
  ref,
  categories,
  available,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  categories: readonly Category[];
  /** Questions left with the levels and categories chosen. */
  available: number;
  dispatch: Dispatch<Action>;
}) {
  const all = categories.length === CATEGORIES.length;

  /** Slides the sheet down, then closes it (.closing in globals.css lasts as long). */
  function close() {
    const dialog = ref.current!;
    dialog.classList.add("closing");
    later(150, () => {
      dialog.close();
      dialog.classList.remove("closing");
    });
  }

  return (
    <dialog
      ref={ref}
      id="categories"
      aria-labelledby="catTitle"
      // The sheet's content covers it whole: a click on the dialog itself is on the backdrop.
      onClick={(e) => e.target === e.currentTarget && close()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="sheet">
        <div className="top">
          <h2 className="big" id="catTitle">
            Catégories
          </h2>
          <button
            className="link"
            type="button"
            onClick={() => dispatch({ type: "categories", categories: all ? [] : CATEGORIES })}
          >
            {all ? "Tout enlever" : "Tout remettre"}
          </button>
        </div>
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
          {available ? plural(available, "question") : "Aucune question"} avec ces choix.
        </p>
        <button className="cta" type="button" onClick={close}>
          C&apos;est bon
        </button>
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
      </div>
    </dialog>
  );
}
