"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { State } from "@/game/state";
import { COPY } from "@/i18n";
import { settingsStore } from "@/lib/settings";
import { type Live, mirror, NOTHING } from "./mirror";
import { CODE } from "./protocol";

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

export const post = (code: string, body: object) =>
  fetch(`/api/room/${code}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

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
  // One after the other: sent together, a stale one could arrive last and stay on the screen.
  const sending = useRef(Promise.resolve());
  useEffect(() => {
    if (!room) return;
    const body = { id: room.id, says: { type: "mirror", mirror: JSON.parse(shown) } };
    // A request that hangs must not hold back the ones after it.
    const send = () => Promise.race([post(room.code, body), new Promise((done) => setTimeout(done, 4000))]);
    sending.current = sending.current.then(send).then(() => {}, () => {});
  }, [room, shown]);
  /** Leaves the big screen: the game goes on, on this phone alone. */
  const leave = room
    ? () => {
        const { code, id } = room;
        setRoom(null);
        history.replaceState(null, "", location.pathname);
        sending.current = sending.current.then(() => post(code, { id, leave: true })).then(() => {}, () => {});
      }
    : null;
  return leave;
}
