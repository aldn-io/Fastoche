"use client";

import { useLayoutEffect } from "react";
import { COPY, type Lang } from "@/i18n";
import { YELLOW } from "@/game/rules";
import { handedOut, type Player, type State } from "@/game/state";
import { sea } from "@/lib/sea";
import { Cta, FitTitle, Glass, Screen, vars } from "./ui";

type Totals = Pick<Player, "name" | "drunk" | "given" | "right" | "asked">;

/**
 * The totals, from the least thirsty to the thirstiest, then the name drops. On the phone at the end
 * of a game, and on the big screen that mirrors it.
 */
export function Ranking({ players, given, lang }: { players: readonly Totals[]; given: boolean; lang: Lang }) {
  const t = COPY[lang];
  const ranking = players.toSorted((a, b) => b.drunk - a.drunk || b.right - a.right);
  const most = ranking[0]?.drunk ?? 0;
  const top = most ? ranking.filter((p) => p.drunk === most).map((p) => p.name) : [];
  const gap = Math.min(0.25, 1.2 / ranking.length);
  const drop = vars({ "--d": `${0.5 + gap * ranking.length}s` });
  return (
    <>
      <div className="winner">
        <p className="lead">{top.length ? t.thirstiest(top.length) : t.nobody}</p>
        {top.length > 2 ? (
          <h1 id="endName" className="big many" tabIndex={-1} style={drop}>
            {top.slice(0, -1).join(", ")} {t.and} {top.at(-1)}
          </h1>
        ) : (
          <FitTitle id="endName" style={drop}>
            {top.join(` ${t.and} `) || "Fastoche"}
          </FitTitle>
        )}
      </div>
      <table className={given ? undefined : "solo"} style={vars({ "--n": ranking.length })}>
        <colgroup>
          <col className="glass" />
          <col />
          <col className="drunk" />
          <col className="given" />
        </colgroup>
        <thead>
          <tr>
            <td />
            <td />
            <th scope="col">{t.drunk}</th>
            <th scope="col" className="given">
              {t.given}
            </th>
          </tr>
        </thead>
        <tbody id="rank">
          {ranking.map((p, i) => (
            <tr key={p.name} style={vars({ "--d": `${0.2 + gap * (ranking.length - 1 - i)}s` })}>
              <td>
                <Glass full={most ? p.drunk / most : 0} color={YELLOW} height={70} />
              </td>
              <th scope="row">
                <b className={p.name.length > 8 ? "long" : undefined}>{p.name}</b>
                {p.asked > 0 && <small>{t.score(p.right, p.asked)}</small>}
              </th>
              <td className="num drunk">{p.drunk}</td>
              <td className="num given">{p.given}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function EndScreen({
  state,
  onAgain,
  onEdit,
}: {
  state: State;
  onAgain: () => void;
  onEdit: () => void;
}) {
  useLayoutEffect(() => sea.drain(), []);
  const t = COPY[state.lang];
  return (
    <Screen id="end" lang={state.lang}>
      <div className="col">
        <Ranking players={state.players} given={handedOut(state)} lang={state.lang} />
        <Cta id="again" className="push" onClick={onAgain}>
          {t.again}
        </Cta>
        <button className="link" id="edit" type="button" onClick={onEdit}>
          {t.edit}
        </button>
      </div>
    </Screen>
  );
}
