"use client";

import { type Dispatch, useEffect, useRef, useState } from "react";
import { COPY, wording } from "@/game/copy";
import { CREME, LEVEL, MUTE, type Turn } from "@/game/rules";
import { type Action, rivals, stake, type State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";
import { capitalize, tidy } from "@/lib/text";
import { showStep } from "@/party/phone";
import { GameIcon } from "./GameIcon";
import { TopBar } from "./TopBar";
import { FitName, FitTitle, Screen, Ticks, vars, Wet } from "./ui";

const nth = (n: number) => `.answers button:nth-child(${n})`;

interface Props {
  state: State;
  turn: Extract<Turn, { game: "first" }>;
  dispatch: Dispatch<Action>;
}

/**
 * « Qui le premier »: someone who is not racing holds the phone and reads a sentence out loud. It
 * starts with who races; its end, the question, comes with the answer, for the reader to judge.
 */
export function RaceScreen(props: Props) {
  const [asking, setAsking] = useState(false);
  // The big screen, if there is one, shows the question once the reader goes on to it.
  useEffect(() => showStep(props.state.turn, asking ? "run" : "ready"), [props.state.turn, asking]);
  useEffect(() => () => showStep(props.state.turn, "ready"), [props.state.turn]);
  return asking ? <Question {...props} /> : <Call {...props} onGo={() => setAsking(true)} />;
}

/** « Qui le premier entre A, B et C peut me dire… » */
function Call({ state, turn, dispatch, onGo }: Props & { onGo: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { color, ink } = LEVEL[turn.card.level];
  const bright = ink === CREME ? CREME : color;
  const sips = stake(state);
  const racing = rivals(state, state.turn);

  useMeasure(() => {
    const node = screen.current!;
    const gaps: Record<number, [string, string]> = {
      5: [".top", "#who"],
      4: ["#who", "#among"],
      3: ["#ask", "#pass"],
      2: ["#ask", "#pass"],
      1: [".acts", "#stake"],
    };
    const [above, below] = gaps[sips].map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, sips), above, below));
  });

  return (
    <Screen ref={screen} id="play" lang={state.lang} className={`race s${sips}`}>
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="col">
        <TopBar state={state} ink={ink} dispatch={dispatch} />
        <FitTitle id="who">
          <GameIcon game="first" dry={bright} wet={ink} />
          <Wet dry={bright} wet={ink}>
            {t.games.first.name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <p id="among" className="say">
            <Wet dry={CREME} wet={ink}>
              {t.among}
            </Wet>
          </p>
          <ul className={racing.length > 4 ? "racing many" : "racing"}>
            {racing.map((i) => (
              <li key={i}>
                <FitName>
                  <Wet dry={CREME} wet={ink}>
                    {state.players[i].name}
                  </Wet>
                </FitName>
              </li>
            ))}
          </ul>
          <p className="say">
            <Wet dry={CREME} wet={ink}>
              {t.canTell}
            </Wet>
          </p>
        </div>
        <p id="pass">
          <Wet dry={CREME} wet={ink}>
            {t.passPhone}
          </Wet>
        </p>
        <div className="answers acts">
          <button type="button" id="raceGo" onClick={onGo}>
            {t.goOn}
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

/** The end of the sentence, its answer, and who said it first. */
function Question({ state, turn: { card }, dispatch }: Props) {
  const screen = useRef<HTMLElement>(null);
  const t = COPY[state.lang];
  const { text, answer } = wording(card, state.lang);
  const { color, ink } = LEVEL[card.level];
  const bright = ink === CREME ? CREME : color;
  const sips = stake(state);
  const racing = rivals(state, state.turn);
  const buttons = racing.length + 1;
  const columns = buttons > 4 ? 2 : 1;
  // A double tap on the button before must not name a winner.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 800);
    return () => clearTimeout(timer);
  }, []);

  useMeasure(() => {
    // Once there is a winner, the liquid belongs to the next screen.
    if (state.picked !== null) return;
    const node = screen.current!;
    // The last button above the middle of the list.
    const half = columns * Math.floor(Math.ceil(buttons / columns) / 2);
    const gaps: Record<number, [string, string]> = {
      5: [".top", "#cat"],
      4: ["#qtext", "#who"],
      3: ["#who", nth(1)],
      2: [nth(half), nth(half + 1)],
      1: [nth(buttons), "#stake"],
    };
    const [above, below] = gaps[sips].map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, sips), above, below));
  });

  return (
    <Screen ref={screen} id="play" lang={state.lang} className="race asking">
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="col">
        <TopBar state={state} ink={ink} dispatch={dispatch} />
        <div className="ask" id="ask">
          <p id="cat">
            <b>
              <Wet dry={CREME} wet={ink}>
                {t.levels[card.level]}
              </Wet>
            </b>
            <Wet dry={CREME} wet={ink}>{`, ${t.category(card.category)}`}</Wet>
          </p>
          <h2 id="qtext" className={text.length > 52 ? "long" : undefined}>
            <Wet dry={CREME} wet={ink}>
              {tidy(`… ${t.goesOn(text)}`)}
            </Wet>
          </h2>
        </div>
        <FitTitle id="who">
          <Wet dry={bright} wet={ink}>
            {tidy(capitalize(answer))}
          </Wet>
        </FitTitle>
        <div className={columns > 1 ? "answers pairs" : "answers"} id="answers">
          {[...racing, null].map((player, i) => (
            <button
              key={player}
              type="button"
              disabled={!ready}
              style={vars({ "--i": i })}
              onClick={() => dispatch({ type: "first", player })}
            >
              <FitName min={11}>{player === null ? t.noOne : state.players[player].name}</FitName>
            </button>
          ))}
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
