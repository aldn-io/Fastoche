import { CODE_LETTERS, type Event, type Guest, MAX_GUESTS, NAME_LENGTH } from "./protocol";

/** Something to push a message down: an open event stream. */
export type Send = (data: string) => void;

interface Room {
  code: string;
  /** What the computer proves it is with. */
  key: string;
  hosts: Set<Send>;
  guests: Map<string, { name: string; phones: Set<Send> }>;
  /** The last view the computer sent, for a phone that connects late. */
  view: string | null;
  touched: number;
}

/** A room nobody is connected to goes after this long. */
export const IDLE = 30 * 60_000;
export const MAX_ROOMS = 2000;

/**
 * All the rooms, in this process only: there is one replica. On globalThis, so that every route
 * that imports this sees the same ones.
 */
const g = globalThis as typeof globalThis & { fastocheRooms?: Map<string, Room> };
const rooms = (g.fastocheRooms ??= new Map());

const random = (letters: string, n: number) => {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => letters[b % letters.length]).join("");
};

/** Rooms nobody uses any more. */
export function sweep(now = Date.now()) {
  for (const room of rooms.values())
    if (now - room.touched > IDLE && !room.hosts.size && ![...room.guests.values()].some((p) => p.phones.size))
      rooms.delete(room.code);
}

export function create(): { code: string; key: string } | null {
  sweep();
  if (rooms.size >= MAX_ROOMS) return null;
  let code: string;
  do code = random(CODE_LETTERS, 4);
  while (rooms.has(code));
  const key = random("abcdefghijklmnopqrstuvwxyz0123456789", 24);
  rooms.set(code, { code, key, hosts: new Set(), guests: new Map(), view: null, touched: Date.now() });
  return { code, key };
}

const find = (code: string) => {
  const room = rooms.get(code);
  if (room) room.touched = Date.now();
  return room;
};

export const exists = (code: string) => rooms.has(code);
export const isHost = (code: string, key: string) => rooms.get(code)?.key === key;

const guests = (room: Room): Guest[] =>
  [...room.guests].map(([id, p]) => ({ id, name: p.name, online: p.phones.size > 0 }));

function toHosts(room: Room, event: Event) {
  const data = JSON.stringify(event);
  for (const send of room.hosts) send(data);
}

/** The computer's stream: who is there now, then whatever they say. Returns how to close it. */
export function openHost(code: string, send: Send) {
  const room = find(code)!;
  room.hosts.add(send);
  send(JSON.stringify({ type: "guests", guests: guests(room) } satisfies Event));
  return () => room.hosts.delete(send);
}

/** A phone's stream: what the computer shows now, then every change. */
export function openGuest(code: string, id: string, send: Send) {
  const room = find(code)!;
  const guest = room.guests.get(id)!;
  guest.phones.add(send);
  if (room.view) send(room.view);
  toHosts(room, { type: "guests", guests: guests(room) });
  return () => {
    guest.phones.delete(send);
    room.touched = Date.now();
    toHosts(room, { type: "guests", guests: guests(room) });
  };
}

export type Joined = "ok" | "missing" | "full" | "taken" | "empty";

/** A phone gives its name, or changes it. */
export function join(code: string, id: string, raw: string): Joined {
  const room = find(code);
  if (!room) return "missing";
  const name = raw.replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH);
  if (!name) return "empty";
  for (const [other, p] of room.guests)
    if (other !== id && p.name.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr")) return "taken";
  const guest = room.guests.get(id);
  if (guest) guest.name = name;
  else if (room.guests.size >= MAX_GUESTS) return "full";
  else room.guests.set(id, { name, phones: new Set() });
  toHosts(room, { type: "guests", guests: guests(room) });
  return "ok";
}

export const isGuest = (code: string, id: string) => !!rooms.get(code)?.guests.has(id);

/** The computer leaves someone out. */
export function kick(code: string, id: string) {
  const room = find(code);
  if (!room?.guests.delete(id)) return;
  toHosts(room, { type: "guests", guests: guests(room) });
}

/** The computer shows something new: every phone follows. */
export function show(code: string, view: string) {
  const room = find(code);
  if (!room) return;
  room.view = view;
  for (const p of room.guests.values()) for (const send of p.phones) send(view);
}

/** A phone answers: the computer gets it, timed now. */
export function say(code: string, id: string, says: unknown, at = Date.now()) {
  const room = find(code);
  if (!room?.guests.has(id)) return false;
  toHosts(room, { type: "says", id, at, says } as Event);
  return true;
}

/** Only for the tests. */
export const reset = () => rooms.clear();
