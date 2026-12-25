/** What rows of the task list can do. Never changes, so a change to one row redraws only that row. */
import { useEffect, useMemo, useRef } from 'react';
import { useChangeTask } from '../data/task-mutations.ts';
import type { RowActions } from './task-list-row.tsx';

export function useRowActions(toggle: RowActions['toggle']): RowActions {
  const { mutate: changeTask } = useChangeTask();
  const latestToggle = useRef(toggle);
  useEffect(() => {
    latestToggle.current = toggle;
  });
  return useMemo(
    () => ({
      change: (task, changes) => changeTask({ task, changes }),
      toggle: (taskKey, isRange) => latestToggle.current(taskKey, isRange),
    }),
    [changeTask],
  );
}
