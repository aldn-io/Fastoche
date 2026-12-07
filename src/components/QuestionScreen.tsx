"use client";

import { type Dispatch, useRef } from "react";
import { choiceText, COPY, wording } from "@/game/copy";
import { type Choice, CREME, LEVEL, MODES, MUTE, RIGHT } from "@/game/rules";
import { type Action, currentPlayer, stake, type State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { later } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { capitalize, tidy } from "@/lib/text";
import { Flag } from "./Flag";
import { FitTitle, Screen, Ticks, vars, Wet } from "./ui";

const nth = (n: number) => `.answers button:nth-child(${n})`;

/** The two elements the surface passes between, for each stake. */
const gaps = (answers: number): Record<number, [string, string]> => ({
  5: [".top", "#who"],
  4: ["#who", "#cat"],
  3: ["#qtext", nth(1)],
  2: [nth(Math.floor(answers / 2)), nth(Math.floor(answers / 2) + 1)],
  1: [nth(answers), "#stake"],
});

export function QuestionScreen({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  const screen = useRef<HTMLElement>(null);
  const { question, choices } = state.turns[state.turn];
  const { lang } = state;
  const t = COPY[lang];
  const words = wording(question, lang);
  const { color, ink } = LEVEL[question.level];
  /** The level's colour as a text on the night blue; cassis is too dark for that. */
  const bright = ink === CREME ? CREME : color;
  const other = lang === "fr" ? "en" : "fr";
  const sips = stake(state);
  const answered = state.picked !== null;

  useMeasure(() => {
    // Once answered, the liquid is already on its way to the next screen.
    if (answered) return;
    const node = screen.current!;
    const [above, below] = gaps(choices.length)[sips].map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, sips), above, below));
  });

  /** The button reacts first. On a miss the liquid then drowns the question, before the verdict. */
  function answer(choice: Choice) {
    if (answered) return;
    dispatch({ type: "answer", choice });
    const reveal = () => dispatch({ type: "reveal" });
    if (choice !== RIGHT) {
      later(260, () => {
        sea.flood(color);
        later(430, reveal);
      });
      return;
    }
    if (!MODES[state.mode].gives) sea.drain();
    later(320, reveal);
  }

  return (
    <Screen ref={screen} id="play" lang={lang} className={`s${sips}`} inert={answered}>
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="col">
        <div className="top">
          <span>
            <Wet dry={CREME} wet={ink}>
              {t.progress(state.turn + 1, state.turns.length)}
            </Wet>
          </span>
          <button
            className="link"
            type="button"
            data-flat
            data-dry={CREME}
            data-wet={ink}
            onClick={() => dispatch({ type: "stop" })}
          >
            {t.stop}
          </button>
          {/* Last, against the edge: it stays put whatever the length of the words. */}
          <button
            className="flag"
            id="lang"
            type="button"
            lang={other}
            aria-label={other === "en" ? "Switch to English" : "Passer en français"}
            onClick={() => dispatch({ type: "lang", lang: other })}
          >
            <Flag lang={other} />
          </button>
        </div>
        <FitTitle id="who">
          <Wet dry={bright} wet={ink}>
            {currentPlayer(state).name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <p id="cat">
            <b>
              <Wet dry={CREME} wet={ink}>
                {t.levels[question.level]}
              </Wet>
            </b>
            <Wet dry={CREME} wet={ink}>{`, ${t.category(question.category)}`}</Wet>
          </p>
          <h2 id="qtext" className={words.text.length > 52 ? "long" : undefined}>
            <Wet dry={CREME} wet={ink}>
              {tidy(words.text)}
            </Wet>
          </h2>
        </div>
        <div className="answers" id="answers">
          {choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              className={
                choice !== state.picked ? undefined : choice === RIGHT ? "pick good" : "pick bad"
              }
              style={vars({ "--i": i })}
              onClick={() => answer(choice)}
            >
              {tidy(capitalize(choiceText(words, choice)))}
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
