"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { State } from "@/game/state";
import { COPY } from "@/i18n";
import { settingsStore } from "@/lib/settings";
import { type Live, mirror, NOTHING } from "./mirror";
import { BEAT, CODE } from "./protocol";

const ID_KEY = "fastoche.room.id";

export const store = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
};

/** Ids of phones that run the game for the big screen, not players: named after the phone, never asked a name. */
export const SCREEN_ID = "screen";

/**
 * This phone's id: the same for every game, so that a reload finds its place again. The phone that
 * runs the game for the big screen has another one, so that scanning in to play still asks its name.
 */
export function phoneId(screen = false) {
  const key = screen ? `${ID_KEY}.screen` : ID_KEY;
  let id = store.get(key);
  if (!id || !/^[a-z0-9]{8,32}$/.test(id) || id.startsWith(SCREEN_ID) !== screen) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");
    if (screen) id = SCREEN_ID + id;
    else if (id.startsWith(SCREEN_ID)) id = "a" + id.slice(1);
    store.set(key, id);
  }
  return id;
}

/** A request on a bad network can hang for minutes: given up after this long. */
const WAIT = 5000;
/** How long before a request that failed is tried again. */
const AGAIN = 500;

export const post = (code: string, body: object) => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT);
  return fetch(`/api/room/${code}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: stop.signal,
  }).finally(() => clearTimeout(timer));
};

/** Whether a request is done with: it went through, or the server turned it down for good. */
const done = (res: Response) => res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
const pause = () => new Promise((wake) => setTimeout(wake, AGAIN));

/** Sends something once, tried again a few times if the network loses it. Saying it twice does no harm. */
export async function deliver(code: string, body: object, tries = 5) {
  for (let i = 0; i < tries; i++) {
    if (await post(code, body).then(done, () => false)) return true;
    await pause();
  }
  return false;
}

/**
 * Sends what the screen shows, the latest only: one request at a time, and the last one tried again
 * until it goes through. A view lost on a bad network would leave every phone on the one before.
 * `make` is called at each try, so that the time left in it is the time left then.
 */
export function latest(code: string) {
  let next: (() => object) | null = null;
  let busy = false;
  const flush = async () => {
    if (busy) return;
    busy = true;
    while (next) {
      const make = next;
      if (await post(code, make()).then(done, () => false)) {
        if (next === make) next = null;
      } else await pause();
    }
    busy = false;
  };
  return (make: () => object) => {
    next = make;
    void flush();
  };
}

/** A stream that has not heard the server's beat (protocol.ts) for this long is dead. */
const SILENT = BEAT * 2 + 5000;

/**
 * Calls `dead` when a stream has heard nothing, not even the server's beat, for too long: a phone that
 * slept, or a network that dropped it without closing it. Returns how to stop watching.
 */
export function watchdog(source: EventSource, dead: () => void) {
  let heard = Date.now();
  const hear = () => (heard = Date.now());
  source.addEventListener("message", hear);
  source.addEventListener("beat", hear);
  source.addEventListener("open", hear);
  const check = () => {
    if (Date.now() - heard > SILENT) dead();
  };
  const timer = setInterval(check, 5000);
  // Back from sleep: check at once.
  const wake = () => document.visibilityState === "visible" && check();
  document.addEventListener("visibilitychange", wake);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", wake);
  };
}

let live = NOTHING;
const watchers = new Set<() => void>();
function tell(next: Partial<Live>) {
  live = { ...live, ...next };
  for (const w of watchers) w();
}
/** What round `turn` shows now. Another round starting clears what was left from the last one. */
function at(turn: number, next: Partial<Live>) {
  tell(turn === live.turn ? next : { ...NOTHING, turn, ...next });
}
export function showStep(turn: number, step: string) {
  if (turn !== live.turn || step !== live.step) at(turn, { step });
}
export function showGiven(turn: number, given: readonly number[] | null) {
  at(turn, { given });
}
export function showClock(turn: number, clock: Live["clock"]) {
  if (turn !== live.turn || clock?.left !== live.clock?.left || clock?.total !== live.clock?.total) at(turn, { clock });
}
const watch = (w: () => void) => {
  watchers.add(w);
  return () => watchers.delete(w);
};
/**
 * One phone and the screen: opened from the big screen's QR code (/?screen=CODE), the game on this phone shows
 * there too. The phone plays as ever; every change goes to the big screen. Returns how to leave it.
 */
export function useMirror(state: State) {
  const now = useSyncExternalStore(
    watch,
    () => live,
    () => NOTHING,
  );
  const [room, setRoom] = useState<{ code: string; id: string } | null>(null);
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("screen")?.toUpperCase();
    if (!code || !CODE.test(code)) return;
    const id = phoneId(true);
    (async () => {
      // Another phone may have the name already.
      const { phone } = COPY[settingsStore.get().lang];
      for (const name of [1, 2, 3].map(phone)) {
        const res = await post(code, { id, name }).catch(() => null);
        if (res?.ok) return setRoom({ code, id });
        if (res?.status !== 409) return;
      }
    })();
  }, []);
  const shown = room ? JSON.stringify(mirror(state, now)) : "";
  // The latest only, tried again until it goes through: a stale one never arrives last.
  const send = useMemo(() => room && latest(room.code), [room]);
  useEffect(() => {
    if (!room || !send) return;
    const body = { id: room.id, says: { type: "mirror", mirror: JSON.parse(shown) } };
    send(() => body);
  }, [room, send, shown]);
  /** Leaves the big screen: the game goes on, on this phone alone. */
  const leave = room
    ? () => {
        const { code, id } = room;
        setRoom(null);
        history.replaceState(null, "", location.pathname);
        void deliver(code, { id, leave: true });
      }
    : null;
  return leave;
}
