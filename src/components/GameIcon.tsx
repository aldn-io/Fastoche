import type { GameId } from "@/game/rules";

/** Thick and round, like the titles' letters. */
const ICONS: Record<GameId, string> = {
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
};

const mask = (shapes: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

/**
 * In the text's colour or, with `dry` and `wet`, split along the liquid's surface like the words
 * (soak.ts). That is why it is a mask: soak.ts paints the background behind it.
 */
export function GameIcon({ game, dry, wet }: { game: GameId; dry?: string; wet?: string }) {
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
