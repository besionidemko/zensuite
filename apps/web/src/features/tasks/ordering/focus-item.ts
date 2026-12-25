/** Focuses an item of a virtual list, which may first have to be scrolled into view and drawn. */
import type { Virtualizer } from '@tanstack/react-virtual';

export type ListVirtualizer = Virtualizer<HTMLDivElement, Element>;

const MAXIMUM_FRAMES = 10;

export function focusItem(virtualizer: ListVirtualizer, index: number) {
  virtualizer.scrollToIndex(index);
  let frames = 0;

  function focusWhenDrawn() {
    const link = virtualizer.scrollElement?.querySelector<HTMLElement>(
      `[data-index="${String(index)}"] a`,
    );
    frames += 1;
    if (link) link.focus({ preventScroll: true });
    else if (frames < MAXIMUM_FRAMES) requestAnimationFrame(focusWhenDrawn);
  }
  focusWhenDrawn();
}
