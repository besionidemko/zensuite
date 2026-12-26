/** Sorts a project's tasks into the lists of the planning page. */
import { finishedCategories, type TaskSummary } from '@zensuite/contracts';

/** The list of tasks that no open sprint holds. */
export const UNPLANNED = 'none';

/** Tasks keep their order. Finished work that was never in a sprint needs no planning. */
export function listsForPlanning(
  tasks: readonly TaskSummary[],
  sprints: readonly { id: string }[],
): Map<string, TaskSummary[]> {
  const lists = new Map<string, TaskSummary[]>(sprints.map(({ id }) => [id, []]));
  const unplanned: TaskSummary[] = [];
  for (const task of tasks) {
    const sprint = task.sprintId === null ? undefined : lists.get(task.sprintId);
    if (sprint) sprint.push(task);
    else if (!finishedCategories.includes(task.status.category)) unplanned.push(task);
  }
  return lists.set(UNPLANNED, unplanned);
}
