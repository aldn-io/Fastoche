"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { CREME, LEVEL, type Level } from "@/game/rules";
import { levelName } from "@/party/match";
import { phoneId, store } from "@/party/phone";
import { NAME_LENGTH, type Says, type View } from "@/party/protocol";
import { plural } from "@/lib/text";
import { Source } from "../Source";
import { LETTERS } from "./Host";
import "./party.css";

const NAME_KEY = "fastoche.salle.name";

const REFUSED: Record<string, string> = {
  taken: "Ce prénom est déjà pris.",
  full: "La partie est pleine.",
  missing: "Cette partie n'existe plus.",
  empty: "Il faut un prénom.",
};

type Stage = "check" | "name" | "in" | "gone";

/** « Salle » on a player's phone: a name, then the answers to tap. */
export function Player({ code }: { code: string }) {
  const router = useRouter();
  const [id, setId] = useState("");
  const [stage, setStage] = useState<Stage>("check");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  /** What shows, and when its question stops on this phone's clock. */
  const [shown, setShown] = useState<{ view: View; deadline: number } | null>(null);
  const [lost, setLost] = useState(false);
  /** A new stream, after one closed for good while still in the game. */
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const mine = phoneId();
    const known = store.get(NAME_KEY) ?? "";
    fetch(`/api/salle/${code}?id=${mine}&check`)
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
    const source = new EventSource(`/api/salle/${code}?id=${id}`);
    source.onmessage = (e) => {
      const view: View = JSON.parse(e.data);
      setShown({ view, deadline: view.phase === "question" ? Date.now() + view.left : 0 });
      setLost(false);
    };
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return setLost(true);
      // Left out by the computer, or the room is gone: ask again.
      source.close();
      fetch(`/api/salle/${code}?id=${id}&check`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((r: { joined: boolean }) => (r.joined ? setTries((t) => t + 1) : setStage("name")))
        .catch(() => setStage("gone"));
    };
    return () => source.close();
  }, [stage, code, id, tries]);

  const send = (says: Says) =>
    fetch(`/api/salle/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, says }),
    }).catch(() => {});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/salle/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name }),
    }).catch(() => null);
    if (!res) return setError("Pas de réseau.");
    if (res.ok) {
      store.set(NAME_KEY, name.trim());
      return setStage("in");
    }
    const { error } = await res.json().catch(() => ({ error: "" }));
    if (error === "missing") setStage("gone");
    else setError(REFUSED[error] ?? "Ça n'a pas marché.");
  };

  if (stage === "gone")
    return (
      <main className="phone">
        <h1 className="big">
          <Link href="/" className="home">
            Fastoche
          </Link>
        </h1>
        <p className="lead">La partie {code} n&apos;existe plus. Scanne le QR code affiché sur l&apos;écran.</p>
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
        <p className="lead">Partie {code}. Ton prénom, et regarde le grand écran.</p>
        <form onSubmit={submit} className="name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_LENGTH}
            placeholder="Prénom"
            autoComplete="given-name"
            enterKeyHint="go"
            aria-label="Prénom"
            autoFocus
          />
          <button type="submit" className="cta" disabled={!name.trim()}>
            J&apos;y vais
          </button>
          {error && <p className="warn">{error}</p>}
        </form>
      </main>
    );
  if (!shown)
    return (
      <main className="phone">
        <p className="lead">Connexion…</p>
      </main>
    );
  return (
    <main className="phone" key={`${shown.view.phase}${"n" in shown.view ? shown.view.n : ""}`}>
      {lost && <p className="warn">Connexion perdue, ça revient…</p>}
      <Screen
        view={shown.view}
        id={id}
        name={name}
        deadline={shown.deadline}
        send={send}
        onLeave={async () => {
          await fetch(`/api/salle/${code}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, leave: true }),
          }).catch(() => {});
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
        <h1 className="big">{name || "C'est bon"}</h1>
        <p className="lead">Tu es dans la partie. Ça commence sur le grand écran.</p>
        {/* Only while waiting: once it has started, a player stays to the end. */}
        <button type="button" className="link leave" id="leave" onClick={onLeave}>
          Quitter la partie
        </button>
      </>
    );
  if (view.phase === "end") {
    const mine = view.totals[id];
    const ranked = Object.entries(view.totals).sort(([, a], [, b]) => b.drunk - a.drunk);
    return (
      <>
        <h1 className="big">C&apos;est fini</h1>
        {mine && (
          <p className="lead">
            Tu as bu {plural(mine.drunk, "gorgée")} et tu en as distribué {mine.given}.
          </p>
        )}
        <ol className="ranks">
          {ranked.map(([who, t]) => (
            <li key={who} className={who === id ? "me" : undefined}>
              {view.names[who]} <b>{t.drunk}</b>
            </li>
          ))}
        </ol>
      </>
    );
  }

  const level = view.level as Level;
  const style = { "--c": LEVEL[level].color, "--ink": LEVEL[level].ink } as React.CSSProperties;
  if (view.phase === "question") {
    const left = Math.max(0, Math.ceil((deadline - now) / 1000));
    if (!view.playing.includes(id))
      return <p className="lead">Tu joues à la prochaine question.</p>;
    const done = picked !== null || view.answered.includes(id);
    return (
      <div className="answering" style={style}>
        <p className="top">
          <span>
            {view.n}/{view.total} · <b>{levelName(level)}</b>
          </span>
          <b className="big">{left}</b>
        </p>
        {done || left === 0 ? (
          <p className="lead wait">{done ? "C'est envoyé. On attend les autres…" : "Trop tard !"}</p>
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
  if (!mine) return <p className="lead">Tu joues à la prochaine question.</p>;
  const giving = view.giver === id && !view.given;
  const received = view.given?.[id] ?? 0;
  const total = mine.drink + received;
  const title = mine.right ? "Bien joué" : mine.pick === null ? "Pas répondu" : "Raté";
  const answer = (
    <>
      C&apos;était {mine.right && "bien "}<b>{view.said[view.right]}</b>
      {mine.pick !== null && !mine.right ? `, pas ${view.said[mine.pick]}.` : "."}
    </>
  );
  // Something to drink: the whole screen in the level's colour, the number large, as on the
  // phone passed around.
  if (total > 0 && !giving) {
    const why = [
      mine.drink > 0 &&
        (mine.last ? (mine.right ? "Le dernier à répondre." : "Faux et le dernier : double.") : "Faux."),
      received > 0 && `${mine.drink > 0 ? "Plus " : ""}${received} de la part de ${view.names[view.giver!]}.`,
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
            <Source question={view.credit} lang="fr" dry={LEVEL[level].ink} wet={LEVEL[level].ink} />
          </p>
          <p className="mid">
            <span className="big n">{total}</span>
            <span className="big w">{total > 1 ? "gorgées" : "gorgée"}</span>
          </p>
          {mine.first && view.given && <p className="sub">C&apos;est distribué.</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="result" style={style}>
      <h1 className="big">{title}</h1>
      <p className="lead">
        {answer}
        <Source question={view.credit} lang="fr" dry={CREME} wet={CREME} />
      </p>
      {mine.first && view.given && <p className="lead">C&apos;est distribué.</p>}
      {giving && <Give view={view} id={id} send={send} />}
      {!giving && !mine.first && <p className="lead">Tu ne bois rien.</p>}
    </div>
  );
}

/** The first right answer hands out the sips, as it likes, to the others. */
function Give({
  view,
  id,
  send,
}: {
  view: Extract<View, { phase: "reveal" }>;
  id: string;
  send: (says: Says) => void;
}) {
  const [to, setTo] = useState<Record<string, number>>({});
  const [sent, setSent] = useState(false);
  const others = Object.keys(view.results).filter((who) => who !== id);
  const left = view.sips - Object.values(to).reduce((a, b) => a + b, 0);
  if (!others.length) return null;
  return (
    <div className="give">
      <p className="lead">
        Tu distribues {plural(view.sips, "gorgée")}. {left > 0 ? `Encore ${left}.` : "C'est bon ?"}
      </p>
      <ul>
        {others.map((who) => (
          <li key={who}>
            <span>{view.names[who]}</span>
            <button
              type="button"
              aria-label={`Une de moins pour ${view.names[who]}`}
              disabled={!to[who]}
              onClick={() => setTo({ ...to, [who]: to[who] - 1 })}
            >
              −
            </button>
            <b>{to[who] ?? 0}</b>
            <button
              type="button"
              aria-label={`Une de plus pour ${view.names[who]}`}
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
        Distribuer
      </button>
    </div>
  );
}
