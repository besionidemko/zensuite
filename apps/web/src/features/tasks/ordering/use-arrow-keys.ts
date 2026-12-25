/** Moves the focus between the tasks of a list, and sideways to the list beside it. */
import type { KeyboardEvent } from 'react';
import { useDragArea } from './drag-area-context.ts';
import { focusItem, type ListVirtualizer } from './focus-item.ts';

export function useArrowKeys(listId: string, virtualizer: ListVirtualizer, count: number) {
  const { focusBeside } = useDragArea();

  return (event: KeyboardEvent<HTMLElement>) => {
    const item = event.target instanceof Element && event.target.closest('[data-index]');
    if (!item || !(event.target instanceof HTMLAnchorElement)) return;
    const index = Number(item.getAttribute('data-index'));
    const actions: Partial<Record<string, () => void>> = {
      ArrowUp: () => focusItem(virtualizer, Math.max(0, index - 1)),
      ArrowDown: () => focusItem(virtualizer, Math.min(count - 1, index + 1)),
      ArrowLeft: () => focusBeside(listId, index, -1),
      ArrowRight: () => focusBeside(listId, index, 1),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };
}
