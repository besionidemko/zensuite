/** Moves focus into a panel when it opens and back to where it was when it closes. */
import { useState } from 'react';

/**
 * Focuses the panel itself, so screen readers start with its title. The
 * default, its first button, would show that button's tooltip at once.
 */
function focusPanel(event: Event) {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
}

/** Entries of menus and popovers are gone by the time a panel closes; their buttons are not. */
function lastingElement(focused: Element | null) {
  let element = focused;
  for (;;) {
    const layer = element?.closest('[role="menu"], [role="dialog"]');
    const button = layer?.id && document.querySelector(`[aria-controls="${layer.id}"]`);
    if (!button) return element;
    element = button;
  }
}

/** For panels that are drawn only while they are open. */
export function usePanelFocus() {
  const [opener, setOpener] = useState(() => lastingElement(document.activeElement));
  return {
    onOpenAutoFocus: focusPanel,
    /** Someone went on in the page beside the panel. */
    onFocusOutside: ({ target }: Event) => {
      if (target instanceof Element) setOpener(lastingElement(target));
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      // Focus already went somewhere on purpose, such as the page that was opened.
      if (document.activeElement !== document.body) return;
      const place = opener?.isConnected && opener !== document.body ? opener : null;
      const next = place ?? document.querySelector('main');
      if (next instanceof HTMLElement) next.focus({ preventScroll: true });
    },
  };
}
