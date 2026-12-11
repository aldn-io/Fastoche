"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { COPY } from "@/i18n";
import {
  countCards,
  deal,
  decks,
  isChoice,
  LEVEL,
  MAX_PLAYERS,
  MODES,
  playableCount,
} from "@/game/rules";
import { deliver, latest, SCREEN_ID, watchdog } from "@/party/phone";
import { allIn, allReady, begin, choices as choiceTexts, close, hear, LOBBY, type Match, next, questionText, view } from "@/party/match";
import type { Event, Guest, Mirror } from "@/party/protocol";
import { useQuestions } from "@/lib/questions";
import { useLang } from "@/lib/settings";
import { capitalize } from "@/lib/text";
import { INITIAL, reducer } from "@/game/state";
import { GameSettings } from "../GameSettings";
import { MirrorScreen } from "./MirrorScreen";
import { Qr } from "./Qr";
import { Visual } from "./Visual";
import "./party.css";
import { vars } from "../ui";

/** The games played this way: one question, answers to pick. */
const GAMES = ["quiz", "picture", "common"] as const;
const SECONDS = [10, 20, 30] as const;
/** Each answer's letter, on the screen and on the phones. */
export const LETTERS = ["A", "B", "C", "D"];
const STORE = "fastoche.room";

interface Room {
  code: string;
  key: string;
}

const saved = (): Room | null => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? "null");
  } catch {
    return null;
  }
};

/** The room this computer runs: kept for a reload, made anew when it is gone. */
function useRoom(onEvent: (event: Event) => void) {
  const [room, setRoom] = useState<Room | null>(null);
  const [lost, setLost] = useState(false);
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });
  useEffect(() => {
    let source: EventSource | null = null;
    let unwatch = () => {};
    let stop = false;
    const connect = async (fresh: boolean) => {
      let r = fresh ? null : saved();
      if (!r) {
        const res = await fetch("/api/room", { method: "POST" }).catch(() => null);
        if (!res?.ok) return setLost(true);
        r = (await res.json()) as Room;
        try {
          sessionStorage.setItem(STORE, JSON.stringify(r));
        } catch {}
      }
      if (stop) return;
      setRoom(r);
      source = new EventSource(`/api/room/${r.code}?key=${r.key}`);
      source.onmessage = (e) => handler.current(JSON.parse(e.data));
      // Quiet for too long: dropped without being closed. A new stream; the room keeps who is there.
      unwatch();
      unwatch = watchdog(source, () => {
        unwatch();
        source?.close();
        setLost(true);
        if (!stop) void connect(false);
      });
      source.onopen = () => setLost(false);
      source.onerror = () => {
        // Closed for good: the room is gone (a new version of the site, say). Otherwise it reconnects.
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          if (!fresh) void connect(true);
          else setLost(true);
        } else setLost(true);
      };
    };
    void connect(false);
    return () => {
      stop = true;
      unwatch();
      source?.close();
    };
  }, []);
  return { room, lost };
}

/** A room: the game on the big screen, the answers on every player's phone. */
export function Host() {
  const lang = useLang();
  const t = COPY[lang];
  const questions = useQuestions();
  const [guests, setGuests] = useState<readonly Guest[]>([]);
  const [match, setMatch] = useState<Match>(LOBBY);
  /** Everyone on their phone, or one phone that runs the game as ever while the screen shows it. */
  const [kind, setKind] = useState<"each" | "screen">("each");
  const [mirrored, setMirrored] = useState<Mirror | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Every name seen, so that someone gone still has one in the totals.
  const [names, setNames] = useState<Readonly<Record<string, string>>>({});

  /** Who is connected, as the last message said: read when a phone taps next. */
  const here = useRef<readonly string[]>([]);
  /** Everyone still here has seen the answer and tapped next on their phone: the next question. */
  const whenReady = (m: Match) => (allReady(m, here.current) ? next(m, here.current, Date.now()) : m);
  const { room, lost } = useRoom((event) => {
    if (event.type === "guests") {
      setGuests(event.guests);
      here.current = event.guests.filter((g) => g.online).map((g) => g.id);
      // The one still waited for left.
      setMatch(whenReady);
      // The phone running the game left: the screen goes back to its code.
      if (!event.guests.some((g) => g.id.startsWith(SCREEN_ID))) setMirrored(null);
      setNames((old) => ({ ...old, ...Object.fromEntries(event.guests.map((g) => [g.id, g.name])) }));
    } else if (event.says.type === "mirror") setMirrored(event.says.mirror);
    else
      setMatch((m) => {
        const heard = hear(m, event.id, event.says, event.at, Date.now());
        // Everyone answered: no need to wait for the clock.
        return heard.stage.phase === "question" && allIn(heard) ? close(heard, heard.stage.n) : whenReady(heard);
      });
  });

  // The choices, kept as on the phone, by the same reducer: only its settings are used here.
  const [settings, dispatch] = useReducer(reducer, INITIAL);
  const { games, levels, categories, count, mode, adult } = settings;
  const [seconds, setSeconds] = useState<number>(20);
  const deck = useMemo(
    () => decks(games, questions ?? [], [], levels, categories, MAX_PLAYERS, adult),
    [games, questions, levels, categories, adult],
  );
  const available = countCards(deck);
  const online = guests.filter((g) => g.online).map((g) => g.id);

  /** Each way has its own phones: the players in one, the phone that runs the game in the other. */
  function switchTo(next: "each" | "screen") {
    setKind(next);
    for (const g of guests) if (g.id.startsWith(SCREEN_ID) !== (next === "screen")) post({ kick: g.id });
  }
  const { stage } = match;

  /** Leaves someone out, tried again if the network loses it. */
  const post = useCallback((body: object) => room && void deliver(room.code, { key: room.key, ...body }), [room]);
  // The phones show what the screen shows: the latest view, tried again until it goes through, with
  // the time left as it is when it goes.
  const show = useMemo(() => room && latest(room.code), [room]);
  const shownNow = JSON.stringify(view(match, names, 0, lang));
  useEffect(() => {
    if (!room || !show) return;
    show(() => ({ key: room.key, view: view(match, names, Date.now(), lang) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sent again only when it changes
  }, [shownNow, show]);

  // The clock, and the end of a question: time is up, or everyone answered.
  useEffect(() => {
    if (stage.phase !== "question") return;
    const tick = setInterval(() => setNow(Date.now()), 200);
    const end = setTimeout(() => setMatch((m) => close(m, stage.n)), stage.deadline - Date.now());
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, [stage]);

  const start = () => {
    const turns = deal(deck, playableCount(available, count)).filter(isChoice);
    setMatch(() => begin(turns, mode, seconds, online, Date.now()));
  };
  const onward = () => setMatch((m) => next(m, online, Date.now()));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (stage.phase === "reveal") onward();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const url = !room ? "" : kind === "each" ? `${location.origin}/j/${room.code}` : `${location.origin}/?screen=${room.code}`;
  const screenOn = kind === "screen" && mirrored !== null;

  if (kind === "screen" && mirrored && mirrored.phase !== "idle") return <MirrorScreen mirror={mirrored} />;
  const nameOf = (id: string) => names[id] ?? "?";

  if (stage.phase === "lobby")
    return (
      <main className="room lobby">
        <section className="join">
          <h1 className="big">
            <Link href="/" className="home">
              Fastoche
            </Link>
          </h1>
          <p className="lead">
            {kind === "each" ? t.room.eachLead : t.room.screenLead}
          </p>
          {room ? (
            <>
              <div className="scan">
                <Qr text={url} label={t.home.qrTo(url)} />
                {kind === "each" ? (
                  <div>
                    <p>{t.room.scanOr}</p>
                    <p className="url">
                      <b>{location.host}/j/</b>
                      <b className="code big">{room.code}</b>
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="big code-title">{screenOn ? t.room.linked : t.room.scanWithGamePhone}</p>
                    <p>{screenOn ? t.room.linkedAbout : t.room.notLinkedAbout}</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="lead">{lost ? t.room.cannotCreate : t.room.creating}</p>
          )}
          {lost && room && <p className="warn">{t.room.lost}</p>}
          {kind === "screen" ? (
            mirrored?.phase === "idle" &&
            mirrored.players.length > 0 && (
              <>
                <h2 className="lab">{t.room.onPhone(mirrored.players.length)}</h2>
                <ul className="guests">
                  {mirrored.players.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </>
            )
          ) : (
            <>
          <h2 className="lab">
            {guests.length ? t.count.players(guests.length) : t.room.nobodyYet}
          </h2>
          <ul className="guests">
            {guests.map((g) => (
              <li key={g.id} className={g.online ? undefined : "away"}>
                {g.name}
                <button type="button" aria-label={t.setup.remove(g.name)} onClick={() => post({ kick: g.id })}>
                  {"\u00d7"}
                </button>
              </li>
            ))}
          </ul>
            </>
          )}
        </section>
        <section className="setup">
          <h2 className="lab">{t.room.howWePlay}</h2>
          <div className="kinds">
            <button type="button" aria-pressed={kind === "each"} onClick={() => switchTo("each")}>
              <b>{t.room.each.name}</b>
              <span>{t.room.each.about}</span>
            </button>
            <button type="button" aria-pressed={kind === "screen"} onClick={() => switchTo("screen")}>
              <b>{t.room.screen.name}</b>
              <span>{t.room.screen.about}</span>
            </button>
          </div>
          {kind === "each" && (
            <>
          <div className="settings">
            <GameSettings
              mode={mode}
              games={games}
              decks={deck}
              levels={levels}
              count={count}
              categories={categories}
              adult={adult}
              available={available}
              loading={!questions}
              players={0}
              only={GAMES}
              dispatch={dispatch}
            >
              <span className="lab" id="timeLab">
                {t.room.timeToAnswer}
              </span>
              <div className="seg three" role="group" aria-labelledby="timeLab">
                {SECONDS.map((s) => (
                  <button key={s} type="button" aria-pressed={seconds === s} onClick={() => setSeconds(s)}>
                    {t.room.seconds(s)}
                  </button>
                ))}
              </div>
              <p className="why">{t.room.rule}</p>
            </GameSettings>
          </div>
          <button
            type="button"
            className="cta"
            disabled={!questions || !online.length || !available}
            onClick={start}
          >
            {!questions
              ? t.room.loading
              : !available
                ? t.room.noQuestions
                : online.length
                  ? t.room.go(Math.min(count, playableCount(available, count)))
                  : t.room.waiting}
          </button>
            </>
          )}
          {kind === "screen" && (
            <p className="why">{t.room.screenChoices}</p>
          )}
        </section>
      </main>
    );

  if (stage.phase === "end") {
    const ranked = Object.entries(match.totals).sort(([, a], [, b]) => b.drunk - a.drunk || a.given - b.given);
    return (
      <main className="room end">
        <h1 className="big">{t.over}</h1>
        <table className="totals">
          <thead>
            <tr>
              <th />
              <th>{capitalize(t.drunk)}</th>
              <th>{capitalize(t.given)}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map(([id, t]) => (
              <tr key={id}>
                <th>{nameOf(id)}</th>
                <td>{t.drunk}</td>
                <td>{t.given}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="cta" onClick={() => setMatch(LOBBY)}>
          {t.again}
        </button>
      </main>
    );
  }

  const { turn, n } = stage;
  const { level } = turn.card;
  const texts = choiceTexts(turn, lang);
  const question = questionText(turn, lang);
  const left = stage.phase === "question" ? Math.max(0, Math.ceil((stage.deadline - now) / 1000)) : 0;
  const right = turn.choices.findIndex((c) => c === 0);
  return (
    <main className="room play" style={vars({ "--c": LEVEL[level].color, "--ink": LEVEL[level].ink })}>
      <header>
        <span>{t.progress(n, match.turns.length)}</span>
        <span>
          <b>{t.levels[level]}</b>, {t.categories[turn.card.category]}
        </span>
        <span className="stakes">{t.count.sips(MODES[match.mode].sips(level))}</span>
      </header>
      <h1 className={question.length > 80 ? "q long" : "q"}>{question}</h1>
      <Visual image={turn.card.image} images={turn.card.images} lang={lang} />
      <ol className="choices">
        {texts.map((text, i) => {
          const pickers =
            stage.phase === "reveal"
              ? Object.entries(stage.results).filter(([, r]) => r.pick === i).map(([id]) => nameOf(id))
              : [];
          return (
            <li key={text} className={stage.phase === "reveal" ? (i === right ? "good" : "bad") : undefined}>
              <b>{LETTERS[i]}</b>
              <span>{text}</span>
              {pickers.length > 0 && <small>{pickers.join(", ")}</small>}
            </li>
          );
        })}
      </ol>
      {stage.phase === "question" ? (
        <footer>
          <div className="clock big" aria-live="off">
            {left}
          </div>
          <div className="bar">
            <i style={{ width: `${(100 * (stage.deadline - now)) / (match.seconds * 1000)}%` }} />
          </div>
          <p>
            {t.room.answered(stage.answers.size, stage.playing.length)}
            {stage.answers.size > 0 && `\u00a0: ${[...stage.answers.keys()].map(nameOf).join(", ")}`}
          </p>
        </footer>
      ) : (
        <footer className="verdict">
          <ul>
            {stage.giver && (
              <li className="gives">
                <b>{nameOf(stage.giver)}</b>{" "}
                {stage.given
                  ? t.room.gave(Object.entries(stage.given).map(([id, n]) => ({ name: nameOf(id), n })))
                  : t.room.giving(stage.sips)}
              </li>
            )}
            {Object.entries(stage.results)
              .filter(([, r]) => r.drink > 0)
              .sort(([, a], [, b]) => b.drink - a.drink)
              .map(([id, r]) => (
                <li key={id}>
                  <b>{nameOf(id)}</b> {t.room.drinks(r.drink)}
                  <small>
                    {[r.pick === null ? t.room.noAnswer : !r.right && t.room.wrong, r.last && t.room.last]
                      .filter(Boolean)
                      .join(` ${t.and} `)}
                  </small>
                </li>
              ))}
            {!stage.giver && Object.values(stage.results).every((r) => !r.right) && <li>{t.room.nobodyRight}</li>}
          </ul>
          <button type="button" className="cta" onClick={onward}>
            {n < match.turns.length ? t.room.next : t.room.totals}
          </button>
        </footer>
      )}
    </main>
  );
}
