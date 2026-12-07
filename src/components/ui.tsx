"use client";

import { type ComponentProps, type CSSProperties, type Ref, useEffect, useRef } from "react";
import { CREME, NUIT } from "@/game/rules";
import { fit, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";

/** Style with CSS variables. */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;

/** A full-height screen: it sets the page colour, starts at the top and moves focus to its title. */
export function Screen({
  background = NUIT,
  focus = true,
  ref,
  children,
  ...props
}: ComponentProps<"section"> & { background?: string; focus?: boolean; ref?: Ref<HTMLElement> }) {
  const title = useRef<HTMLDivElement>(null);
  useMeasure(() => sea.resize());
  useEffect(() => {
    document.body.style.background = background;
    document.querySelector("meta[name=theme-color]")?.setAttribute("content", background);
  }, [background]);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (focus)
      title.current?.querySelector<HTMLElement>("[tabindex='-1']")?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <section ref={ref} {...props}>
      <div ref={title}>{children}</div>
    </section>
  );
}

/** A title on one line, as large as it can be. */
export function FitTitle({ className = "", ...props }: ComponentProps<"h1">) {
  const ref = useRef<HTMLHeadingElement>(null);
  useMeasure(() => fit(ref.current!));
  return <h1 ref={ref} className={`big fit ${className}`} tabIndex={-1} {...props} />;
}

export function FitName({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useMeasure(() => fit(ref.current!, 14));
  return (
    <span ref={ref} className="nm fit">
      {children}
    </span>
  );
}

export function Cta({ className = "", ...props }: ComponentProps<"button">) {
  const ref = useRef<HTMLButtonElement>(null);
  useMeasure(() => fit(ref.current!));
  return <button ref={ref} type="button" className={`cta ${className}`} {...props} />;
}

/** The game's name, its letters falling in one by one. */
export function Logo() {
  return (
    <h1 className="big letters" tabIndex={-1} aria-label="Fastoche">
      {[..."Fastoche"].map((letter, i) => (
        <span key={i} aria-hidden style={vars({ "--i": i })}>
          {letter}
        </span>
      ))}
    </h1>
  );
}

/** A glass filled to `full` (0 to 1), coming from `from` when it appears. */
export function Glass({
  full,
  from,
  color,
  height,
}: {
  full: number;
  from?: number;
  color: string;
  height: number;
}) {
  const depth = (f: number) => `${92 - 80 * f}px`;
  return (
    <svg
      aria-hidden
      viewBox="0 0 80 100"
      width={height * 0.8}
      height={height}
      style={from === undefined ? undefined : vars({ "--from": depth(from) })}
    >
      <g clipPath="url(#inside)">
        <rect
          className="lvl"
          width="80"
          height="140"
          fill={color}
          style={{ transform: `translateY(${depth(full)})` }}
        />
      </g>
      <path
        d="M6 4 L14 96 H66 L74 4"
        fill="none"
        stroke={CREME}
        strokeWidth={height > 100 ? 3 : 5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The marks on the side of the screen, 1 to 5; `color` gives null to leave one out. */
export function Ticks({ color }: { color: (n: number) => string | null }) {
  return (
    <div className="ticks" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => {
        const c = color(n);
        return (
          c && (
            <span key={n} style={{ top: `${100 - n * 18}%`, color: c }}>
              {n}
            </span>
          )
        );
      })}
    </div>
  );
}
