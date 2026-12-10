"use client";

import { type Dispatch, useEffect, useRef, useState } from "react";
import { COPY, type PartyId } from "@/game/copy";
import { CLOCK, CREME, isShared, LEVEL, MUTE, RIGHT, type Turn } from "@/game/rules";
import { type Action, currentPlayer, opener, stake, type State } from "@/game/state";
import { useAwake, useClock } from "@/lib/clock";
import { between, mark, useMeasure } from "@/lib/layout";
import { later } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { allowSound, boom, tick } from "@/lib/sound";
import { capitalize, tidy } from "@/lib/text";
import { showClock, showStep } from "@/party/phone";
import { giveAnswer } from "./answer";
import { GameIcon } from "./GameIcon";
import { PickScreen } from "./PickScreen";
import { TopBar } from "./TopBar";
import { FitTitle, Screen, Ticks, Wet } from "./ui";

export type PartyTurn = Extract<Turn, { game: PartyId }>;

/** The two elements the surface passes between, for each stake. */
const GAPS: Record<number, [string, string]> = {
  5: [".top", "#who"],
  4: ["#who", "#player"],
  3: ["#ask", ".acts"],
  2: ["#ask", ".acts"],
  1: [".acts", "#stake"],
};

/** The potato blows up at random between these, in milliseconds. */
const FUSE = [15_000, 40_000];

interface Props {
  state: State;
  turn: PartyTurn;
  dispatch: Dispatch<Action>;
}

/**
 * A round of any game but the quiz. Each goes through some of these steps:
 * - 7 secondes: ready, run;
 * - Patate chaude: ready, run, pick (who was holding the phone);
 * - Juste chiffre: ready, pick (who is the furthest off);
 * - Enchères: ready, pick (who made the highest bid), run.
 */
export function PartyScreen({ state, turn, dispatch }: Props) {
  const [step, setStep] = useState<"ready" | "run" | "pick">("ready");
  const { game } = turn;
  // The big screen, if there is one, follows the step.
  useEffect(() => showStep(state.turn, step), [state.turn, step]);
  useEffect(() => () => showStep(state.turn, "ready"), [state.turn]);

  if (step === "pick" && game !== "seconds")
    return (
      <PickScreen
        state={state}
        turn={turn}
        onPick={(players) => {
          if (game !== "bid") return dispatch({ type: "losers", players });
          allowSound();
          dispatch({ type: "bidder", player: players[0] });
          setStep("run");
        }}
      />
    );
  if (step === "run" && (game === "seconds" || game === "bid"))
    return <Dare state={state} turn={turn} dispatch={dispatch} />;
  if (step === "run" && game === "potato")
    return <Potato state={state} turn={turn} dispatch={dispatch} onBoom={() => setStep("pick")} />;
  return (
    <Ready
      state={state}
      turn={turn}
      dispatch={dispatch}
      onGo={() => {
        allowSound();
        setStep(game === "seconds" || game === "potato" ? "run" : "pick");
      }}
    />
  );
}

/** The rule of the game and what is at stake. Themes against the clock stay hidden until it runs. */
function Ready({ state, turn, dispatch, onGo }: Props & { onGo: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { game, card } = turn;
  const { color, ink } = LEVEL[card.level];
  const bright = ink === CREME ? CREME : color;
  const sips = stake(state);
  const { name } = currentPlayer(state);
  let who = t.turnOf(name);
  if (isShared(turn)) who = t.everyone;
  if (game === "potato") who = t.starts(name);
  if (game === "bid") who = t.starts(state.players[opener(state, state.turn)].name);
  let title = "";
  if (game === "figure") title = (card[state.lang] ?? card.fr).text;
  if (game === "bid") title = capitalize(card[state.lang]);

  useMeasure(() => {
    const node = screen.current!;
    const [above, below] = GAPS[sips].map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, sips), above, below));
  });

  return (
    <Screen ref={screen} id="play" lang={state.lang} className={`party s${sips}`}>
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="col">
        <TopBar state={state} ink={ink} dispatch={dispatch} />
        <FitTitle id="who">
          <GameIcon game={game} dry={bright} wet={ink} />
          <Wet dry={bright} wet={ink}>
            {t.games[game].name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <p className="say" id="player">
            <Wet dry={CREME} wet={ink}>
              {who}
            </Wet>
          </p>
          <p id="cat">
            <b>
              <Wet dry={CREME} wet={ink}>
                {t.levels[card.level]}
              </Wet>
            </b>
          </p>
          {title && (
            <h2 id="qtext" className={title.length > 52 ? "long" : undefined}>
              <Wet dry={CREME} wet={ink}>
                {tidy(title)}
              </Wet>
            </h2>
          )}
          <p className={title ? "rule" : "rule alone"}>
            <Wet dry={CREME} wet={ink}>
              {t.games[game].rule}
            </Wet>
          </p>
        </div>
        <div className="answers acts">
          <button type="button" id="partyGo" onClick={onGo}>
            {t.go[game]}
          </button>
        </div>
        <div id="stake">
          <Wet dry={bright} wet={ink}>
            {String(sips)}
          </Wet>
        </div>
      </div>
    </Screen>
  );
}

/** Naming things against the clock: the glass empties with it, then the others judge. */
function Dare({
  state,
  turn,
  dispatch,
}: Props & { turn: Extract<PartyTurn, { game: "seconds" | "bid" }> }) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { game, card } = turn;
  const { color, ink } = LEVEL[card.level];
  const bright = ink === CREME ? CREME : color;
  const total = CLOCK[game];
  const answered = state.picked !== null;
  const { left, started } = useClock(total, !answered);
  const theme = card[state.lang];
  useAwake(true);
  // The big screen, if there is one, shows the clock too.
  useEffect(
    () => showClock(state.turn, started && !answered ? { left, total } : null),
    [state.turn, left, total, started, answered],
  );
  useEffect(() => () => showClock(state.turn, null), [state.turn]);

  useMeasure(() => {
    if (answered) return;
    if (left) sea.pour(color, mark(screen.current!, (5 * left) / total));
    else sea.drain();
  });

  return (
    <Screen ref={screen} id="play" lang={state.lang} className="party" inert={answered}>
      <div className="col">
        <TopBar state={state} ink={ink} locked dispatch={dispatch} />
        <FitTitle id="who">
          <Wet dry={bright} wet={ink}>
            {currentPlayer(state).name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <h2 id="qtext">
            <Wet dry={CREME} wet={ink}>
              {tidy(game === "seconds" ? t.name(card.n, theme) : capitalize(theme))}
            </Wet>
          </h2>
        </div>
        <div className="answers acts">
          {[
            { label: t.done, choice: RIGHT, look: "good" },
            { label: t.failed, choice: 1, look: "bad" },
          ].map(({ label, choice, look }) => (
            <button
              key={choice}
              type="button"
              // Until the clock starts: a double tap on the last button must not judge.
              disabled={!started}
              className={choice === state.picked ? `pick ${look}` : undefined}
              onClick={() => giveAnswer(state, dispatch, choice)}
            >
              {label}
            </button>
          ))}
        </div>
        <div id="stake" role="timer">
          <Wet dry={bright} wet={ink}>
            {String(left)}
          </Wet>
        </div>
      </div>
    </Screen>
  );
}

/** The phone goes from hand to hand, boiling more and more, until it blows up. Nothing to tap. */
function Potato({
  state,
  turn,
  dispatch,
  onBoom,
}: Props & { turn: Extract<PartyTurn, { game: "potato" }>; onBoom: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { color, ink } = LEVEL[turn.card.level];
  const bright = ink === CREME ? CREME : color;
  const blowUp = useRef(onBoom);
  useAwake(true);

  useMeasure(() => sea.pour(color, mark(screen.current!, 2.5)));

  useEffect(() => {
    const [min, max] = FUSE;
    const start = performance.now();
    const end = min + Math.random() * (max - min);
    let timer = 0;
    const beat = () => {
      const time = performance.now() - start;
      if (time >= end) {
        boom();
        sea.flood(color);
        later(430, blowUp.current);
        return;
      }
      // Paced on the longest fuse, so that the beat never tells when this one ends.
      const heat = time / max;
      tick();
      sea.kick(Math.random(), 30 + 120 * heat);
      timer = window.setTimeout(beat, 700 - 450 * heat);
    };
    beat();
    return () => clearTimeout(timer);
  }, [color]);

  return (
    <Screen ref={screen} id="play" lang={state.lang} className="party">
      <div className="col">
        <TopBar state={state} ink={ink} locked dispatch={dispatch} />
        <FitTitle id="who">
          <Wet dry={bright} wet={ink}>
            {t.games.potato.name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <h2 id="qtext" className="theme">
            <Wet dry={CREME} wet={ink}>
              {tidy(capitalize(turn.card[state.lang]))}
            </Wet>
          </h2>
        </div>
      </div>
    </Screen>
  );
}
