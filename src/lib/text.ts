export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Non-breaking spaces, so that « ? » and the quotes never sit alone on a line. */
export const tidy = (s: string) => s.replace(/ (?=[?!:;»%€])/g, " ").replace(/« /g, "« ");

/** « la Norvège », « des footballeurs » as a button: « Norvège », « footballeurs ». The article stays in the sentence that gives the answer. */
export const bare = (s: string) => s.replace(/^(le |la |les |l'|des |the )/i, "");

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
