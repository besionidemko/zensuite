/** Draws only the visible rows, loads more near the end, and lets arrow keys move between tasks. */
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { TaskSummary } from '@zensuite/contracts';
import type { PagedList } from '../../../api/use-paged-list.ts';
import { focusItem } from '../ordering/focus-item.ts';
import type { ListRow } from './list-rows.ts';

const ROW_HEIGHT = 48;
/** The next page loads before people reach the end of this one. */
const LOAD_AHEAD_ROWS = 20;

export function useListRows(rows: readonly ListRow[], list: PagedList<TaskSummary>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer<HTMLDivElement, Element>({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: (index) => rows[index]?.key ?? index,
    overscan: 8,
  });
  const visibleRows = virtualizer.getVirtualItems();

  const { hasMore, isLoadingMore, loadMore } = list;
  const isNearEnd = (visibleRows.at(-1)?.index ?? 0) >= rows.length - LOAD_AHEAD_ROWS;
  useEffect(() => {
    if (hasMore && !isLoadingMore && isNearEnd) loadMore();
  }, [hasMore, isLoadingMore, isNearEnd, loadMore]);

  function moveFocus(event: KeyboardEvent<HTMLElement>) {
    if (!(event.target instanceof HTMLAnchorElement)) return;
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    const current = event.target.closest('[data-index]')?.getAttribute('data-index');
    if (!step || !current) return;
    event.preventDefault();
    let index = Number(current) + step;
    while (rows[index]?.kind === 'group') index += step;
    if (rows[index]) focusItem(virtualizer, index);
  }

  return { scrollRef, virtualizer, visibleRows, moveFocus };
}
