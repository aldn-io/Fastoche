"use client";

import { useEffect, useMemo, useReducer } from "react";
import { COPY } from "@/i18n";
import { ASKING, countCards, deal, decks, isChoice, NIGHT, playableCount } from "@/game/rules";
import { rollDice } from "@/game/events";
import { currentTurn, INITIAL, reducer } from "@/game/state";
import { THEMES } from "@/game/themes";
import { loadNames, saveNames } from "@/lib/names";
import { useQuestions } from "@/lib/questions";
import { settings } from "@/lib/settings";
import { followTilt } from "@/lib/tilt";
import { useMirror } from "@/party/phone";
import { EndScreen } from "./EndScreen";
import { EventScreen } from "./EventScreen";
import { GiveScreen } from "./GiveScreen";
import { PartyScreen } from "./PartyScreen";
import { QuestionScreen } from "./QuestionScreen";
import { RaceScreen } from "./RaceScreen";
import { SetupScreen } from "./SetupScreen";
import { Glass } from "./ui";
import { MissScreen, WinScreen } from "./VerdictScreens";

export function Game() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const { screen, names, games, levels, categories, adult } = state;
  const questions = useQuestions();
  // Opened from a big screen's QR code: it shows this game too.
  const leave = useMirror(state);

  useEffect(() => {
    dispatch({ type: "restore", names: loadNames() });
  }, []);
  useEffect(() => {
    if (names !== INITIAL.names) saveNames(names);
  }, [names]);

  // Thousands of questions to go through: only when a choice changes, not at every round.
  const chosen = useMemo(
    () => decks(games, questions ?? [], THEMES, levels, categories, names.length, adult),
    [games, questions, levels, categories, names.length, adult],
  );
  const available = useMemo(() => countCards(chosen), [chosen]);
  const loading = !questions && games.some((g) => ASKING.includes(g));
  const count = loading ? state.count : playableCount(available, state.count);
  const turn = screen === "play" ? currentTurn(state) : null;
  const start = () => {
    followTilt();
    const turns = deal(chosen, count, state.seen);
    // Fetched now, so that none is still loading when its question shows.
    for (const { card } of turns)
      if ("category" in card) for (const image of card.images ?? (card.image ? [card.image] : [])) new Image().src = image.src;
    dispatch({ type: "start", turns, lang: settings().lang, dice: rollDice(turns.length) });
  };
  const next = () => dispatch({ type: "next" });

  const t = COPY[state.lang];

  return (
    <>
      {screen === "setup" && (
        <SetupScreen
          onLeave={leave}
          names={names}
          mode={state.mode}
          games={state.games}
          decks={chosen}
          levels={state.levels}
          count={count}
          categories={state.categories}
          adult={adult}
          events={state.events}
          available={available}
          loading={loading}
          focus={state.players.length > 0}
          dispatch={dispatch}
          onStart={start}
        />
      )}
      {(screen === "event" || screen === "linked") && (
        <EventScreen key={screen} state={state} dispatch={dispatch} />
      )}
      {turn && isChoice(turn) && <QuestionScreen state={state} turn={turn} dispatch={dispatch} />}
      {turn?.game === "first" && (
        <RaceScreen key={state.turn} state={state} turn={turn} dispatch={dispatch} />
      )}
      {turn && !isChoice(turn) && turn.game !== "first" && (
        <PartyScreen key={state.turn} state={state} turn={turn} dispatch={dispatch} />
      )}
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
        <Glass full={0.6} color={NIGHT} height={150} />
        <div>
          <p className="big">{t.upright}</p>
          <p>{t.turnPhone}</p>
        </div>
      </div>
    </>
  );
}
