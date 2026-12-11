"use client";

import { type Dispatch, useEffect, useRef, useState } from "react";
import { COPY } from "@/i18n";
import { announcement } from "@/game/announce";
import { EVENT_COLOR } from "@/game/events";
import { CREAM, NIGHT } from "@/game/rules";
import type { Action, State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";
import { GameIcon } from "./GameIcon";
import { TopBar } from "./TopBar";
import { FitName, FitTitle, Screen, Wet } from "./ui";
import { roundLabel } from "./VerdictScreens";

/**
 * Outside the rounds: the event that starts, the ones that end, or the sips that links moved. Laid
 * out like a round, the glass full, or emptied under the text when events only end.
 */
export function EventScreen({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { kind, full, title, about, note, also } = announcement(state);
  const color = EVENT_COLOR[kind];
  // An event starts before the round it leads to; the sips moved still belong to the one before.
  const linked = state.screen === "linked";
  // A double tap on the button before must not skip the announcement.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 800);
    return () => clearTimeout(timer);
  }, []);

  useMeasure(() => {
    const node = screen.current!;
    const [above, below] = (full ? [".top", "#who"] : ["#ask", ".acts"]).map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, full ? 5 : 2), above, below));
  });

  return (
    <Screen ref={screen} id="play" lang={state.lang} className="event">
      <div className="col">
        <TopBar state={state} ink={NIGHT} dispatch={dispatch} />
        <FitTitle id="who">
          <GameIcon game={kind} dry={color} wet={NIGHT} />
          <Wet dry={color} wet={NIGHT}>
            {title}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          {about.map(({ names, text }, i) => (
            <div key={i}>
              <ul className={about.length > 1 ? "racing many" : "racing"}>
                {names.map((name) => (
                  <li key={name}>
                    <FitName>
                      <Wet dry={CREAM} wet={NIGHT}>
                        {name}
                      </Wet>
                    </FitName>
                  </li>
                ))}
              </ul>
              <p className="say">
                <Wet dry={CREAM} wet={NIGHT}>
                  {text}
                </Wet>
              </p>
            </div>
          ))}
          {note && (
            <p className="rule">
              <Wet dry={CREAM} wet={NIGHT}>
                {note}
              </Wet>
            </p>
          )}
        </div>
        {also.length > 0 && (
          <p id="pass">
            <b>
              <Wet dry={CREAM} wet={NIGHT}>{`${t.events.ended}.`}</Wet>
            </b>{" "}
            <Wet dry={CREAM} wet={NIGHT}>
              {also.join(" ")}
            </Wet>
          </p>
        )}
        <div className="answers acts">
          <button type="button" id="eventGo" disabled={!ready} onClick={() => dispatch({ type: linked ? "next" : "go" })}>
            <FitName>{roundLabel(state, linked ? state.turn + 1 : state.turn)}</FitName>
          </button>
        </div>
      </div>
    </Screen>
  );
}
