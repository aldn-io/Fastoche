/** The phone asks for less motion: everything then shows at once. */
export const isCalm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

export function later(ms: number, f: () => void) {
  if (isCalm()) f();
  else setTimeout(f, ms);
}

/** A drop flies from one height to another. */
export function drip(color: string, x: number, from: number, to: number, done?: () => void) {
  if (isCalm()) return;
  const drop = document.createElement("i");
  drop.className = "drip";
  drop.style.background = color;
  document.body.append(drop);
  const at = (y: number, scale: number) => ({ transform: `translate(${x}px,${y}px) scale(${scale})` });
  drop.animate([at(from, 0.4), at((from + to) / 2, 1), at(to, 0.6)], {
    duration: 260,
    easing: "ease-in",
  }).onfinish = () => {
    drop.remove();
    done?.();
  };
}

/** Says no: what was tapped cannot change. */
export function shake(node: HTMLElement) {
  if (isCalm()) return;
  node.animate(
    [0, -6, 6, -6, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    260,
  );
}
