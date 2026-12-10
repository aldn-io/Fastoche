import { CODE } from "./protocol";

/** Where the game lives, whatever page a QR code was made on. */
const HOME = "fastoche.aldn.io";

/**
 * Where a scanned QR code, or a typed code, leads inside the game: a room to answer in (/j/CODE),
 * a big screen to show this phone's game on (/?screen=CODE), or nowhere it knows.
 */
export function destination(text: string, origin: string): string | null {
  const typed = text.trim().toUpperCase();
  if (CODE.test(typed)) return `/j/${typed}`;
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.origin !== origin && url.host !== HOME) return null;
  const room = url.pathname.match(/^\/j\/([a-z]{4})\/?$/i)?.[1].toUpperCase();
  if (room && CODE.test(room)) return `/j/${room}`;
  const screen = url.searchParams.get("screen")?.toUpperCase();
  if (url.pathname === "/" && screen && CODE.test(screen)) return `/?screen=${screen}`;
  return null;
}
