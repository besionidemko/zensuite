/** Unfinished tasks assigned to the signed-in person, soonest due first. */
import { finishedCategories, statusCategories } from '@zensuite/contracts';
import { usePagedTasks } from '../tasks/data/task-queries.ts';

const openCategories = statusCategories.filter((name) => !finishedCategories.includes(name));

export function useMyTasks() {
  return usePagedTasks({
    filters: { assignee: 'me', category: openCategories.join(',') },
    sort: 'due',
  });
}
