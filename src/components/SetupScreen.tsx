"use client";

import { type Dispatch, type SubmitEvent, useRef, useState } from "react";
import {
  type Category,
  type Deck,
  type GameId,
  type Level,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type ModeId,
} from "@/game/rules";
import type { EventSettings } from "@/game/events";
import { type Action, canAdd } from "@/game/state";
import { COPY } from "@/i18n";
import { useLang } from "@/lib/settings";
import { GameSettings } from "./GameSettings";
import { ScanDialog } from "./ScanDialog";
import { SettingsDialog } from "./SettingsDialog";
import { openSheet } from "./Sheet";
import { Cta, Logo, Screen } from "./ui";

export function SetupScreen({
  onLeave,
  names,
  mode,
  games,
  decks,
  levels,
  count,
  categories,
  adult,
  events,
  available,
  loading,
  focus,
  dispatch,
  onStart,
}: {
  names: readonly string[];
  /** Linked to a big screen: how to leave it. */
  onLeave: (() => void) | null;
  mode: ModeId;
  games: readonly GameId[];
  /** What each of these games can be played with. */
  decks: readonly Deck[];
  levels: readonly Level[];
  count: number;
  categories: readonly Category[];
  adult: boolean;
  events: EventSettings;
  /** Rounds there can be with the choices made. */
  available: number;
  /** The questions are still on their way. */
  loading: boolean;
  focus: boolean;
  dispatch: Dispatch<Action>;
  onStart: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const scanDialog = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState("");
  const missing = MIN_PLAYERS - names.length;
  const full = names.length >= MAX_PLAYERS;

  const t = COPY[useLang()];
  let startLabel = t.setup.start;
  if (!available) startLabel = t.setup.nothing;
  if (loading) startLabel = t.setup.loading;
  else if (names.length === 1) startLabel = t.setup.solo;
  if (missing > 0) startLabel = t.setup.needPlayer;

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

  return (
    <Screen id="setup" focus={focus}>
      <div className="scroll">
        <div className="col">
          <div>
            <Logo />
            <p className="lead">{t.modes[mode].lead}</p>
          </div>

          <GameSettings
            mode={mode}
            games={games}
            decks={decks}
            levels={levels}
            count={count}
            categories={categories}
            adult={adult}
            events={events}
            available={available}
            loading={loading}
            players={names.length}
            dispatch={dispatch}
            middle={
          <div className="block">
            <label className="lab" htmlFor="nameIn">
              {t.setup.who}
            </label>
            <form className="add" id="addForm" autoComplete="off" onSubmit={add}>
              <input
                ref={input}
                id="nameIn"
                type="text"
                maxLength={16}
                disabled={full}
                placeholder={full ? t.setup.full : t.setup.name}
              />
              <button type="submit">{t.setup.add}</button>
            </form>
            <ul className="chips" id="chips">
              {names.map((name) => (
                <li key={name} className={name === added ? "new" : undefined}>
                  <button
                    type="button"
                    aria-label={t.setup.remove(name)}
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
            }
          >
            <div className="links">
              <button
                className="link more"
                id="openSettings"
                type="button"
                aria-haspopup="dialog"
                onClick={() => openSheet(settingsDialog.current!)}
              >
                {t.setup.more}
              </button>
              {onLeave ? (
                <button className="link" id="leave" type="button" onClick={onLeave}>
                  {t.setup.leave}
                </button>
              ) : (
                <button
                  className="link"
                  id="openScan"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openSheet(scanDialog.current!)}
                >
                  {t.setup.join}
                </button>
              )}
            </div>
          </GameSettings>
        </div>
      </div>
      <div className="dock">
        <Cta id="go" disabled={missing > 0 || loading || !available} onClick={onStart}>
          {startLabel}
        </Cta>
      </div>
      <SettingsDialog ref={settingsDialog} />
      <ScanDialog ref={scanDialog} />
    </Screen>
  );
}
