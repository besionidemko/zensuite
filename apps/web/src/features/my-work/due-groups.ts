/** Sorts open work by how soon it is due. */
import type { TaskSummary } from '@zensuite/contracts';
import { addDays, startOfWeek } from '../../plan-dates.ts';

const DAYS_TO_SUNDAY = 6;

const dueGroups = ['overdue', 'today', 'thisWeek', 'later', 'noDate'] as const;
export type DueGroup = (typeof dueGroups)[number];

function dueGroupOf(dueDate: string | null, today: string): DueGroup {
  if (dueDate === null) return 'noDate';
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  return dueDate <= addDays(startOfWeek(today), DAYS_TO_SUNDAY) ? 'thisWeek' : 'later';
}

export function groupByDue(tasks: readonly TaskSummary[], today: string) {
  const groups = Map.groupBy(tasks, (task) => dueGroupOf(task.dueDate, today));
  return dueGroups.flatMap((group) => {
    const inGroup = groups.get(group);
    return inGroup ? [{ group, tasks: inGroup }] : [];
  });
}
