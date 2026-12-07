"use client";

import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { QUESTIONS } from "@/game/questions";
import { choose, deal, playableCount } from "@/game/rules";
import { INITIAL, reducer } from "@/game/state";
import { loadNames, saveNames } from "@/lib/names";
import { sea } from "@/lib/sea";
import { EndScreen } from "./EndScreen";
import { GiveScreen } from "./GiveScreen";
import { QuestionScreen } from "./QuestionScreen";
import { SetupScreen } from "./SetupScreen";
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
  const start = () => dispatch({ type: "start", turns: deal(pool, count, state.seen) });
  const next = () => dispatch({ type: "next" });

  return (
    <>
      {/* First, so that the liquid is ready when a screen measures itself. */}
      <SeaCanvas />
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
    </>
  );
}

function SeaCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const detach = sea.attach(canvas.current!);
    const touch = (e: PointerEvent) => sea.kick(e.clientX / innerWidth, 25);
    addEventListener("pointerdown", touch);
    return () => {
      removeEventListener("pointerdown", touch);
      detach();
    };
  }, []);
  return <canvas ref={canvas} id="sea" aria-hidden />;
}
