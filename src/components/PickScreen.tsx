"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import { CREME, LEVEL, MUTE, NUIT } from "@/game/rules";
import { stake, type State } from "@/game/state";
import { between, mark, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";
import { reveal, squeeze } from "@/lib/squeeze";
import { tidy } from "@/lib/text";
import type { PartyTurn } from "./PartyScreen";
import { Source } from "./Source";
import { Cta, FitName, FitTitle, Screen, Ticks, vars, Wet } from "./ui";

/** Pointing at a player: who drinks, or who won the bidding. A tie on a figure takes several. */
export function PickScreen({
  state,
  turn,
  onPick,
}: {
  state: State;
  turn: Exclude<PartyTurn, { game: "seconds" }>;
  onPick: (players: readonly number[]) => void;
}) {
  const screen = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [picked, setPicked] = useState<readonly number[]>([]);
  const t = COPY[state.lang];
  const { game, card } = turn;
  const { color, ink } = LEVEL[card.level];
  const sips = stake(state);
  // The potato's liquid has just drowned the screen: it stays full, behind the text.
  const full = game === "potato";
  useLayoutEffect(() => sea.settle(), []);
  useMeasure(() => {
    squeeze(list.current!);
    if (full) return;
    const node = screen.current!;
    const ceiling = between(node, 0, node.querySelector<HTMLElement>(".sub")!, list.current!);
    sea.pour(color, Math.max(ceiling, mark(node, sips)));
  });

  let title = t.go.bid;
  if (game === "potato") title = t.boom;
  if (game === "figure") title = (card[state.lang] ?? card.fr).answer;

  function toggle(player: number) {
    if (game !== "figure") setPicked([player]);
    else if (picked.includes(player)) setPicked(picked.filter((p) => p !== player));
    else setPicked([...picked, player]);
  }

  return (
    <Screen ref={screen} id="pick" lang={state.lang} background={full ? color : NUIT}>
      <Ticks dry={full ? ink : MUTE} wet={ink} without={full ? 0 : sips} />
      <div className="col">
        <FitTitle id="pickT">
          <Wet dry={full || ink === CREME ? ink : color} wet={ink}>
            {tidy(title)}
          </Wet>
        </FitTitle>
        <p className="sub">
          <Wet dry={full ? ink : CREME} wet={ink}>
            {tidy(t.who[game])}
          </Wet>
          {game !== "bid" && (
            <b>
              <Wet dry={full ? ink : CREME} wet={ink}>
                {`${sips} ${t.sips(sips)}.`}
              </Wet>
            </b>
          )}
          {game === "figure" && (
            <Source question={card} lang={state.lang} dry={CREME} wet={ink} />
          )}
        </p>
        <ul
          ref={list}
          className="rows"
          onScroll={(e) => squeeze(e.currentTarget)}
          onFocus={(e) => {
            // From the keyboard only: under a finger, the row must not move.
            if (e.target.matches(":focus-visible")) reveal(e.currentTarget, e.target.closest("li")!);
          }}
        >
          {state.players.map(({ name }, i) => (
            <li key={name} style={vars({ "--i": i })}>
              <button type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)}>
                <FitName>{name}</FitName>
              </button>
            </li>
          ))}
        </ul>
        <Cta
          id="pickGo"
          disabled={!picked.length}
          style={picked.length ? { background: ink, color: ink === NUIT ? CREME : NUIT } : undefined}
          onClick={() => onPick(picked)}
        >
          {game === "bid" ? t.start : t.cheers}
        </Cta>
      </div>
    </Screen>
  );
}
