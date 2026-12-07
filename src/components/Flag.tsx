import type { Lang } from "@/game/copy";
import { CREME } from "@/game/rules";

const BLUE = "#3B62C4";
const RED = "#FF5A4F";

/** Reduced to a few thick shapes in the game's colours, outlined like its glasses. */
export function Flag({ lang }: { lang: Lang }) {
  return (
    <svg aria-hidden width="32" height="24" viewBox="0 0 32 24">
      <clipPath id="cloth">
        <rect x="1" y="1" width="30" height="22" rx="6" />
      </clipPath>
      <g clipPath="url(#cloth)">
        <path fill={lang === "fr" ? CREME : BLUE} d="M0 0H32V24H0Z" />
        {lang === "fr" ? (
          <>
            <path fill={BLUE} d="M0 0H11.5V24H0Z" />
            <path fill={RED} d="M20.5 0H32V24H20.5Z" />
          </>
        ) : (
          <>
            <path stroke={CREME} strokeWidth="4" d="M0 0L32 24M32 0L0 24" />
            <path stroke={CREME} strokeWidth="9" d="M16 0V24M0 12H32" />
            <path stroke={RED} strokeWidth="5" d="M16 0V24M0 12H32" />
          </>
        )}
      </g>
      <rect x="1.25" y="1.25" width="29.5" height="21.5" rx="6" fill="none" stroke={CREME} strokeWidth="2.5" />
    </svg>
  );
}
