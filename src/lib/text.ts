export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Non-breaking spaces, so that « ? » and the quotes never sit alone on a line. */
export const tidy = (s: string) => s.replace(/ (?=[?!:;»%€])/g, " ").replace(/« /g, "« ");

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
