"use client";

import { useEffect, useReducer } from "react";
import { COPY } from "@/game/copy";
import { QUESTIONS } from "@/game/questions";
import { choose, deal, NUIT, playableCount } from "@/game/rules";
import { INITIAL, reducer } from "@/game/state";
import { loadNames, saveNames } from "@/lib/names";
import { followTilt } from "@/lib/tilt";
import { EndScreen } from "./EndScreen";
import { GiveScreen } from "./GiveScreen";
import { QuestionScreen } from "./QuestionScreen";
import { SetupScreen } from "./SetupScreen";
import { Glass } from "./ui";
import { MissScreen, WinScreen } from "./VerdictScreens";

export function Game() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const { screen, names } = state;

  useEffect(() => {
    dispatch({ type: "restore", names: loadNames() });
  }, []);
  useEffect(() => {
    if (names !== INITIAL.names) saveNames(names);
  }, [names]);

  const pool = choose(QUESTIONS, state.levels, state.categories);
  const count = playableCount(pool.length, state.count);
  const start = () => {
    followTilt();
    dispatch({ type: "start", turns: deal(pool, count, state.seen) });
  };
  const next = () => dispatch({ type: "next" });

  const t = COPY[state.lang];

  return (
    <>
      <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
        <clipPath id="inside">
          <path d="M6 4 L14 96 H66 L74 4 Z" />
        </clipPath>
      </svg>
      {screen === "setup" && (
        <SetupScreen
          names={names}
          mode={state.mode}
          levels={state.levels}
          count={count}
          categories={state.categories}
          available={pool.length}
          focus={state.players.length > 0}
          dispatch={dispatch}
          onStart={start}
        />
      )}
      {screen === "question" && <QuestionScreen state={state} dispatch={dispatch} />}
      {screen === "miss" && <MissScreen state={state} onNext={next} />}
      {screen === "win" && <WinScreen state={state} onNext={next} />}
      {screen === "give" && (
        <GiveScreen state={state} onGive={(given) => dispatch({ type: "give", given })} />
      )}
      {screen === "end" && (
        <EndScreen state={state} onAgain={start} onEdit={() => dispatch({ type: "edit" })} />
      )}
      {/* Browsers do not let a page lock its orientation: on its side, a phone shows this instead. */}
      <div id="upright" lang={state.lang}>
        <Glass full={0.6} color={NUIT} height={150} />
        <div>
          <p className="big">{t.upright}</p>
          <p>{t.turnPhone}</p>
        </div>
      </div>
    </>
  );
}
