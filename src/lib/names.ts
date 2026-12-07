const KEY = "fastoche-names";

/** The players' names stay in this browser from one evening to the next. */
export function loadNames(): string[] {
  try {
    const names: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(names) ? names.filter((n) => typeof n === "string") : [];
  } catch {
    return [];
  }
}

export function saveNames(names: readonly string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(names));
  } catch {
    // Private window or storage off: the game works without it.
  }
}
