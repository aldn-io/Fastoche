"use client";

import { type ComponentProps, type CSSProperties, Fragment, type ReactNode, type Ref, useEffect, useId, useRef } from "react";
import { CREAM, NIGHT, YELLOW, type Picture as Image } from "@/game/rules";
import type { Lang } from "@/i18n";
import { fit, useMeasure } from "@/lib/layout";
import { sea } from "@/lib/sea";

/** Style with CSS variables. */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;

/** A full-height screen: it sets the page colour, starts at the top and moves focus to its title. */
export function Screen({
  background = NIGHT,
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

/** A name on one line, shrunk down to `min` pixels if needed. */
export function FitName({ min = 14, children }: { min?: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useMeasure(() => fit(ref.current!, min));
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

/** A text that stays readable in and out of the liquid (soak.ts), word by word. */
export function Wet({ dry, wet, children }: { dry: string; wet: string; children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {word && (
        <span className="wet" data-dry={dry} data-wet={wet}>
          {word}
        </span>
      )}
    </Fragment>
  ));
}

/** The game's name, its letters falling in one by one. */
export function Logo({ dry = YELLOW, wet = YELLOW }: { dry?: string; wet?: string }) {
  return (
    <h1 className="big letters" tabIndex={-1} aria-label="Fastoche">
      {[..."Fastoche"].map((letter, i) => (
        <span key={i} aria-hidden style={vars({ "--i": i })}>
          <Wet dry={dry} wet={wet}>
            {letter}
          </Wet>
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
  const inside = useId();
  return (
    <svg
      aria-hidden
      viewBox="0 0 80 100"
      width={height * 0.8}
      height={height}
      style={from === undefined ? undefined : vars({ "--from": depth(from) })}
    >
      <clipPath id={inside}>
        <path d="M6 4 L14 96 H66 L74 4 Z" />
      </clipPath>
      <g clipPath={`url(#${inside})`}>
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
        stroke={CREAM}
        strokeWidth={height > 100 ? 3 : 5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The marks on the side of the screen, 1 to 5, but for the one the surface stands at. */
export function Ticks({ dry, wet, without }: { dry: string; wet: string; without: number }) {
  return (
    <div className="ticks" aria-hidden>
      {[1, 2, 3, 4, 5].map(
        (n) =>
          n !== without && (
            <span key={n} data-flat data-dry={dry} data-wet={wet} style={{ top: `${100 - n * 18}%` }}>
              {n}
            </span>
          ),
      )}
    </div>
  );
}

/** In common: the faces or the flags side by side, cropped alike, as large as the room left. */
export function Faces({ images, lang }: { images: readonly Image[]; lang: Lang }) {
  // Four go two by two, or in a row when the room is low and wide (globals.css).
  return (
    <div className={images[0].kind === "flag" ? "pic faces flags" : "pic faces"} id="pic">
      <div className={`n${images.length}${named(images)}`} style={vars({ "--n": images.length })}>
        {images.map(({ src, ratio, bare, name }) => {
          // eslint-disable-next-line @next/next/no-img-element -- straight from Commons, already its size
          const img = <img src={src} alt="" className={bare ? "bare" : undefined} style={vars({ "--r": ratio ?? 1.5 })} />;
          return name ? (
            <figure key={src}>
              {img}
              <figcaption>{name[lang]}</figcaption>
            </figure>
          ) : (
            <Fragment key={src}>{img}</Fragment>
          );
        })}
      </div>
    </div>
  );
}

/** The class of pictures with their names under them: room for one line, or two for a long one. */
export const named = (images: readonly Image[]) =>
  !images[0].name ? "" : images.some((i) => i.name!.fr.length > 16 || i.name!.en.length > 16) ? " named long" : " named";

/**
 * What pictures asks to name, as large as the room left. Not described: that would give the
 * answer. An outline takes the text's colours (soak.ts), as a mask that soak.ts paints behind.
 */
export function Picture({ image: { src, kind, ratio = 1, bare }, ink }: { image: Image; ink: string }) {
  const url = `url("${src}")`;
  return (
    <div className="pic" id="pic">
      {kind !== "shape" ? (
        // eslint-disable-next-line @next/next/no-img-element -- an SVG, already its own size
        <img src={src} alt="" className={bare ? "bare" : undefined} style={vars({ "--r": ratio })} />
      ) : (
        <span
          className="outline"
          data-wet={ink}
          data-dry={CREAM}
          style={{ maskImage: url, WebkitMaskImage: url }}
        />
      )}
    </div>
  );
}
