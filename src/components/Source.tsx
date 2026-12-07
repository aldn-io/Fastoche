import { COPY, type Lang } from "@/game/copy";
import { type Question, SOURCES } from "@/game/rules";
import { Wet } from "./ui";

/** Under the answer: the study the figure comes from, or the quiz site the question does. */
export function Source({
  question: { study, source },
  lang,
  dry,
  wet,
}: {
  question: Question;
  lang: Lang;
  /** The text's colours out of the liquid and in it. */
  dry: string;
  wet: string;
}) {
  const name = study ? `${study.by}, ${study.year}` : source && SOURCES[source].short;
  if (!name) return null;
  const text = (
    <Wet dry={dry} wet={wet}>
      {COPY[lang].source + name}
    </Wet>
  );
  // In a new tab, so that the game is kept.
  return study ? (
    <a className="source" href={study.url} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  ) : (
    <span className="source">{text}</span>
  );
}
