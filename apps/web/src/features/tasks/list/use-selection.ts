/** Remembers which tasks are ticked. Holding Shift ticks everything in between. */
import { useMemo, useRef, useState } from 'react';
import { keysBetween, type ListRow } from './list-rows.ts';

export function useSelection(rows: readonly ListRow[]) {
  const [chosenKeys, setChosenKeys] = useState<ReadonlySet<string>>(new Set());
  const lastKey = useRef<string>(undefined);

  // Tasks that left the list, for example because a filter changed, are no longer selected.
  const selected = useMemo(
    () => rows.flatMap((row) => (row.kind === 'task' && chosenKeys.has(row.key) ? row.task : [])),
    [rows, chosenKeys],
  );

  function toggle(taskKey: string, isRange: boolean) {
    const keys =
      isRange && lastKey.current ? keysBetween(rows, lastKey.current, taskKey) : [taskKey];
    lastKey.current = taskKey;
    setChosenKeys((current) => {
      const next = new Set(current);
      const isAdding = !current.has(taskKey);
      for (const key of keys) {
        if (isAdding) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  }

  return { selected, chosenKeys, toggle, clear: () => setChosenKeys(new Set()) };
}
