"use client";

import type { ReactNode, RefObject } from "react";
import { COPY } from "@/i18n";
import { later } from "@/lib/motion";
import { useLang } from "@/lib/settings";

/**
 * Opens a sheet with the focus on its title. Left alone, the browser gives it to the first button,
 * and Safari outlines that one even after a tap.
 */
export function openSheet(dialog: HTMLDialogElement) {
  dialog.showModal();
  dialog.querySelector("h2")!.focus({ preventScroll: true });
}

/** A panel that slides up from the bottom. Opened with `openSheet`. */
export function Sheet({
  ref,
  id,
  title,
  action,
  children,
  footer,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  id: string;
  title: string;
  /** Next to the title. */
  action?: ReactNode;
  children: ReactNode;
  /** Under the button that closes it. */
  footer?: ReactNode;
}) {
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
      id={id}
      aria-labelledby={`${id}Title`}
      // The sheet's content covers it whole: a click on the dialog itself is on the backdrop.
      onClick={(e) => e.target === e.currentTarget && close()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="sheet">
        <div className="top">
          <h2 className="big" id={`${id}Title`} tabIndex={-1}>
            {title}
          </h2>
          {action}
        </div>
        {children}
        <button className="cta" type="button" onClick={close}>
          {COPY[useLang()].close}
        </button>
        {footer}
      </div>
    </dialog>
  );
}
