"use client";

import { useEffect, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import { CREME, LEVEL, type Level, MODES, MUTE, PASTIS } from "@/game/rules";
import { mark, useMeasure } from "@/lib/layout";
import { isCalm } from "@/lib/motion";
import { sea } from "@/lib/sea";
import { tidy } from "@/lib/text";
import { Logo, Ticks, Wet } from "./ui";

const SAMPLES: readonly { level: Level; text: string }[] = [
  { level: 1, text: "Combien font 2 + 2 ?" },
  { level: 4, text: "Quelle est la capitale de la Turquie ?" },
  { level: 2, text: "Qui a peint la Joconde ?" },
  { level: 5, text: "Quelle est la monnaie de la Mongolie ?" },
  { level: 3, text: "Qui a réalisé « Pulp Fiction » ?" },
];

/** On a computer the whole window is the glass: it fills for one question after another. */
export function Showcase({ onPlay }: { onPlay: () => void }) {
  const screen = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const { level, text } = SAMPLES[i];
  const { color, ink } = LEVEL[level];
  const sips = MODES.fastoche.sips(level);

  useMeasure(() => {
    const node = screen.current!;
    if (!node.offsetHeight) return; // hidden: this is a phone
    sea.resize();
    sea.pour(color, mark(node, sips));
  });
  useEffect(() => {
    const timer = setInterval(() => {
      if (screen.current?.offsetHeight && !isCalm()) setI((n) => (n + 1) % SAMPLES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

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
          </div>
        </div>
      </div>
      <div className="sample" key={i} aria-hidden>
        <p>
          <Wet dry={CREME} wet={ink}>
            {COPY.fr.levels[level]}
          </Wet>
        </p>
        <p className="ask">
          <Wet dry={CREME} wet={ink}>
            {tidy(text)}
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
