/** Lets a shortcut open the timer, which lives in a part of the header that loads later. */
const OPEN_TIMER = 'zensuite:open-timer';

export const openTimer = () => window.dispatchEvent(new Event(OPEN_TIMER));

export function onOpenTimer(open: () => void) {
  window.addEventListener(OPEN_TIMER, open);
  return () => window.removeEventListener(OPEN_TIMER, open);
}
