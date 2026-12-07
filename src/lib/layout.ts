import { useEffect, useEffectEvent, useLayoutEffect } from "react";

/** Runs `measure` after every render, when the window changes size and once the fonts are in. */
export function useMeasure(measure: () => void) {
  const run = useEffectEvent(measure);
  useLayoutEffect(() => {
    run();
  });
  useEffect(() => {
    let mounted = true;
    const again = () => {
      if (mounted) run();
    };
    addEventListener("resize", again);
    document.fonts.ready.then(again);
    return () => {
      mounted = false;
      removeEventListener("resize", again);
    };
  }, []);
}

/** The height of a mark, from the top of `node`: a full glass (5) stops below the header. */
export const mark = (node: HTMLElement, n: number) => node.offsetHeight * (1 - n * 0.18);

/** `y`, moved if needed to pass between two texts of `node` without cutting them. */
export function between(node: HTMLElement, y: number, above: HTMLElement, below: HTMLElement) {
  // Offsets, not client rects: an entrance animation in progress must not count.
  const top = (e: HTMLElement) => {
    let sum = 0;
    for (let at: Element | null = e; at instanceof HTMLElement && at !== node; at = at.offsetParent)
      sum += at.offsetTop;
    return sum;
  };
  const lo = top(above) + above.offsetHeight + 10;
  const hi = top(below) - 10;
  return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, y));
}

/** Shrinks a text until it holds on its line. */
export function fit(node: HTMLElement, min = 0) {
  node.style.fontSize = "";
  const style = getComputedStyle(node);
  const room = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const range = document.createRange();
  range.selectNodeContents(node);
  // An entrance animation may be scaling the text: measure without it.
  const scale = node.getBoundingClientRect().width / node.offsetWidth || 1;
  const width = range.getBoundingClientRect().width / scale;
  if (width > room)
    node.style.fontSize = `${Math.max(min, Math.floor((parseFloat(style.fontSize) * room) / width))}px`;
}
