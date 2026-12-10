"use client";

import { useEffect, useRef, useState } from "react";
import { COPY, wording } from "@/i18n";
import { CREAM, LEVEL, type Level, MODES, MUTE, YELLOW, type Question, shuffle } from "@/game/rules";
import { mark, useMeasure } from "@/lib/layout";
import { isCalm } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { useQuestions } from "@/lib/questions";
import { useLang } from "@/lib/settings";
import { tidy } from "@/lib/text";
import { Logo, Ticks, Wet } from "./ui";

/** Short enough to stay above the big number. */
const LONGEST = 60;
/** The levels in turn, far apart so that the glass goes up and down. */
const ORDER: readonly Level[] = [1, 4, 2, 5, 3];

/** Real questions, one level after another. A level starts over once all of its own are seen. */
function* samples(questions: readonly Question[]): Generator<Question, never> {
  const short = questions.filter((q) => !q.image && !q.images && !q.adult && q.fr.text.length <= LONGEST);
  const piles = new Map<Level, Question[]>();
  // The page shows a first question of level 1 until this starts.
  for (let n = 1; ; n++) {
    const level = ORDER[n % ORDER.length];
    if (!piles.get(level)?.length) piles.set(level, shuffle(short.filter((q) => q.level === level)));
    yield piles.get(level)!.pop()!;
  }
}

/** On a computer the whole window is the glass: it fills for one question after another. */
export function Showcase({ onPlay }: { onPlay: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const lang = useLang();
  const t = COPY[lang];
  // Until the questions are loaded, one of level 1 that every language has.
  const [question, setQuestion] = useState<Question | null>(null);
  const questions = useQuestions();
  const level = question?.level ?? 1;
  const text = question ? wording(question, lang).text : t.home.first;
  const { color, ink } = LEVEL[level];
  const sips = MODES.easy.sips(level);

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
          <Logo dry={YELLOW} wet={ink} />
          <p className="lead">
            <Wet dry={CREAM} wet={ink}>
              {t.home.pitch}
            </Wet>
          </p>
        </div>
        <div className="scan">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img src="/qr.svg" width="200" height="200" alt={t.home.qrTo("fastoche.aldn.io")} />
          <div>
            <h2 className="big">{t.home.scan}</h2>
            <p>
              {t.home.typeBefore} <b>fastoche.aldn.io</b> {t.home.typeAfter}
            </p>
            <button className="link" type="button" onClick={onPlay}>
              {t.home.playHere}
            </button>
            <a className="link" href="/room">
              {t.home.bigScreen}
            </a>
          </div>
        </div>
      </div>
      <div className="sample" key={text} aria-hidden>
        <p>
          <Wet dry={CREAM} wet={ink}>
            {t.levels[level]}
          </Wet>
        </p>
        <p className="ask">
          <Wet dry={CREAM} wet={ink}>
            {tidy(text)}
          </Wet>
        </p>
        <p className="big">
          <Wet dry={ink === CREAM ? CREAM : color} wet={ink}>
            {String(sips)}
          </Wet>
        </p>
      </div>
    </section>
  );
}
