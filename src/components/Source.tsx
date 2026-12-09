import { COPY, type Lang } from "@/game/copy";
import { type Question, SOURCES } from "@/game/rules";
import { Wet } from "./ui";

/** Under the answer: the study the figure comes from, the quiz site the question does, or who to credit for its picture. */
export function Source({
  question: { study, source, image, images },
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
  // « Point commun »: each face or flag that asks for it, and its own link.
  const credited = images?.filter((i) => i.credit);
  if (credited?.length)
    return (
      <span className="source">
        <Wet dry={dry} wet={wet}>
          {COPY[lang].source}
        </Wet>
        {credited.map(({ credit }, i) => (
          <a key={i} href={credit!.url} target="_blank" rel="noopener noreferrer">
            <Wet dry={dry} wet={wet}>
              {`${credit!.author ?? "Wikimedia Commons"}, ${credit!.licence}${i < credited.length - 1 ? " ; " : ""}`}
            </Wet>
          </a>
        ))}
      </span>
    );
  const credit = image?.credit;
  const name = study
    ? `${study.by}, ${study.year}`
    : credit
      ? `${credit.author ?? "Wikimedia Commons"}, ${credit.licence}`
      : source && SOURCES[source].short;
  if (!name) return null;
  const url = study?.url ?? credit?.url;
  const text = (
    <Wet dry={dry} wet={wet}>
      {COPY[lang].source + name}
    </Wet>
  );
  // In a new tab, so that the game is kept.
  return url ? (
    <a className="source" href={url} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  ) : (
    <span className="source">{text}</span>
  );
}
