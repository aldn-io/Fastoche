/** Where a row stands in its scrolling list, from layout alone: its own scaling does not count. */
function place(list: HTMLElement, row: HTMLElement) {
  const above = row.offsetTop - list.offsetTop - list.scrollTop + row.offsetHeight;
  const below = list.clientHeight - above + row.offsetHeight;
  return { above, below };
}

/**
 * Squeezes the rows that cross an edge of a scrolling list into the room they have left, so that
 * none is ever cut: at full width, they thin out to nothing on the way out and back on the way in.
 */
export function squeeze(list: HTMLElement) {
  for (const row of list.children as HTMLCollectionOf<HTMLElement>) {
    const { above, below } = place(list, row);
    const room = Math.max(0, Math.min(1, above / row.offsetHeight, below / row.offsetHeight));
    const style = row.style;
    // `scale`, not `transform`: it adds up with the entrance animation.
    style.scale = room < 1 ? `1 ${room}` : "";
    style.transformOrigin = above < below ? "50% 100%" : "50% 0";
    // Corners that stay round once flattened.
    const corner = Math.min(row.offsetHeight / 2, 18 / room);
    style.borderRadius = room < 1 ? `${corner * room}px / ${corner}px` : "";
  }
}

/** Scrolls just enough to show a whole row: the browser would only aim for its squeezed shape. */
export function reveal(list: HTMLElement, row: HTMLElement) {
  const { above, below } = place(list, row);
  if (above < row.offsetHeight) list.scrollTop -= row.offsetHeight - above + 8;
  else if (below < row.offsetHeight) list.scrollTop += row.offsetHeight - below;
}
