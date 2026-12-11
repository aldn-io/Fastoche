"use client";

import { useLayoutEffect } from "react";
import { COPY } from "@/i18n";
import { CREAM, isChoice, isShared, LEVEL, NIGHT } from "@/game/rules";
import { currentPlayer, currentTurn, playerAt, stake, type State } from "@/game/state";
import { sea } from "@/lib/sea";
import { outcome } from "./outcome";
import { Source } from "./Source";
import { Cta, FitTitle, Glass, Logo, Screen } from "./ui";

/** Whose round it is, or which, on the button that leads to it; past the last, the results. */
export function roundLabel(state: State, next: number) {
  const t = COPY[state.lang];
  if (next >= state.turns.length) return t.results;
  if (state.turns[next].game === "first") return t.games.first.name;
  if (isShared(state.turns[next])) return t.everyonesTurn;
  return t.turnOf(state.players[playerAt(state, next)].name);
}

interface Props {
  state: State;
  onNext: () => void;
}

export function MissScreen({ state, onNext }: Props) {
  const turn = currentTurn(state);
  const { card } = turn;
  const choice = isChoice(turn);
  const { before, bold, after } = outcome(state);
  const { lang } = state;
  const t = COPY[lang];
  const { color, ink } = LEVEL[card.level];
  const sips = stake(state);
  // Someone's shield drinks the sips shown; the other links add theirs.
  const instead = state.transfers.find((m) => m.kind === "shield" && m.from === state.player);
  const others = state.transfers.filter((m) => m !== instead);
  // The liquid that drowned the question goes back behind the text.
  useLayoutEffect(() => sea.settle(), []);
  return (
    <Screen id="miss" lang={lang} background={color} style={{ color: ink }}>
      <div className="col">
        <FitTitle>{t.missed(currentPlayer(state).name)}</FitTitle>
        <p className={choice ? "sub" : "sub long"}>
          {before}
          <b>{bold}</b>
          {after}
          {isChoice(turn) && <Source question={turn.card} lang={lang} dry={ink} wet={ink} />}
        </p>
        <div className="mid">
          <span className="big" id="missN">
            {sips}
          </span>
          <span className="big" id="missW">
            {t.sips(sips)}
          </span>
          {instead && (
            <p id="missFor">
              {t.events.instead(state.players[instead.to].name)}
            </p>
          )}
          {others.length > 0 && (
            <ul id="missToo">
              {others.map(({ kind, from, to, n }) => (
                <li key={`${kind} ${from} ${to}`}>
                  {t.events.moved[kind](state.players[to].name, state.players[from].name, n)}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Cta
          id="missGo"
          style={{ background: ink, color: ink === NIGHT ? CREAM : NIGHT }}
          onClick={onNext}
        >
          {roundLabel(state, state.turn + 1)}
        </Cta>
      </div>
    </Screen>
  );
}

export function WinScreen({ state, onNext }: Props) {
  const turn = currentTurn(state);
  const { card } = turn;
  const choice = isChoice(turn);
  const { before, bold, after } = outcome(state);
  const { lang } = state;
  const t = COPY[lang];
  return (
    <Screen id="win" lang={lang}>
      <div className="col">
        <Logo />
        <p className={choice ? "sub" : "sub long"}>
          {before}
          <b>{bold}</b>
          {after}
          {"\n"}
          {t.spared(currentPlayer(state).name)}
          {isChoice(turn) && <Source question={turn.card} lang={lang} dry={CREAM} wet={CREAM} />}
        </p>
        <div className="mid">
          <Glass full={0.02} from={stake(state) / 5} color={LEVEL[card.level].color} height={312} />
        </div>
        <Cta id="winGo" onClick={onNext}>
          {roundLabel(state, state.turn + 1)}
        </Cta>
      </div>
    </Screen>
  );
}
