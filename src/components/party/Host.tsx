"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COPY } from "@/game/copy";
import {
  type Category,
  COUNTS,
  countCards,
  CREME,
  deal,
  decks,
  isChoice,
  LEVEL,
  type Level,
  LEVELS,
  MAX_PLAYERS,
  type ModeId,
  MODE_IDS,
  MODES,
  playableCount,
  sorting,
} from "@/game/rules";
import { allIn, begin, close, hear, LOBBY, type Match, next, view } from "@/party/match";
import { choices as choiceTexts, levelName, questionText } from "@/party/match";
import type { Event, Guest, Mirror } from "@/party/protocol";
import { useQuestions } from "@/lib/questions";
import { plural } from "@/lib/text";
import { Qr } from "./Qr";
import type { Picture } from "@/game/rules";
import "./party.css";

const GAMES = ["quiz", "picture", "common"] as const;
type Game = (typeof GAMES)[number];
const SECONDS = [10, 20, 30] as const;
/** Each answer's letter, on the screen and on the phones. */
export const LETTERS = ["A", "B", "C", "D"];
const STORE = "fastoche.salle";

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
    let stop = false;
    const connect = async (fresh: boolean) => {
      let r = fresh ? null : saved();
      if (!r) {
        const res = await fetch("/api/salle", { method: "POST" }).catch(() => null);
        if (!res?.ok) return setLost(true);
        r = (await res.json()) as Room;
        try {
          sessionStorage.setItem(STORE, JSON.stringify(r));
        } catch {}
      }
      if (stop) return;
      setRoom(r);
      source = new EventSource(`/api/salle/${r.code}?key=${r.key}`);
      source.onmessage = (e) => handler.current(JSON.parse(e.data));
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
      source?.close();
    };
  }, []);
  return { room, lost };
}

const toggle = <T,>(list: readonly T[], item: T, order: readonly T[]) =>
  list.includes(item) ? list.filter((x) => x !== item) : order.filter((x) => x === item || list.includes(x));

/** « Salle »: the game on the big screen, the answers on every player's phone. */
export function Host() {
  const questions = useQuestions();
  const [guests, setGuests] = useState<readonly Guest[]>([]);
  const [match, setMatch] = useState<Match>(LOBBY);
  /** « Chacun son téléphone », or « Écran »: one phone runs the game as ever, the screen shows it. */
  const [kind, setKind] = useState<"each" | "screen">("each");
  const [mirrored, setMirrored] = useState<Mirror | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Every name seen, so that someone gone still has one in the totals.
  const [names, setNames] = useState<Readonly<Record<string, string>>>({});

  const { room, lost } = useRoom((event) => {
    if (event.type === "guests") {
      setGuests(event.guests);
      setNames((old) => ({ ...old, ...Object.fromEntries(event.guests.map((g) => [g.id, g.name])) }));
    } else if (event.says.type === "mirror") setMirrored(event.says.mirror);
    else
      setMatch((m) => {
        const heard = hear(m, event.id, event.says, event.at, Date.now());
        // Everyone answered: no need to wait for the clock.
        return heard.stage.phase === "question" && allIn(heard) ? close(heard, heard.stage.n) : heard;
      });
  });

  const [games, setGames] = useState<readonly Game[]>(["quiz"]);
  const [levels, setLevels] = useState<readonly Level[]>(LEVELS);
  const [off, setOff] = useState<readonly Category[]>([]);
  const [count, setCount] = useState(20);
  const [mode, setMode] = useState<ModeId>("fastoche");
  const [seconds, setSeconds] = useState<number>(20);
  const [adult, setAdult] = useState(false);

  const shown = sorting([...games]);
  const categories = shown.filter((c) => !off.includes(c));
  const deck = useMemo(
    () => decks([...games], questions ?? [], [], levels, categories, MAX_PLAYERS, adult),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- categories is made from these
    [games, questions, levels, off, adult],
  );
  const available = countCards(deck);
  const online = guests.filter((g) => g.online).map((g) => g.id);
  const { stage } = match;

  // The phones show what the screen shows, in order.
  const posting = useRef(Promise.resolve());
  const post = useCallback(
    (body: object) => {
      if (!room) return;
      posting.current = posting.current.then(() =>
        fetch(`/api/salle/${room.code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: room.key, ...body }),
        }).then(
          () => {},
          () => {},
        ),
      );
    },
    [room],
  );
  const shownNow = JSON.stringify(view(match, names, 0));
  useEffect(() => {
    post({ view: view(match, names, Date.now()) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sent again only when it changes
  }, [shownNow, post]);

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

  const url = !room ? "" : kind === "each" ? `${location.origin}/j/${room.code}` : `${location.origin}/?ecran=${room.code}`;
  const screenOn = kind === "screen" && mirrored !== null;

  if (kind === "screen" && mirrored && mirrored.phase !== "idle") return <MirrorScreen mirror={mirrored} />;
  const nameOf = (id: string) => names[id] ?? "?";

  if (stage.phase === "lobby")
    return (
      <main className="salle lobby">
        <section className="join">
          <h1 className="big">Fastoche</h1>
          <p className="lead">
            {kind === "each"
              ? "Chacun répond sur son téléphone. Le plus rapide distribue, le dernier boit."
              : "Le jeu sur un téléphone, les questions sur grand écran."}
          </p>
          {room ? (
            <>
              <div className="scan">
                <Qr text={url} label={`QR code vers ${url}`} />
                {kind === "each" ? (
                  <div>
                    <p>Scanne, ou va sur</p>
                    <p className="url">
                      <b>{location.host}/j/</b>
                      <b className="code big">{room.code}</b>
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="big code-title">{screenOn ? "Téléphone relié" : "Scanne avec le téléphone du jeu"}</p>
                    <p>
                      {screenOn
                        ? "Lance la partie sur le téléphone : les questions s'affichent ici."
                        : "Il joue comme d'habitude, et l'écran montre les questions à tout le monde."}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="lead">{lost ? "Impossible de créer la partie. Recharge la page." : "Création de la partie…"}</p>
          )}
          {lost && room && <p className="warn">Connexion perdue, ça revient…</p>}
          {kind === "screen" ? (
            mirrored?.phase === "idle" &&
            mirrored.players.length > 0 && (
              <>
                <h2 className="lab">{plural(mirrored.players.length, "joueur")}, sur le téléphone</h2>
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
            {guests.length ? plural(guests.length, "joueur") : "Personne pour l'instant"}
          </h2>
          <ul className="guests">
            {guests.map((g) => (
              <li key={g.id} className={g.online ? undefined : "away"}>
                {g.name}
                <button type="button" aria-label={`Retirer ${g.name}`} onClick={() => post({ kick: g.id })}>
                  ×
                </button>
              </li>
            ))}
          </ul>
            </>
          )}
        </section>
        <section className="setup">
          <h2 className="lab">Comment on joue</h2>
          <div className="kinds">
            <button type="button" aria-pressed={kind === "each"} onClick={() => setKind("each")}>
              <b>Chacun son téléphone</b>
              <span>Les questions ici, chacun répond sur son téléphone. Le plus rapide distribue, le dernier boit.</span>
            </button>
            <button type="button" aria-pressed={kind === "screen"} onClick={() => setKind("screen")}>
              <b>Un téléphone, et l&apos;écran</b>
              <span>Le jeu habituel, sur un téléphone qu&apos;on se passe. L&apos;écran montre les questions à tout le monde.</span>
            </button>
          </div>
          {kind === "each" && (
            <>
          <h2 className="lab">Jeux</h2>
          <div className="chips">
            {GAMES.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={games.includes(g)}
                onClick={() => games.length > 1 || !games.includes(g) ? setGames(toggle(games, g, GAMES)) : undefined}
              >
                {COPY.fr.games[g].name}
              </button>
            ))}
          </div>
          <h2 className="lab">Niveaux</h2>
          <div className="chips">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                className="level"
                style={{ "--c": LEVEL[l].color } as React.CSSProperties}
                aria-pressed={levels.includes(l)}
                onClick={() => levels.length > 1 || !levels.includes(l) ? setLevels(toggle(levels, l, LEVELS)) : undefined}
              >
                {COPY.fr.levels[l]}
              </button>
            ))}
          </div>
          <h2 className="lab">Catégories</h2>
          <div className="chips small">
            {shown.map((c) => (
              <button key={c} type="button" aria-pressed={!off.includes(c)} onClick={() => setOff(toggle(off, c, shown))}>
                {c}
              </button>
            ))}
          </div>
          <div className="row">
            <div>
              <h2 className="lab">Questions</h2>
              <div className="chips">
                {COUNTS.map((c) => (
                  <button key={c} type="button" aria-pressed={count === c} disabled={c > available} onClick={() => setCount(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="lab">Temps</h2>
              <div className="chips">
                {SECONDS.map((s) => (
                  <button key={s} type="button" aria-pressed={seconds === s} onClick={() => setSeconds(s)}>
                    {s}&nbsp;s
                  </button>
                ))}
              </div>
            </div>
          </div>
          <h2 className="lab">Gorgées</h2>
          <div className="chips">
            {MODE_IDS.map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {MODES[m].name}
              </button>
            ))}
          </div>
          <p className="why">
            {mode === "fastoche"
              ? "De 5 gorgées pour une question de bébé à 1 pour une impossible."
              : "De 1 gorgée pour une question de bébé à 5 pour une impossible."}{" "}
            Le premier à trouver les distribue, ceux qui ratent les boivent, le dernier aussi.
          </p>
          <button type="button" role="switch" className="toggle" aria-checked={adult} onClick={() => setAdult(!adult)}>
            <span>
              <b>Questions +18</b>
              <small>Un tour sur quatre.</small>
            </span>
            <i aria-hidden />
          </button>
          <button
            type="button"
            className="cta"
            disabled={!questions || !online.length || !available}
            onClick={start}
          >
            {!questions
              ? "Chargement…"
              : !available
                ? "Aucune question"
                : online.length
                  ? `C'est parti, ${plural(Math.min(count, playableCount(available, count)), "question")}`
                  : "En attente de joueurs"}
          </button>
            </>
          )}
          {kind === "screen" && (
            <p className="why">
              Les jeux, les niveaux et les catégories se choisissent sur le téléphone, comme d&apos;habitude.
            </p>
          )}
        </section>
      </main>
    );

  if (stage.phase === "end") {
    const ranked = Object.entries(match.totals).sort(([, a], [, b]) => b.drunk - a.drunk || a.given - b.given);
    return (
      <main className="salle end">
        <h1 className="big">C&apos;est fini</h1>
        <table className="totals">
          <thead>
            <tr>
              <th />
              <th>Bues</th>
              <th>Distribuées</th>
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
          Rejouer
        </button>
      </main>
    );
  }

  const { turn, n } = stage;
  const { level } = turn.card;
  const texts = choiceTexts(turn);
  const left = stage.phase === "question" ? Math.max(0, Math.ceil((stage.deadline - now) / 1000)) : 0;
  const right = turn.choices.findIndex((c) => c === 0);
  return (
    <main className="salle play" style={{ "--c": LEVEL[level].color, "--ink": LEVEL[level].ink } as React.CSSProperties}>
      <header>
        <span>
          Question {n} sur {match.turns.length}
        </span>
        <span>
          <b>{levelName(level)}</b>, {COPY.fr.category(turn.card.category)}
        </span>
        <span className="stakes">{plural(MODES[match.mode].sips(level), "gorgée")}</span>
      </header>
      <h1 className={questionText(turn).length > 80 ? "q long" : "q"}>{questionText(turn)}</h1>
      <Visual image={turn.card.image} images={turn.card.images} />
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
            {stage.answers.size} sur {stage.playing.length} ont répondu
            {stage.answers.size > 0 && ` : ${[...stage.answers.keys()].map(nameOf).join(", ")}`}
          </p>
        </footer>
      ) : (
        <footer className="verdict">
          <ul>
            {stage.giver && (
              <li className="gives">
                <b>{nameOf(stage.giver)}</b>{" "}
                {stage.given
                  ? `a distribué ${Object.entries(stage.given)
                      .map(([id, s]) => `${s} à ${nameOf(id)}`)
                      .join(", ")}`
                  : `distribue ${plural(stage.sips, "gorgée")} depuis son téléphone…`}
              </li>
            )}
            {Object.entries(stage.results)
              .filter(([, r]) => r.drink > 0)
              .sort(([, a], [, b]) => b.drink - a.drink)
              .map(([id, r]) => (
                <li key={id}>
                  <b>{nameOf(id)}</b> boit {r.drink}
                  <small>
                    {[r.pick === null ? "pas répondu" : !r.right && "faux", r.last && "dernier"].filter(Boolean).join(" et ")}
                  </small>
                </li>
              ))}
            {!stage.giver && Object.values(stage.results).every((r) => !r.right) && <li>Personne n&apos;a trouvé.</li>}
          </ul>
          <button type="button" className="cta" onClick={onward}>
            {n < match.turns.length ? "Suivante" : "Les comptes"}
          </button>
        </footer>
      )}
    </main>
  );
}

/** The flag, the outline, the photo or the faces of a picture question. */
function Visual({ image, images }: { image?: Picture | null; images?: readonly Picture[] | null }) {
  if (images)
    return (
      <div
        className={`visual faces n${images.length}`}
        style={{ "--n": images.length, "--r": images[0].kind === "flag" ? 1.5 : 0.8 } as React.CSSProperties}
      >
        {/* In a row, or two by two when that makes them larger (party.css). */}
        <div className={images[0].kind === "flag" ? "flags" : undefined}>
          {images.map(({ src }) => (
            // eslint-disable-next-line @next/next/no-img-element -- straight from Commons, already its size
            <img key={src} src={src} alt="" />
          ))}
        </div>
      </div>
    );
  if (!image) return null;
  const { src, kind } = image;
  return (
    <div className="visual">
      {kind === "shape" ? (
        <span className="outline" style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`, background: CREME }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- an SVG or a Commons thumbnail
        <img src={src} alt="" />
      )}
    </div>
  );
}

/** « Écran »: what the phone running the game shows, large. */
function MirrorScreen({ mirror }: { mirror: Exclude<Mirror, { phase: "idle" }> }) {
  if (mirror.phase === "end")
    return (
      <main className="salle end">
        <h1 className="big">C&apos;est fini</h1>
        <table className="totals">
          <thead>
            <tr>
              <th />
              <th>Bues</th>
              <th>Distribuées</th>
            </tr>
          </thead>
          <tbody>
            {mirror.players.map((p) => (
              <tr key={p.name}>
                <th>{p.name}</th>
                <td>{p.drunk}</td>
                <td>{p.given}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    );
  const level = mirror.level as Level;
  const answered = mirror.right !== null;
  return (
    <main className="salle mirror" style={{ "--c": LEVEL[level].color } as React.CSSProperties}>
      {/* As on the phone: the question on one side, the answers on the other, in the same order. */}
      <section className="ask">
        <p className="meta">
          {mirror.game} · <b>{levelName(level)}</b>
          {mirror.category && `, ${mirror.category.toLowerCase()}`}
        </p>
        {mirror.who && <p className="who big">{mirror.who}</p>}
        <h1 className={mirror.text.length > 90 ? "long" : undefined}>{mirror.text}</h1>
        <Visual image={mirror.image} images={mirror.images} />
        {mirror.answer && (
          <p className="answer">
            C&apos;était <b>{mirror.answer}</b>
          </p>
        )}
      </section>
      <section className="reply">
        {mirror.choices && (
          <ol className={mirror.image || mirror.images ? "answers two" : "answers"}>
            {mirror.choices.map((text, i) => (
              <li key={text} className={!answered ? undefined : i === mirror.right ? "good" : i === mirror.picked ? "bad" : "out"}>
                {text}
              </li>
            ))}
          </ol>
        )}
        <p className="stake">
          <b className="big">{mirror.sips}</b> {mirror.sips > 1 ? "gorgées" : "gorgée"}
        </p>
      </section>
    </main>
  );
}
