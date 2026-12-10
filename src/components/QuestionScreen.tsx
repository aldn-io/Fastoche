"use client";

import { type Dispatch, useRef } from "react";
import { bare, choiceText, COPY, wording } from "@/i18n";
import { CREAM, LEVEL, MUTE, RIGHT, type Turn } from "@/game/rules";
import { type Action, currentPlayer, stake, type State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";
import { capitalize, tidy } from "@/lib/text";
import { giveAnswer } from "./answer";
import { TopBar } from "./TopBar";
import { Faces, FitTitle, Picture, Screen, Ticks, vars, Wet } from "./ui";

const nth = (n: number) => `.answers button:nth-child(${n})`;

/** The two elements the surface passes between, for each stake. */
const gaps = (answers: number, picture: boolean): Record<number, [string, string]> => ({
  5: [".top", "#who"],
  4: ["#who", "#cat"],
  3: [picture ? "#pic" : "#qtext", nth(1)],
  2: [nth(Math.floor(answers / 2)), nth(Math.floor(answers / 2) + 1)],
  1: [nth(answers), "#stake"],
});

export function QuestionScreen({
  state,
  turn: { card: question, choices },
  dispatch,
}: {
  state: State;
  turn: Extract<Turn, { game: "quiz" | "picture" | "common" }>;
  dispatch: Dispatch<Action>;
}) {
  const screen = useRef<HTMLElement>(null);
  const { lang } = state;
  const t = COPY[lang];
  const words = wording(question, lang);
  const { color, ink } = LEVEL[question.level];
  /** The level's colour as a text on the night blue; cassis is too dark for that. */
  const bright = ink === CREAM ? CREAM : color;
  const sips = stake(state);
  const answered = state.picked !== null;
  // A country or a trait loses its article on a button; a name that starts with one keeps it.
  const countries = (question.image && question.image.kind !== "photo") || !!question.images;
  const pictured = !!(question.image || question.images);

  useMeasure(() => {
    // Once answered, the liquid is already on its way to the next screen.
    if (answered) return;
    const node = screen.current!;
    const [above, below] = gaps(choices.length, pictured)[sips].map((s) => node.querySelector<HTMLElement>(s)!);
    sea.pour(color, between(node, mark(node, sips), above, below));
  });

  return (
    <Screen ref={screen} id="play" lang={lang} className={`s${sips}${pictured ? " picture" : ""}${question.images ? " common" : ""}`} inert={answered}>
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="col">
        <TopBar state={state} ink={ink} dispatch={dispatch} />
        <FitTitle id="who">
          <Wet dry={bright} wet={ink}>
            {currentPlayer(state).name}
          </Wet>
        </FitTitle>
        <div className="ask" id="ask">
          <p id="cat">
            <b>
              <Wet dry={CREAM} wet={ink}>
                {t.levels[question.level]}
              </Wet>
            </b>
            <Wet dry={CREAM} wet={ink}>{`, ${t.categories[question.category]}`}</Wet>
          </p>
          <h2 id="qtext" className={words.text.length > 52 ? "long" : undefined}>
            <Wet dry={CREAM} wet={ink}>
              {tidy(words.text)}
            </Wet>
          </h2>
        </div>
        {question.image && <Picture image={question.image} ink={ink} />}
        {question.images && <Faces images={question.images} lang={lang} />}
        <div className="answers" id="answers">
          {choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              className={
                choice !== state.picked ? undefined : choice === RIGHT ? "pick good" : "pick bad"
              }
              style={vars({ "--i": i })}
              onClick={() => giveAnswer(state, dispatch, choice)}
            >
              {tidy(capitalize(countries ? bare(choiceText(words, choice)) : choiceText(words, choice)))}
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
