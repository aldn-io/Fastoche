"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import { CREME, LEVEL, MUTE } from "@/game/rules";
import { currentPlayer, currentTurn, stake, type State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { drip } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { reveal, squeeze } from "@/lib/squeeze";
import { showGiven } from "@/party/phone";
import { outcome } from "./outcome";
import { Source } from "./Source";
import { Cta, FitName, FitTitle, Screen, Ticks, vars, Wet } from "./ui";

/** Handing sips out: the glass empties as they go. */
export function GiveScreen({
  state,
  onGive,
}: {
  state: State;
  onGive: (given: readonly number[]) => void;
}) {
  const screen = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useMeasure(() => squeeze(list.current!));
  const { game, card } = currentTurn(state);
  const { before, bold, after } = outcome(state);
  const t = COPY[state.lang];
  const { color, ink } = LEVEL[card.level];
  const me = state.player;
  const total = stake(state);
  // With two players there is no choice to make: the other one gets it all.
  const [given, setGiven] = useState<readonly number[]>(() =>
    state.players.map((_, i) => (state.players.length === 2 && i !== me ? total : 0)),
  );
  const left = total - given.reduce((a, b) => a + b, 0);
  // The big screen, if there is one, follows the hand-out.
  useEffect(() => showGiven(state.turn, given), [state.turn, given]);
  useEffect(() => () => showGiven(state.turn, null), [state.turn]);

  useMeasure(() => {
    if (!left) return sea.drain();
    const node = screen.current!;
    const get = (selector: string) => node.querySelector<HTMLElement>(selector)!;
    // The text is cream: only the dark liquid may go behind it.
    const ceiling = ink === CREME ? 0 : between(node, 0, get(".sub"), get(".rows"));
    sea.pour(color, Math.max(ceiling, mark(node, left)));
  });

  function move(e: MouseEvent<HTMLButtonElement>, player: number, d: 1 | -1) {
    const next = given[player] + d;
    if (next < 0 || left - d < 0) return;
    setGiven(given.map((n, i) => (i === player ? next : n)));
    const box = e.currentTarget.closest("li")!.querySelector(".ct")!.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const splash = () => sea.kick(x / innerWidth, 30);
    if (d > 0) {
      splash();
      drip(color, x, sea.surface(), y);
    } else drip(color, x, y, sea.surface(), splash);
  }

  return (
    <Screen ref={screen} id="give" lang={state.lang}>
      <Ticks dry={MUTE} wet={ink} without={left} />
      <div className="col">
        <FitTitle id="giveT">
          <Wet dry={CREME} wet={ink}>
            {t.gives(currentPlayer(state).name)}
          </Wet>
        </FitTitle>
        <p className="sub" id="giveA">
          <Wet dry={CREME} wet={ink}>
            {before}
          </Wet>
          <b>
            <Wet dry={CREME} wet={ink}>
              {bold}
            </Wet>
          </b>
          {after}
          {"\n"}
          <Wet dry={CREME} wet={ink}>
            {t.whoDrinks}
          </Wet>
          {(game === "quiz" || game === "picture" || game === "common" || game === "first") && (
            <Source question={card} lang={state.lang} dry={CREME} wet={ink} />
          )}
        </p>
        <ul
          ref={list}
          className="rows"
          id="rows"
          onScroll={(e) => squeeze(e.currentTarget)}
          onFocus={(e) => {
            // From the keyboard only: under a finger, the row must not move.
            if (e.target.matches(":focus-visible"))
              reveal(e.currentTarget, e.target.closest("li")!);
          }}
        >
          {state.players.map(
            ({ name }, i) =>
              i !== me && (
                <li key={name} style={vars({ "--i": i })}>
                  <FitName>{name}</FitName>
                  <button
                    type="button"
                    aria-label={t.less(name)}
                    disabled={!given[i]}
                    onClick={(e) => move(e, i, -1)}
                  >
                    <Sign d="M3 12 H21" />
                  </button>
                  <span key={given[i]} className="ct bump">
                    {given[i]}
                  </span>
                  <button
                    type="button"
                    aria-label={t.more(name)}
                    disabled={!left}
                    onClick={(e) => move(e, i, 1)}
                  >
                    <Sign d="M3 12 H21 M12 3 V21" />
                  </button>
                </li>
              ),
          )}
        </ul>
        <Cta
          id="giveGo"
          className={left ? "" : "bump"}
          aria-live="polite"
          disabled={left > 0}
          onClick={() => onGive(given)}
        >
          {left ? t.left(left) : t.cheers}
        </Cta>
      </div>
    </Screen>
  );
}

function Sign({ d }: { d: string }) {
  return (
    <svg aria-hidden width="24" height="24" viewBox="0 0 24 24">
      <path d={d} stroke={CREME} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
