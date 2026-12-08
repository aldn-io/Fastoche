import type { ReactNode } from "react";
import type { GameId } from "@/game/rules";

/** In the text's colour. Thick and round, like the titles' letters. */
const ICONS: Record<GameId, ReactNode> = {
  // A speech bubble with a question mark.
  quiz: (
    <>
      <path d="M4 3.5 H20 V17 H12 L7 21.5 V17 H4 Z" />
      <path d="M9.6 8.3 a2.4 2.4 0 1 1 3.4 2.2 q-1 .5 -1 1.4 M12 14.2 v.01" strokeWidth="2.2" />
    </>
  ),
  // A stopwatch.
  seconds: (
    <>
      <circle cx="12" cy="14" r="7.8" />
      <path d="M12 14 V9.8 M9.5 2.2 H14.5 M18.6 6.2 L20 4.8" />
    </>
  ),
  // A bomb, its fuse lit.
  potato: (
    <>
      <circle cx="10" cy="15" r="6.8" fill="currentColor" />
      <path d="M14.5 10.5 L16.2 8.8 Q18 7 19 8.2" />
      <path d="M20.2 2.4 V4 M22.8 5 L21.8 6 M16.8 3.4 L17.8 4.4" strokeWidth="2" />
    </>
  ),
  // A target.
  figure: (
    <>
      <circle cx="12" cy="12" r="9.4" />
      <circle cx="12" cy="12" r="3.6" fill="currentColor" />
    </>
  ),
  // An auctioneer's hammer.
  bid: (
    <>
      <path d="M8.2 8.8 L13.2 3.8 L18.2 8.8 L13.2 13.8 Z" fill="currentColor" />
      <path d="M10.4 11.6 L3.4 18.6 M12.5 21 H21" />
    </>
  ),
  // A flash of lightning.
  first: <path d="M13.5 2.5 L5 13.5 H11 L10 21.5 L19 10 H13 Z" fill="currentColor" />,
};

export function GameIcon({ game }: { game: GameId }) {
  return (
    <svg
      aria-hidden
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[game]}
    </svg>
  );
}

/** A game's name after its icon, for a title. The icon takes a single colour: the name may be split. */
export function IconTitle({ game, dry, wet, children }: { game: GameId; dry: string; wet: string; children: ReactNode }) {
  return (
    <>
      <span data-flat data-dry={dry} data-wet={wet}>
        <GameIcon game={game} />
      </span>
      {children}
    </>
  );
}
