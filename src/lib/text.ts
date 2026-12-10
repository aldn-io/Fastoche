export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Non-breaking spaces, so that a question mark or a closing quote never sits alone on a line. */
export const tidy = (s: string) =>
  s.replace(/ (?=[?!:;\u00bb%\u20ac])/g, "\u00a0").replace(/\u00ab /g, "\u00ab\u00a0");
