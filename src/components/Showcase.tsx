"use client";

import { useEffect, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import { CREME, LEVEL, type Level, MODES, MUTE, PASTIS, type Question, shuffle } from "@/game/rules";
import { mark, useMeasure } from "@/lib/layout";
import { isCalm } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { useQuestions } from "@/lib/questions";
import { tidy } from "@/lib/text";
import { Logo, Ticks, Wet } from "./ui";

type Sample = Pick<Question, "level"> & { fr: Pick<Question["fr"], "text"> };

/** Shown until the questions are loaded. */
const FIRST: Sample = { level: 1, fr: { text: "De quelle couleur est le cheval blanc d'Henri IV ?" } };
/** Short enough to stay above the big number. */
const LONGEST = 60;
/** The levels in turn, far apart so that the glass goes up and down. */
const ORDER: readonly Level[] = [1, 4, 2, 5, 3];

/** Real questions, one level after another. A level starts over once all of its own are seen. */
function* samples(questions: readonly Question[]): Generator<Question, never> {
  const short = questions.filter((q) => !q.image && !q.images && !q.adult && q.fr.text.length <= LONGEST);
  const piles = new Map<Level, Question[]>();
  // The page shows FIRST, a level 1, until this starts.
  for (let n = 1; ; n++) {
    const level = ORDER[n % ORDER.length];
    if (!piles.get(level)?.length) piles.set(level, shuffle(short.filter((q) => q.level === level)));
    yield piles.get(level)!.pop()!;
  }
}

/** On a computer the whole window is the glass: it fills for one question after another. */
export function Showcase({ onPlay }: { onPlay: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const [question, setQuestion] = useState(FIRST);
  const questions = useQuestions();
  const { level } = question;
  const { color, ink } = LEVEL[level];
  const sips = MODES.fastoche.sips(level);

  useMeasure(() => {
    const node = screen.current!;
    if (!node.offsetHeight) return; // hidden: this is a phone
    sea.resize();
    sea.pour(color, mark(node, sips));
  });
  useEffect(() => {
    if (!questions) return;
    const next = samples(questions);
    const timer = setInterval(() => {
      if (screen.current?.offsetHeight && !isCalm()) setQuestion(next.next().value);
    }, 4500);
    return () => clearInterval(timer);
  }, [questions]);

  return (
    <section id="showcase" ref={screen}>
      <Ticks dry={MUTE} wet={ink} without={sips} />
      <div className="pitch">
        <div>
          <Logo dry={PASTIS} wet={ink} />
          <p className="lead">
            <Wet dry={CREME} wet={ink}>
              Le quiz qui se joue à plusieurs, sur un seul téléphone. Tu rates, tu bois. Surtout les
              questions de bébé.
            </Wet>
          </p>
        </div>
        <div className="scan">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img src="/qr.svg" width="200" height="200" alt="QR code vers fastoche.aldn.io" />
          <div>
            <h2 className="big">Scanne, joue</h2>
            <p>
              ou tape <b>fastoche.aldn.io</b> sur ton téléphone
            </p>
            <button className="link" type="button" onClick={onPlay}>
              Jouer sur cet ordinateur
            </button>
            <a className="link" href="/salle">
              Grand écran, chacun répond sur son téléphone
            </a>
          </div>
        </div>
      </div>
      <div className="sample" key={question.fr.text} aria-hidden>
        <p>
          <Wet dry={CREME} wet={ink}>
            {COPY.fr.levels[level]}
          </Wet>
        </p>
        <p className="ask">
          <Wet dry={CREME} wet={ink}>
            {tidy(question.fr.text)}
          </Wet>
        </p>
        <p className="big">
          <Wet dry={ink === CREME ? CREME : color} wet={ink}>
            {String(sips)}
          </Wet>
        </p>
      </div>
    </section>
  );
}
