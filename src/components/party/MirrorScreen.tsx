"use client";

import { Fragment, useEffect, useRef } from "react";
import { EVENT_COLOR } from "@/game/events";
import { CREAM, LEVEL, type Level, NIGHT } from "@/game/rules";
import { COPY } from "@/i18n";
import type { Mirror } from "@/party/protocol";
import { mark } from "@/lib/layout";
import { sea } from "@/lib/sea";
import { GameIcon } from "../GameIcon";
import { Ranking } from "../EndScreen";
import { SeaCanvas } from "../SeaCanvas";
import { vars, Wet } from "../ui";
import { Visual } from "./Visual";

/**
 * One phone and the screen: what the phone running the game shows, large and laid out like it.
 * The question on one side, the answers on the other, and the liquid as high as the sips at stake.
 */
/** Room around a text that the surface, waves included, stays out of. */
const CLEAR = 18;

/**
 * Where the surface goes for `y`: on a big screen it passes between the texts, never through one
 * (the answers are cards, they can be crossed). Out of a text, to its nearer edge.
 */
function clear(node: HTMLElement, y: number) {
  const top = (e: HTMLElement) => {
    let sum = 0;
    for (let at: Element | null = e; at instanceof HTMLElement && at !== node; at = at.offsetParent)
      sum += at.offsetTop;
    return sum;
  };
  const texts = [...node.querySelectorAll<HTMLElement>(".meta, .who, .title, .say, .racing, h1, .rule, .answer, .boom, .stake, .moves")]
    .filter((e) => e.offsetHeight)
    .map((e) => [top(e) - CLEAR, top(e) + e.offsetHeight + CLEAR])
    .sort((a, b) => a[0] - b[0]);
  // Texts close together make one band: the surface goes above or below all of it.
  const bands: number[][] = [];
  for (const [from, to] of texts) {
    const last = bands.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else bands.push([from, to]);
  }
  const band = bands.find(([from, to]) => y > from && y < to);
  if (!band) return y;
  const [from, to] = band;
  return Math.min(node.offsetHeight, Math.max(0, y - from < to - y ? from : to));
}

/** Where the surface goes for `height` sips: out of the texts, unless it follows a clock. */
const surface = (node: HTMLElement, height: number, timed: boolean) =>
  timed ? mark(node, height) : clear(node, mark(node, height));

/**
 * How many letters the large answer must hold on one line: its longest word, or all of it while it
 * is short. A long one goes to the line between words, never inside one.
 */
const fitLength = (text: string) =>
  Math.max(...text.split(/\s+/).map((w) => w.length), Math.min(text.length, 16));

export function MirrorScreen({ mirror }: { mirror: Exclude<Mirror, { phase: "idle" }> }) {
  const t = COPY[mirror.lang];
  const screen = useRef<HTMLElement>(null);
  const round = mirror.phase === "round" ? mirror : null;
  const level = (round?.level ?? 1) as Level;
  const event = mirror.phase === "event" ? mirror : null;
  const { color, ink } = event ? { color: EVENT_COLOR[event.kind], ink: NIGHT } : LEVEL[level];
  // Full or emptied, as on the phone.
  const sips = event ? (event.full ? 5 : 1) : (round?.sips ?? 0);
  // A clock running: the liquid goes down with it, as on the phone.
  const clock = round?.clock;
  const height = clock ? (5 * clock.left) / clock.total : sips;
  // A clock is the exception: its liquid goes down steadily, across the texts if it must.
  const timed = !!clock;

  // The surface rises to the stake, as on the phone; the end drains it.
  useEffect(() => {
    const node = screen.current!;
    sea.resize();
    if (mirror.phase !== "end") sea.pour(color, surface(node, height, timed));
    else sea.drain();
  }, [mirror, color, height, timed]);
  useEffect(() => () => sea.drain(), []);
  useEffect(() => {
    const resize = () => {
      sea.resize();
      if (screen.current && height) sea.pour(color, surface(screen.current, height, timed));
    };
    addEventListener("resize", resize);
    return () => removeEventListener("resize", resize);
  }, [color, height, timed]);

  const bright = ink === CREAM ? CREAM : color;
  return (
    <div className="mirrored">
      <SeaCanvas />
      {mirror.phase === "end" ? (
        // As on the phone, laid out across the screen.
        <main ref={screen} id="end" className="room mirror-end">
          <Ranking players={mirror.players} given={mirror.given} lang={mirror.lang} />
        </main>
      ) : mirror.phase === "event" ? (
        <main ref={screen} className="room mirror event">
          <section>
            <p className="title big">
              <GameIcon game={mirror.kind} dry={bright} wet={ink} />
              <Wet dry={bright} wet={ink}>
                {mirror.title}
              </Wet>
            </p>
            {mirror.about.map(({ names, text }, i) => (
              <Fragment key={i}>
                <ul className="racing">
                  {names.map((name) => (
                    <li key={name}>
                      <Wet dry={CREAM} wet={ink}>
                        {name}
                      </Wet>
                    </li>
                  ))}
                </ul>
                <p className="say">
                  <Wet dry={CREAM} wet={ink}>
                    {text}
                  </Wet>
                </p>
              </Fragment>
            ))}
            {[mirror.note, ...mirror.also].map(
              (line) =>
                line && (
                  <p key={line} className="rule">
                    <Wet dry={CREAM} wet={ink}>
                      {line}
                    </Wet>
                  </p>
                ),
            )}
          </section>
        </main>
      ) : (
        <main ref={screen} className="room mirror">
          <section className="ask">
            <p className="meta">
              {mirror.say === null && <Wet dry={CREAM} wet={ink}>{`${mirror.game} \u00b7 `}</Wet>}
              <b>
                <Wet dry={bright} wet={ink}>
                  {t.levels[level]}
                </Wet>
              </b>
              {mirror.category && <Wet dry={CREAM} wet={ink}>{`, ${mirror.category.toLowerCase()}`}</Wet>}
            </p>
            {/* A game without answers to pick is announced in large, with its icon, as on the phone. */}
            {mirror.say !== null && (
              <>
                <p className="title big">
                  <GameIcon game={mirror.kind} dry={bright} wet={ink} />
                  <Wet dry={bright} wet={ink}>
                    {mirror.game}
                  </Wet>
                </p>
                {mirror.say && (
                  <p className="say">
                    <Wet dry={CREAM} wet={ink}>
                      {mirror.say}
                    </Wet>
                  </p>
                )}
                {mirror.racing && (
                  <>
                    <ul className="racing">
                      {mirror.racing.map((name) => (
                        <li key={name}>
                          <Wet dry={bright} wet={ink}>
                            {name}
                          </Wet>
                        </li>
                      ))}
                    </ul>
                    <p className="say">
                      <Wet dry={CREAM} wet={ink}>
                        {t.canTell}
                      </Wet>
                    </p>
                  </>
                )}
              </>
            )}
            {mirror.who && mirror.say === null && (
              <p className="who big">
                <Wet dry={bright} wet={ink}>
                  {mirror.who}
                </Wet>
              </p>
            )}
            {mirror.text && (
              <h1 className={mirror.text.length > 90 ? "long" : undefined}>
                <Wet dry={CREAM} wet={ink}>
                  {mirror.text}
                </Wet>
              </h1>
            )}
            {mirror.boom && (
              <p className="boom">
                <b className="big">
                  <Wet dry={bright} wet={ink}>
                    {t.boom}
                  </Wet>
                </b>
                <Wet dry={CREAM} wet={ink}>
                  {t.blewUp}
                </Wet>
              </p>
            )}
            {mirror.rule && !mirror.boom && (
              <p className="rule">
                <Wet dry={CREAM} wet={ink}>
                  {mirror.rule}
                </Wet>
              </p>
            )}
            <Visual image={mirror.image} images={mirror.images} ink={ink} lang={mirror.lang} />
            {mirror.answer && (
              <p className="answer">
                <Wet dry={CREAM} wet={ink}>
                  {t.itWas.trim()}
                </Wet>
                {/* In large, as the phone shows it. */}
                <b className="big" style={vars({ "--len": fitLength(mirror.answer) })}>
                  <Wet dry={bright} wet={ink}>
                    {mirror.answer}
                  </Wet>
                </b>
              </p>
            )}
            {mirror.moves.length > 0 && (
              <ul className="moves">
                {mirror.moves.map((line) => (
                  <li key={line}>
                    <Wet dry={bright} wet={ink}>
                      {line}
                    </Wet>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="reply">
            {/* Sips being handed out: the names and their sips, live, as the phone's buttons go. */}
            {mirror.giving && (
              <div className="giving">
                <p className="lab">
                  <Wet dry={CREAM} wet={ink}>
                    {`${t.gives(mirror.giving.who)}${mirror.giving.left ? ` \u00b7 ${t.left(mirror.giving.left).toLowerCase()}` : ""}`}
                  </Wet>
                </p>
                <ul>
                  {mirror.giving.to.map(({ name, n }) => (
                    <li key={name} className={n ? "on" : undefined}>
                      <span>{name}</span>
                      <b key={n} className="big bump">
                        {n}
                      </b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {mirror.choices && !mirror.giving && (
              <ol className={mirror.image || mirror.images ? "answers two" : "answers"}>
                {mirror.choices.map((text, i) => (
                  <li
                    key={text}
                    className={mirror.right === null ? undefined : i === mirror.right ? "good" : i === mirror.picked ? "bad" : "out"}
                  >
                    {text}
                  </li>
                ))}
              </ol>
            )}
            {/* A clock running shows in place of the stake, very large, as on the phone. */}
            <p className={mirror.clock ? "stake clock" : "stake"} role={mirror.clock ? "timer" : undefined}>
              <b className="big">
                <Wet dry={bright} wet={ink}>
                  {String(mirror.clock ? mirror.clock.left : mirror.sips)}
                </Wet>
              </b>
            </p>
          </section>
        </main>
      )}
    </div>
  );
}
