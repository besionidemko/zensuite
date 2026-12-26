/** Tells whether a colleague changed the very fields that a refused change was about. */
import type { TaskDetail, TaskSummary } from '@zensuite/contracts';
import type { TaskChanges } from './preview-changes.ts';

type AnyTask = TaskSummary & Partial<Pick<TaskDetail, 'description'>>;

/** The fields of a task in the form in which a request names them. */
function asChanges(task: AnyTask): { [Field in keyof Required<TaskChanges>]: unknown } {
  return {
    title: task.title,
    description: task.description,
    type: task.type,
    priority: task.priority,
    statusId: task.status.id,
    assigneeId: task.assignee?.id ?? null,
    reporterId: task.reporter.id,
    parentKey: task.parent?.key ?? null,
    labelIds: task.labels.map(({ id }) => id).toSorted(),
    componentId: task.componentId,
    sprintId: task.sprintId,
    milestoneId: task.milestoneId,
    points: task.points,
    estimateMinutes: task.estimateMinutes,
    startDate: task.startDate,
    dueDate: task.dueDate,
  };
}

/** `seen` is the task as the person saw it when making the change. */
export function overlapsWithOthers(changes: TaskChanges, seen: AnyTask, latest: AnyTask) {
  const [before, now] = [asChanges(seen), asChanges(latest)];
  // The keys of a request are exactly the ones listed above.
  const fields = Object.keys(changes) as (keyof TaskChanges)[];
  return fields.some((field) => JSON.stringify(before[field]) !== JSON.stringify(now[field]));
}
