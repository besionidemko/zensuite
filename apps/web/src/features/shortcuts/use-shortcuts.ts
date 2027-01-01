/** Listens for the app's single-key shortcuts, except while someone is typing or choosing. */
import { useEffect, useRef } from 'react';

export type ShortcutHandlers = {
  openPalette: () => void;
  createTask: () => void;
  openTimer: () => void;
  showShortcuts: () => void;
};

const TYPING_OR_CHOOSING =
  'input, textarea, select, [contenteditable="true"], [role="menu"], [role="listbox"]';

/** A dialog has its own questions to answer first. */
const isDialogOpen = () => document.querySelector('[data-modal]') !== null;

function isBusyElsewhere({ target, ctrlKey, metaKey, altKey }: KeyboardEvent) {
  const isTyping = target instanceof Element && target.closest(TYPING_OR_CHOOSING) !== null;
  return isTyping || ctrlKey || metaKey || altKey || isDialogOpen();
}

export function useShortcuts(handlers: ShortcutHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const { openPalette, createTask, openTimer, showShortcuts } = latest.current;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        if (!isDialogOpen()) openPalette();
        return;
      }
      const actions: Partial<Record<string, () => void>> = {
        '/': openPalette,
        '?': showShortcuts,
        c: createTask,
        t: openTimer,
      };
      const action = actions[key];
      if (!action || isBusyElsewhere(event)) return;
      event.preventDefault();
      action();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}
