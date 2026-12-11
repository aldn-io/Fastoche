"use client";

import { type Dispatch, Fragment, type RefObject } from "react";
import { COPY } from "@/i18n";
import { EVENT_KINDS, type EventKind, type EventSettings } from "@/game/events";
import { ALBUMS, CATEGORIES, type Category, EVERY, type GameId, SOURCES } from "@/game/rules";
import type { Action } from "@/game/state";
import { useLang } from "@/lib/settings";
import { capitalize } from "@/lib/text";
import { Sheet } from "./Sheet";

/** The sheet where categories are switched on and off. */
export function CategoriesDialog({
  ref,
  categories,
  adult,
  adultGames,
  events,
  shown,
  available,
  dispatch,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  categories: readonly Category[];
  adult: boolean;
  /** Whether a game switched on has adult cards: the quiz, who's first, pictures or in common. */
  adultGames: boolean;
  /** The passive events that can start between rounds; left out, none are offered (the rooms). */
  events?: EventSettings;
  /** The ones the games switched on use: the questions', the albums of pictures, or both. */
  shown: readonly Category[];
  /** Questions left with the levels and categories chosen; null until they are loaded. */
  available: number | null;
  dispatch: Dispatch<Action>;
}) {
  const t = COPY[useLang()];
  const s = t.categoriesSheet;
  const name = (c: Category) => capitalize(t.categories[c]);
  const cut = (...games: GameId[]) => s.cut(games.map((g) => t.games[g].name));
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
              {name(c)}
            </button>
          ))}
        </div>
        {off.length > 0 && (
          <p className="why">
            {off.length < list.length ? `${t.list(off.map(name))}\u00a0: ${why[0].toLowerCase()}${why.slice(1)}` : why}
          </p>
        )}
      </>
    );
  };

  const toggleEvent = ({ kinds }: EventSettings, kind: EventKind) =>
    dispatch({ type: "events", events: { kinds: EVENT_KINDS.filter((k) => kinds.includes(k) !== (k === kind)) } });
  const allEvents = events?.kinds.length === EVENT_KINDS.length;

  return (
    <Sheet
      ref={ref}
      id="categories"
      title={t.setup.categoriesTitle}
      action={
        <button
          className="link"
          type="button"
          onClick={() => dispatch({ type: "categories", categories: every(!all) })}
        >
          {all ? s.removeAll : s.restoreAll}
        </button>
      }
      footer={
        <p className="credits">
          {s.creditQuestions}{" "}
          {Object.values(SOURCES).map(({ name, licence, url }, i) => (
            <Fragment key={url}>
              {i > 0 && ", "}
              <a href={url} target="_blank" rel="noreferrer">
                {name}
              </a>{" "}
              ({t.licences[licence] ?? licence})
            </Fragment>
          ))}
          .
          {shown.includes(ALBUMS[0]) && (
            <>
              {" "}
              {s.creditPictures}{" "}
              <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer">
                Wikimedia Commons
              </a>
              {s.creditEach}{" "}
              <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
                {s.creditMaps}
              </a>{" "}
              ({s.publicDomain}).
            </>
          )}{" "}
          {s.creditFigures}{" "}
          <a href="https://data.worldbank.org/" target="_blank" rel="noreferrer">
            {s.bank}
          </a>{" "}
          (CC BY 4.0).
        </p>
      }
    >
      {section(CATEGORIES, cut("quiz", "first"))}
      <p className="lab album">{s.pictures}</p>
      {section(ALBUMS, shown.includes(ALBUMS[0]) ? cut("picture") : cut("picture", "common"))}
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
          <b>{s.adult}</b>
          <small>{s.adultAbout}</small>
        </span>
        <i aria-hidden />
      </button>
      {!adultGames && (
        <p className="why">{cut("quiz", "first", "picture", "common")}</p>
      )}
      {events && (
        <>
          <div className="lab album events-head">
            {t.events.title}
            {events.on && (
              <button
                className="link"
                type="button"
                onClick={() => dispatch({ type: "events", events: { kinds: allEvents ? [] : EVENT_KINDS } })}
              >
                {allEvents ? s.removeAll : s.restoreAll}
              </button>
            )}
          </div>
          <div className={events.on ? "cats" : "cats off"} id="eventKinds">
            {EVENT_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                disabled={!events.on}
                aria-pressed={events.kinds.includes(kind)}
                onClick={() => toggleEvent(events, kind)}
              >
                {t.events.kinds[kind].name}
              </button>
            ))}
          </div>
          {!events.on && <p className="why">{s.cut([t.events.title])}</p>}
        </>
      )}
      <p id="catCount" aria-live="polite">
        {available === null ? s.loading : s.available(available)}
      </p>
    </Sheet>
  );
}
