"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { CREAM, LEVEL, type Level } from "@/game/rules";
import { deliver, phoneId, post, store, watchdog } from "@/party/phone";
import { NAME_LENGTH, type Says, type View } from "@/party/protocol";
import { type Copy, COPY } from "@/i18n";
import { useLang } from "@/lib/settings";
import { Source } from "../Source";
import { LETTERS } from "./Host";
import "./party.css";

const NAME_KEY = "fastoche.room.name";


type Stage = "check" | "name" | "in" | "gone";

/** A room on a player's phone: a name, then the answers to tap. */
export function Player({ code }: { code: string }) {
  const router = useRouter();
  const [id, setId] = useState("");
  const [stage, setStage] = useState<Stage>("check");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  /** What shows, and when its question stops on this phone's clock. */
  const [shown, setShown] = useState<{ view: View; deadline: number } | null>(null);
  // The phone's own language until it is in; then the room's.
  const own = useLang();
  const t = COPY[shown?.view.lang ?? own];
  const [lost, setLost] = useState(false);
  /** A new stream, after one closed for good while still in the game. */
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const mine = phoneId();
    const known = store.get(NAME_KEY) ?? "";
    fetch(`/api/room/${code}?id=${mine}&check`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((r: { joined: boolean }) => {
        setId(mine);
        setName(known);
        setStage(r.joined ? "in" : "name");
      })
      .catch(() => setStage("gone"));
  }, [code]);

  useEffect(() => {
    if (stage !== "in") return;
    const source = new EventSource(`/api/room/${code}?id=${id}`);
    source.onmessage = (e) => {
      const view: View = JSON.parse(e.data);
      setShown({ view, deadline: view.phase === "question" ? Date.now() + view.left : 0 });
      setLost(false);
    };
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return setLost(true);
      // Left out by the computer, or the room is gone: ask again.
      source.close();
      fetch(`/api/room/${code}?id=${id}&check`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((r: { joined: boolean }) => (r.joined ? setTries((t) => t + 1) : setStage("name")))
        .catch(() => setStage("gone"));
    };
    // Quiet for too long: dropped without being closed. A new stream gets the view of now.
    const unwatch = watchdog(source, () => {
      setLost(true);
      setTries((t) => t + 1);
    });
    return () => {
      unwatch();
      source.close();
    };
  }, [stage, code, id, tries]);

  /** An answer, or sips handed out: tried again if the network loses it; the computer takes the first. */
  const send = (says: Says) => void deliver(code, { id, says });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await post(code, { id, name }).catch(() => null);
    if (!res) return setError(t.player.noNetwork);
    if (res.ok) {
      store.set(NAME_KEY, name.trim());
      return setStage("in");
    }
    const { error } = await res.json().catch(() => ({ error: "" }));
    if (error === "missing") setStage("gone");
    else setError(t.player.refused[error] ?? t.player.failed);
  };

  if (stage === "gone")
    return (
      <main className="phone">
        <h1 className="big">
          <Link href="/" className="home">
            Fastoche
          </Link>
        </h1>
        <p className="lead">{t.player.gone(code)}</p>
        <Link href="/" className="link leave" id="leave">
          {t.player.leave}
        </Link>
      </main>
    );
  if (stage === "name")
    return (
      <main className="phone">
        <h1 className="big">
          <Link href="/" className="home">
            Fastoche
          </Link>
        </h1>
        <p className="lead">{t.player.lead(code)}</p>
        <form onSubmit={submit} className="name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_LENGTH}
            placeholder={t.setup.name}
            autoComplete="given-name"
            enterKeyHint="go"
            aria-label={t.setup.name}
            autoFocus
          />
          <button type="submit" className="cta" disabled={!name.trim()}>
            {t.player.go}
          </button>
          {error && <p className="warn">{error}</p>}
        </form>
      </main>
    );
  if (!shown)
    return (
      <main className="phone">
        <p className="lead">{t.player.connecting}</p>
      </main>
    );
  return (
    <main className="phone" key={`${shown.view.phase}${"n" in shown.view ? shown.view.n : ""}`}>
      {lost && <p className="warn">{t.room.lost}</p>}
      <Screen
        view={shown.view}
        id={id}
        name={name}
        deadline={shown.deadline}
        send={send}
        onLeave={async () => {
          await post(code, { id, leave: true }).catch(() => {});
          router.push("/");
        }}
      />
    </main>
  );
}

function Screen({
  view,
  id,
  name,
  deadline,
  send,
  onLeave,
}: {
  view: View;
  id: string;
  name: string;
  deadline: number;
  send: (says: Says) => void;
  onLeave: () => void;
}) {
  const t = COPY[view.lang];
  const [picked, setPicked] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (view.phase !== "question") return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [view.phase]);

  if (view.phase === "lobby")
    return (
      <>
        <h1 className="big">{name || t.player.ok}</h1>
        <p className="lead">{t.player.waiting}</p>
        {/* While waiting and at the end: in between, a player stays. */}
        <button type="button" className="link leave" id="leave" onClick={onLeave}>
          {t.player.leave}
        </button>
      </>
    );
  if (view.phase === "end") {
    const mine = view.totals[id];
    const ranked = Object.entries(view.totals).sort(([, a], [, b]) => b.drunk - a.drunk);
    return (
      <>
        <h1 className="big">{t.over}</h1>
        {mine && <p className="lead">{t.player.summary(mine.drunk, mine.given)}</p>}
        <ol className="ranks">
          {ranked.map(([who, t]) => (
            <li key={who} className={who === id ? "me" : undefined}>
              {view.names[who]} <b>{t.drunk}</b>
            </li>
          ))}
        </ol>
        <button type="button" className="link leave" id="leave" onClick={onLeave}>
          {t.player.leave}
        </button>
      </>
    );
  }

  const level = view.level as Level;
  const style = { "--c": LEVEL[level].color, "--ink": LEVEL[level].ink } as React.CSSProperties;
  if (view.phase === "question") {
    const left = Math.max(0, Math.ceil((deadline - now) / 1000));
    if (!view.playing.includes(id))
      return <p className="lead">{t.player.nextOne}</p>;
    const done = picked !== null || view.answered.includes(id);
    return (
      <div className="answering" style={style}>
        <p className="top">
          <span>
            {view.n}/{view.total} {"\u00b7"} <b>{t.levels[level]}</b>
          </span>
          <b className="big">{left}</b>
        </p>
        {done || left === 0 ? (
          <p className="lead wait">{done ? t.player.sent : t.player.late}</p>
        ) : (
          <ol className="choices">
            {view.choices.map((text, i) => (
              <li key={text}>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(i);
                    send({ type: "answer", n: view.n, pick: i });
                  }}
                >
                  <b>{LETTERS[i]}</b>
                  <span>{text}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  }

  const mine = view.results[id];
  if (!mine) return <p className="lead">{t.player.nextOne}</p>;
  const giving = view.giver === id && !view.given;
  const received = view.given?.[id] ?? 0;
  const total = mine.drink + received;
  const title = mine.right ? t.player.wellPlayed : mine.pick === null ? t.player.noAnswer : t.failed;
  const answer = (
    <>
      {mine.right ? t.itWasIndeed : t.itWas}
      <b>{view.said[view.right]}</b>
      {mine.pick !== null && !mine.right ? t.not(view.said[mine.pick]) : "."}
    </>
  );
  // Seen it: on to the next question once everyone has. The one handing out, once they have.
  const onward = !giving && <Onward view={view} id={id} send={send} t={t} />;
  // Something to drink: the whole screen in the level's colour, the number large, as on the
  // phone passed around.
  if (total > 0 && !giving) {
    const why = [
      mine.drink > 0 &&
        (mine.last ? (mine.right ? t.player.lastRight : t.player.lastWrong) : t.player.wrong),
      received > 0 && t.player.from(received, view.names[view.giver!], mine.drink > 0),
    ].filter(Boolean);
    return (
      <div className="result soaked" style={style}>
        <div className="col">
          <h1 className="big">{title}</h1>
          <p className="sub">
            {answer}
            {why.map((w) => (
              <span key={String(w)} className="reason">
                {w}
              </span>
            ))}
            <Source question={view.credit} lang={view.lang} dry={LEVEL[level].ink} wet={LEVEL[level].ink} />
          </p>
          <p className="mid">
            <span className="big n">{total}</span>
            <span className="big w">{t.sips(total)}</span>
          </p>
          {mine.first && view.given && <p className="sub">{t.player.handedOut}</p>}
          {onward}
        </div>
      </div>
    );
  }
  return (
    <div className="result" style={style}>
      <h1 className="big">{title}</h1>
      <p className="lead">
        {answer}
        <Source question={view.credit} lang={view.lang} dry={CREAM} wet={CREAM} />
      </p>
      {mine.first && view.given && <p className="lead">{t.player.handedOut}</p>}
      {giving && <Give view={view} id={id} send={send} t={t} />}
      {!giving && !mine.first && <p className="lead">{t.player.nothing}</p>}
      {onward}
    </div>
  );
}

/** "Next", then how many the others are who have not tapped it yet. */
function Onward({
  view,
  id,
  send,
  t,
}: {
  view: Extract<View, { phase: "reveal" }>;
  id: string;
  send: (says: Says) => void;
  t: Copy;
}) {
  // Tapped, before the computer says so: no second tap.
  const [tapped, setTapped] = useState(false);
  const playing = Object.keys(view.results).length;
  if (tapped || view.ready.includes(id))
    return (
      <p className="lead onward" aria-live="polite">
        {t.player.waitingOthers(Math.max(view.ready.length, 1), playing)}
      </p>
    );
  return (
    <button
      type="button"
      className="cta onward"
      onClick={() => {
        setTapped(true);
        send({ type: "next", n: view.n });
      }}
    >
      {t.player.next}
    </button>
  );
}

/** The first right answer hands out the sips, as it likes, to the others. */
function Give({
  view,
  id,
  send,
  t,
}: {
  view: Extract<View, { phase: "reveal" }>;
  id: string;
  send: (says: Says) => void;
  t: Copy;
}) {
  const [to, setTo] = useState<Record<string, number>>({});
  const [sent, setSent] = useState(false);
  const others = Object.keys(view.results).filter((who) => who !== id);
  const left = view.sips - Object.values(to).reduce((a, b) => a + b, 0);
  if (!others.length) return null;
  return (
    <div className="give">
      <p className="lead">
        {t.player.give(view.sips, left)}
      </p>
      <ul>
        {others.map((who) => (
          <li key={who}>
            <span>{view.names[who]}</span>
            <button
              type="button"
              aria-label={t.less(view.names[who])}
              disabled={!to[who]}
              onClick={() => setTo({ ...to, [who]: to[who] - 1 })}
            >
              {"\u2212"}
            </button>
            <b>{to[who] ?? 0}</b>
            <button
              type="button"
              aria-label={t.more(view.names[who])}
              disabled={left === 0}
              onClick={() => setTo({ ...to, [who]: (to[who] ?? 0) + 1 })}
            >
              +
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="cta"
        disabled={left > 0 || sent}
        onClick={() => {
          setSent(true);
          send({ type: "give", n: view.n, to: Object.fromEntries(Object.entries(to).filter(([, n]) => n > 0)) });
        }}
      >
        {t.player.giveGo}
      </button>
    </div>
  );
}
