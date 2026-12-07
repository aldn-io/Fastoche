/** Last style given to each word, so that only the ones the surface reaches are touched. */
const styles = new WeakMap<HTMLElement, string>();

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
    const left = surface(box.left);
    const right = surface(box.right);
    const middle = (left + right) / 2;
    const center = (box.top + box.bottom) / 2;
    let color = center > middle ? wet : dry;
    let image = "";
    const crossed = Math.min(left, right) < box.bottom && Math.max(left, right) > box.top;
    if (crossed && dry !== wet && node.dataset.flat === undefined) {
      const slope = (right - left) / box.width;
      const offset = (middle - center) / Math.hypot(1, slope);
      const stop = `calc(50% + ${offset.toFixed(1)}px)`;
      color = "transparent";
      image = `linear-gradient(${(Math.PI + Math.atan(slope)).toFixed(3)}rad,${dry} ${stop},${wet} ${stop})`;
    }
    if (styles.get(node) === color + image) continue;
    styles.set(node, color + image);
    node.style.color = color;
    node.style.backgroundImage = image;
  }
}
