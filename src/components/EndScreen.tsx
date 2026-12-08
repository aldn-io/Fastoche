"use client";

import { useLayoutEffect } from "react";
import { COPY } from "@/game/copy";
import { MODES, PASTIS } from "@/game/rules";
import type { State } from "@/game/state";
import { sea } from "@/lib/sea";
import { Cta, FitTitle, Glass, Screen, vars } from "./ui";

/** The totals, shown only here: from the least thirsty to the thirstiest, then the name drops. */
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
  const ranking = state.players.toSorted((a, b) => b.drunk - a.drunk || b.right - a.right);
  const given = MODES[state.mode].gives || ranking.some((p) => p.given);
  const most = ranking[0].drunk;
  const top = most ? ranking.filter((p) => p.drunk === most).map((p) => p.name) : [];
  const gap = Math.min(0.25, 1.2 / ranking.length);
  const drop = vars({ "--d": `${0.5 + gap * ranking.length}s` });

  return (
    <Screen id="end" lang={state.lang} className={given ? undefined : "solo"}>
      <div className="col">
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
        <table>
          <colgroup>
            <col style={{ width: 64 }} />
            <col />
            <col style={{ width: 54 }} />
            <col className="given" style={{ width: 92 }} />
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
                  <Glass full={most ? p.drunk / most : 0} color={PASTIS} height={70} />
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
