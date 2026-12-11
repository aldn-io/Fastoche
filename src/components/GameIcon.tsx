import type { EventKind } from "@/game/events";
import type { GameId } from "@/game/rules";

/** The games, the events as one of them, and each event. */
type Icon = GameId | "events" | EventKind;

/** Thick and round, like the titles' letters. */
const ICONS: Record<Icon, string> = {
  // A speech bubble with a question mark.
  quiz: `<path d="M4 3.5H20V17H12L7 21.5V17H4Z"/><path d="M9.6 8.3a2.4 2.4 0 1 1 3.4 2.2q-1 .5-1 1.4M12 14.2v.01" stroke-width="2.2"/>`,
  // A framed picture: a mountain under the sun.
  picture: `<rect x="2.8" y="4.2" width="18.4" height="15.6" rx="2.6"/><path d="M3.5 17.8L9.3 11.6L13.4 15.6L15.6 13.5L20.5 18.3" /><circle cx="16" cy="8.9" r="1.7" fill="#000" stroke-width="1.6"/>`,
  // Two circles that overlap, what they share filled.
  common: `<circle cx="9" cy="12" r="6.4"/><circle cx="15" cy="12" r="6.4"/><path d="M12 6.6Q14.6 9 14.6 12Q14.6 15 12 17.4Q9.4 15 9.4 12Q9.4 9 12 6.6Z" fill="#000" stroke-width="1"/>`,
  // A stopwatch.
  seconds: `<circle cx="12" cy="14" r="7.8"/><path d="M12 14V9.8M9.5 2.2H14.5M18.6 6.2L20 4.8"/>`,
  // A bomb, its fuse lit.
  potato: `<circle cx="10" cy="15" r="6.8" fill="#000"/><path d="M14.5 10.5L16.2 8.8Q18 7 19 8.2"/><path d="M20.2 2.4V4M22.8 5L21.8 6M16.8 3.4L17.8 4.4" stroke-width="2"/>`,
  // A target.
  figure: `<circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="3.6" fill="#000"/>`,
  // An auctioneer's hammer.
  bid: `<path d="M8.2 8.8L13.2 3.8L18.2 8.8L13.2 13.8Z" fill="#000"/><path d="M10.4 11.6L3.4 18.6M12.5 21H21"/>`,
  // A flash of lightning.
  first: `<path d="M13.5 2.5L5 13.5H11L10 21.5L19 10H13Z" fill="#000"/>`,
  // A spark.
  events: `<path d="M10 3L12.4 10.6L20 13L12.4 15.4L10 23L7.6 15.4L0.5 13L7.6 10.6Z" transform="translate(1 -1.5) scale(.95)" fill="#000" stroke-width="2"/><path d="M20 2V6M18 4H22" stroke-width="2"/>`,
  // The events, one by one. Two links of a chain.
  twins: `<rect x="2" y="7.5" width="12" height="9" rx="4.5"/><rect x="10" y="7.5" width="12" height="9" rx="4.5"/>`,
  shield: `<path d="M12 2.8L20 5.6V11.5Q20 18 12 21.5Q4 18 4 11.5V5.6Z"/><path d="M12 7V17" />`,
  // A hand mirror.
  mirror: `<circle cx="12" cy="8.8" r="6.4"/><path d="M12 15.5V21.5M9.8 8.8Q9.8 6.8 11.8 6.6"/>`,
  // A speech bubble that ends on dots.
  endWord: `<path d="M3 3.5H21V17H12L7 21.5V17H3Z"/><path d="M8 10.3v.01M12 10.3v.01M16 10.3v.01"/>`,
  // A no-entry sign.
  forbidden: `<circle cx="12" cy="12" r="9.2"/><path d="M5.8 5.8L18.2 18.2"/>`,
  // A top hat.
  vous: `<path d="M6.5 17V4H17.5V17" fill="#000"/><path d="M2.5 18.5H21.5"/>`,
  // A crown.
  title: `<path d="M3.5 18.5V6.5L8.5 11.5L12 4.5L15.5 11.5L20.5 6.5V18.5Z" fill="#000"/>`,
  // A bust on its plinth.
  statue: `<circle cx="12" cy="7" r="4" fill="#000"/><path d="M6 17Q6 13.5 12 13.5Q18 13.5 18 17Z" fill="#000"/><path d="M4 21H20"/>`,
  // A glass, clinking.
  toast: `<path d="M5 8H17L15.5 21.5H6.5Z"/><path d="M6 14H16" /><path d="M16 4.2L17 2.5M19.5 6.5L21.5 5.5"/>`,
};

const mask = (shapes: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

/**
 * In the text's colour or, with `dry` and `wet`, split along the liquid's surface like the words
 * (soak.ts). That is why it is a mask: soak.ts paints the background behind it.
 */
export function GameIcon({ game, dry, wet }: { game: Icon; dry?: string; wet?: string }) {
  const maskImage = mask(ICONS[game]);
  return (
    <span
      aria-hidden
      className="icon"
      data-dry={dry}
      data-wet={wet}
      style={{ maskImage, WebkitMaskImage: maskImage }}
    />
  );
}
