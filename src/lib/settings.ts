import { useSyncExternalStore } from "react";
import type { Lang } from "@/i18n";

/** What the settings sheet keeps in this browser from one evening to the next. */
interface Settings {
  /** The language a game starts in; the flag still switches it during the game. */
  lang: Lang;
  /** The liquid follows the phone's tilt. */
  tilt: boolean;
  /** The ticking, the buzzer and the bang, with the vibrations that go with them. */
  sound: boolean;
}

const KEY = "fastoche-settings";
const DEFAULTS: Settings = { lang: "fr", tilt: true, sound: true };
const listeners = new Set<() => void>();
/** Read once, then kept here: the same object until something changes, as React wants. */
let current: Settings | null = null;

export function settings(): Settings {
  if (current) return current;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings>;
    current = {
      lang: saved.lang === "en" ? "en" : "fr",
      tilt: saved.tilt !== false,
      sound: saved.sound !== false,
    };
  } catch {
    current = DEFAULTS;
  }
  return current;
}

export function changeSettings(change: Partial<Settings>) {
  current = { ...settings(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private window or storage off: the choice lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore. The server cannot know the browser's choices: it renders the defaults. */
export const settingsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: settings,
  server: () => DEFAULTS,
};

/** The settings, kept up to date. */
export const useSettings = () => useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.server);

/** The language chosen in the settings: the screens outside a game follow it. */
export const useLang = () => useSettings().lang;
