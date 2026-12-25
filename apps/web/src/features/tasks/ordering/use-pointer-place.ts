/** Remembers where the mouse or finger is, without waiting for the screen to be drawn again. */
import { getEventCoordinates } from '@dnd-kit/utilities';
import { useEffect, useRef } from 'react';

const pointerEvents = ['mousemove', 'mouseup', 'touchmove', 'touchend'] as const;

export type ScreenPoint = { x: number; y: number };

export function usePointerPlace() {
  const place = useRef<ScreenPoint>(null);

  useEffect(() => {
    const remember = (event: Event) => {
      place.current = getEventCoordinates(event);
    };
    // Captured on the way down, so the place is known before anything reacts to the event.
    const options = { capture: true, passive: true };
    for (const name of pointerEvents) window.addEventListener(name, remember, options);
    return () => {
      for (const name of pointerEvents) window.removeEventListener(name, remember, options);
    };
  }, []);

  return place;
}
