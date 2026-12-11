import { COPY } from "@/i18n";
import { tidy } from "@/lib/text";
import { type EventKind, eventNames, type GameEvent } from "./events";
import type { State } from "./state";

/** What is said of the events outside the rounds, on the phone and on the big screen. */
export interface Announcement {
  /** The event that gives the title its icon and the liquid its colour. */
  kind: EventKind;
  /** Whether the glass is full: an event starts, or sips are to drink. Otherwise some only end. */
  full: boolean;
  title: string;
  /** Who is concerned, to show large, and what is said to them. */
  about: readonly { names: readonly string[]; text: string }[];
  /** How long it lasts, and what forgetting costs. */
  note: string | null;
  /** While another starts: the ones that end. */
  also: readonly string[];
}

/** For the two screens about events: "linked", and otherwise "event". */
export function announcement({ screen, news, over, transfers, players, lang }: State): Announcement {
  const t = COPY[lang].events;
  const names = players.map((p) => p.name);
  if (screen === "linked")
    return {
      kind: transfers[0].kind,
      full: true,
      title: t.linked,
      about: transfers.map(({ kind, from, to, n }) => ({
        names: [names[to]],
        text: tidy(t.moved[kind](names[to], names[from], n)),
      })),
      note: null,
      also: [],
    };
  const said = (e: GameEvent, how: "rule" | "end") => {
    const [a, b] = eventNames(e, names);
    return { names: b ? [a, b] : [a], text: tidy(t.kinds[e.kind][how](a, b, e.variant)) };
  };
  const ending = over.map((e) => said(e, "end"));
  const [born] = news;
  if (!born) return { kind: over[0].kind, full: false, title: t.ended, about: ending, note: null, also: [] };
  return {
    kind: born.kind,
    full: true,
    title: t.kinds[born.kind].name,
    about: [said(born, "rule")],
    note: [t.lasts(born.left), ...(born.players.length > 1 ? [] : [t.slip])].join(" "),
    also: ending.map((e) => e.text),
  };
}
