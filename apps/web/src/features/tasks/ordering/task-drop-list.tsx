/** Scrolling list of tasks that draws only what is visible and shows where a dragged task lands. */
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual';
import clsx from 'clsx';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { TaskSummary } from '@zensuite/contracts';
import { useDragArea } from './drag-area-context.ts';
import { focusItem, type ListVirtualizer } from './focus-item.ts';
import { useArrowKeys } from './use-arrow-keys.ts';
import type { ScreenPoint } from './use-pointer-place.ts';

const GAP = 8;
const EXTRA_ITEMS = 4;

type TaskDropListProps = {
  id: string;
  label: string;
  tasks: readonly TaskSummary[];
  /** Used until a task has been drawn and measured. */
  estimatedHeight: number;
  renderTask: (task: TaskSummary) => ReactNode;
  className?: string;
};

function indexAtPoint(virtualizer: ListVirtualizer, point: ScreenPoint) {
  const element = virtualizer.scrollElement;
  const box = element?.getBoundingClientRect();
  if (!element || !box) return undefined;
  // Only what can be seen counts: a list may be partly scrolled out of its page.
  if (!document.elementsFromPoint(point.x, point.y).includes(element)) return undefined;
  const y = point.y - box.top + element.scrollTop;
  const below = virtualizer.measurementsCache.findIndex(({ start, size }) => start + size / 2 > y);
  return below === -1 ? virtualizer.options.count : below;
}

function DropLine({ virtualizer, index }: { virtualizer: ListVirtualizer; index: number }) {
  const next = virtualizer.measurementsCache[index];
  const top = next ? next.start - GAP / 2 : virtualizer.getTotalSize() + GAP / 2;
  return (
    <li
      aria-hidden
      className="absolute inset-x-0 h-0.5 -translate-y-1/2 rounded-full bg-accent"
      style={{ top }}
    />
  );
}

function DraggableTask({ task, children }: { task: TaskSummary; children: ReactNode }) {
  const { canMove } = useDragArea();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: task.key, disabled: !canMove });
  return (
    <div ref={setNodeRef} {...listeners} className={clsx(isDragging && 'opacity-40')}>
      {children}
    </div>
  );
}

export function TaskDropList({
  id,
  label,
  tasks,
  estimatedHeight,
  renderTask,
  className,
}: TaskDropListProps) {
  const { activeKey, dropPosition, registerList } = useDragArea();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { setNodeRef } = useDroppable({ id });
  const activeIndex = activeKey ? tasks.findIndex(({ key }) => key === activeKey) : -1;

  const virtualizer = useVirtualizer<HTMLDivElement, Element>({
    count: tasks.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimatedHeight,
    getItemKey: (index) => tasks[index]?.key ?? index,
    gap: GAP,
    overscan: EXTRA_ITEMS,
    // A dragged card must stay in the page, or a touch screen loses track of the finger.
    rangeExtractor: (range) => {
      const indexes = defaultRangeExtractor(range);
      return activeIndex === -1 || indexes.includes(activeIndex)
        ? indexes
        : [...indexes, activeIndex].toSorted((first, second) => first - second);
    },
  });

  const moveFocus = useArrowKeys(id, virtualizer, tasks.length);

  useEffect(
    () =>
      registerList(id, {
        indexAt: (point) => indexAtPoint(virtualizer, point),
        focusAt: (index) => focusItem(virtualizer, index),
      }),
    [registerList, id, virtualizer],
  );

  const setScrollElement = useCallback(
    (element: HTMLDivElement | null) => {
      scrollRef.current = element;
      setNodeRef(element);
    },
    [setNodeRef],
  );

  const isDropTarget = dropPosition?.listId === id;
  return (
    <div
      ref={setScrollElement}
      onKeyDown={moveFocus}
      className={clsx('overflow-y-auto', isDropTarget && 'bg-surface-selected', className)}
    >
      <ul
        aria-label={label}
        className="relative min-h-full"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map(({ index, key, start }) => {
          const task = tasks[index];
          return (
            task && (
              <li
                key={key}
                ref={virtualizer.measureElement}
                data-index={index}
                className="absolute inset-x-0 top-0"
                style={{ transform: `translateY(${String(start)}px)` }}
              >
                <DraggableTask task={task}>{renderTask(task)}</DraggableTask>
              </li>
            )
          );
        })}
        {isDropTarget && <DropLine virtualizer={virtualizer} index={dropPosition.index} />}
      </ul>
    </div>
  );
}
