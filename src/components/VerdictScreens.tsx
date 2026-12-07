"use client";

import { useLayoutEffect } from "react";
import { choiceText, COPY, wording } from "@/game/copy";
import { CREME, LEVEL, NUIT } from "@/game/rules";
import { currentPlayer, currentQuestion, stake, type State } from "@/game/state";
import { sea } from "@/lib/sea";
import { tidy } from "@/lib/text";
import { Source } from "./Source";
import { Cta, FitTitle, Glass, Logo, Screen } from "./ui";

function nextLabel({ turn, turns, players, lang }: State) {
  if (turn + 1 >= turns.length) return COPY[lang].results;
  return COPY[lang].turnOf(players[(turn + 1) % players.length].name);
}

interface Props {
  state: State;
  onNext: () => void;
}

export function MissScreen({ state, onNext }: Props) {
  const question = currentQuestion(state);
  const { lang } = state;
  const t = COPY[lang];
  const words = wording(question, lang);
  const { color, ink } = LEVEL[question.level];
  const sips = stake(state);
  // The liquid that drowned the question goes back behind the text.
  useLayoutEffect(() => sea.settle(), []);
  return (
    <Screen id="miss" lang={lang} background={color} style={{ color: ink }}>
      <div className="col">
        <FitTitle>{t.missed(currentPlayer(state).name)}</FitTitle>
        <p className="sub">
          {t.itWas}
          <b>{tidy(words.answer)}</b>
          {t.not(choiceText(words, state.picked!))}
          <Source question={question} lang={lang} dry={ink} wet={ink} />
        </p>
        <div className="mid">
          <span className="big" id="missN">
            {sips}
          </span>
          <span className="big" id="missW">
            {t.sips(sips)}
          </span>
        </div>
        <Cta
          id="missGo"
          style={{ background: ink, color: ink === NUIT ? CREME : NUIT }}
          onClick={onNext}
        >
          {nextLabel(state)}
        </Cta>
      </div>
    </Screen>
  );
}

export function WinScreen({ state, onNext }: Props) {
  const question = currentQuestion(state);
  const { lang } = state;
  const t = COPY[lang];
  const words = wording(question, lang);
  return (
    <Screen id="win" lang={lang}>
      <div className="col">
        <Logo />
        <p className="sub">
          {t.itWasIndeed}
          <b>{tidy(words.answer)}</b>.{"\n"}
          {t.spared(currentPlayer(state).name)}
          <Source question={question} lang={lang} dry={CREME} wet={CREME} />
        </p>
        <div className="mid">
          <Glass full={0.02} from={stake(state) / 5} color={LEVEL[question.level].color} height={312} />
        </div>
        <Cta id="winGo" onClick={onNext}>
          {nextLabel(state)}
        </Cta>
      </div>
    </Screen>
  );
}
