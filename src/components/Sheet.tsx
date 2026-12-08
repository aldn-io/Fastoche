"use client";

import type { ReactNode, RefObject } from "react";
import { later } from "@/lib/motion";

/** A panel that slides up from the bottom. Opened with `ref.current.showModal()`. */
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
          <h2 className="big" id={`${id}Title`}>
            {title}
          </h2>
          {action}
        </div>
        {children}
        <button className="cta" type="button" onClick={close}>
          C&apos;est bon
        </button>
        {footer}
      </div>
    </dialog>
  );
}
