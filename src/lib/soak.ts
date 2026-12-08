/** Last style given to each word, so that only the ones the surface reaches are touched. */
const styles = new WeakMap<HTMLElement, string>();

/** Width of the straight pieces that follow the surface, in pixels. */
const PIECE = 16;

/**
 * Colours every [data-wet] text for where it is: `data-dry` above the liquid, `data-wet` in it, and
 * both, split along the surface, when the surface crosses it. [data-flat] ones take a single colour.
 * `surface` gives the liquid's height at a point across the window.
 */
export function soak(surface: (x: number) => number) {
  for (const node of document.querySelectorAll<HTMLElement>("[data-wet]")) {
    const box = node.getBoundingClientRect();
    if (!box.width) continue;
    const { dry = "", wet = "" } = node.dataset;
    // The surface is curved: it is followed in short straight pieces.
    const pieces = Math.ceil(box.width / PIECE);
    const step = box.width / pieces;
    const heights = Array.from({ length: pieces + 1 }, (_, i) => surface(box.left + i * step));
    const center = (box.top + box.bottom) / 2;
    let color = center > (heights[0] + heights[pieces]) / 2 ? wet : dry;
    let image = "";
    let position = "";
    const crossed = Math.min(...heights) < box.bottom && Math.max(...heights) > box.top;
    if (crossed && dry !== wet && node.dataset.flat === undefined) {
      color = "transparent";
      const layers = heights.slice(1).map((end, i) => {
        const slope = (end - heights[i]) / step;
        // Each layer is as wide as the word, but starts at its own piece.
        const offset = (heights[i] + (slope * box.width) / 2 - center) / Math.hypot(1, slope);
        const stop = (shift: number) => `calc(50% + ${(offset + shift).toFixed(1)}px)`;
        return `linear-gradient(${(Math.PI + Math.atan(slope)).toFixed(3)}rad,${dry} ${stop(-0.5)},${wet} ${stop(0.5)})`;
      });
      // The first layer listed is the one on top: each piece covers the end of the one before it,
      // which leaves no seam between them.
      image = layers.reverse().join();
      position = layers.map((_, i) => `${((pieces - 1 - i) * step).toFixed(1)}px 0`).join();
    }
    if (styles.get(node) === color + image) continue;
    styles.set(node, color + image);
    node.style.color = color;
    node.style.backgroundImage = image;
    node.style.backgroundPosition = position;
  }
}
