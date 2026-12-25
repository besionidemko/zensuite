/** Turns loaded tasks into the rows of the list, with a heading above each group. */
import type { TaskGrouping, TaskSummary } from '@zensuite/contracts';

export type GroupRow = {
  kind: 'group';
  key: string;
  /** Any task of the group: the value they share names the group. */
  example: TaskSummary;
  count: number;
};
type TaskRow = { kind: 'task'; key: string; task: TaskSummary };
export type ListRow = GroupRow | TaskRow;

const groupValueOf: Record<Exclude<TaskGrouping, 'none'>, (task: TaskSummary) => string> = {
  status: (task) => task.status.id,
  assignee: (task) => task.assignee?.id ?? '',
  priority: (task) => task.priority,
  type: (task) => task.type,
};

const toTaskRow = (task: TaskSummary): TaskRow => ({ kind: 'task', key: task.key, task });

/** Groups keep the order in which the server sent them. */
export function toListRows(tasks: readonly TaskSummary[], grouping: TaskGrouping): ListRow[] {
  if (grouping === 'none') return tasks.map(toTaskRow);
  const groups = new Map<string, TaskSummary[]>();
  for (const task of tasks) {
    const value = groupValueOf[grouping](task);
    const group = groups.get(value);
    if (group) group.push(task);
    else groups.set(value, [task]);
  }
  return [...groups].flatMap(([value, group]): ListRow[] => {
    const [example] = group;
    if (!example) return [];
    return [
      { kind: 'group', key: `group:${value}`, example, count: group.length },
      ...group.map(toTaskRow),
    ];
  });
}

/** Keys of all tasks between two rows, in either direction. */
export function keysBetween(rows: readonly ListRow[], firstKey: string, lastKey: string) {
  const first = rows.findIndex(({ key }) => key === firstKey);
  const last = rows.findIndex(({ key }) => key === lastKey);
  if (first === -1 || last === -1) return [lastKey];
  return rows
    .slice(Math.min(first, last), Math.max(first, last) + 1)
    .filter((row) => row.kind === 'task')
    .map(({ key }) => key);
}
