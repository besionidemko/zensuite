/** Finds the changes that bring back what a bulk edit overwrote, grouped by equal old values. */
import type { BulkUpdate, TaskSummary } from '@zensuite/contracts';

export type BulkChanges = BulkUpdate['changes'];
type UndoGroup = { tasks: TaskSummary[]; changes: BulkChanges };

/** A label that was already there, or already missing, needs no undoing. */
function previousLabel({ labels }: TaskSummary, { addLabelId, removeLabelId }: BulkChanges) {
  const hasLabel = (labelId: string) => labels.some(({ id }) => id === labelId);
  return {
    ...(addLabelId !== undefined && !hasLabel(addLabelId) && { removeLabelId: addLabelId }),
    ...(removeLabelId !== undefined && hasLabel(removeLabelId) && { addLabelId: removeLabelId }),
  };
}

function previousValues(task: TaskSummary, changes: BulkChanges): BulkChanges {
  return {
    ...(changes.statusId !== undefined && { statusId: task.status.id }),
    ...(changes.priority !== undefined && { priority: task.priority }),
    ...(changes.assigneeId !== undefined && { assigneeId: task.assignee?.id ?? null }),
    ...(changes.componentId !== undefined && { componentId: task.componentId }),
    ...(changes.sprintId !== undefined && { sprintId: task.sprintId }),
    ...(changes.milestoneId !== undefined && { milestoneId: task.milestoneId }),
    ...(changes.dueDate !== undefined && { dueDate: task.dueDate }),
    ...previousLabel(task, changes),
  };
}

/** `updated` has the versions after the bulk edit, which undoing it must name. */
export function undoGroupsOf(
  before: readonly TaskSummary[],
  updated: readonly TaskSummary[],
  changes: BulkChanges,
): UndoGroup[] {
  const groups = new Map<string, UndoGroup>();
  for (const task of updated) {
    const old = before.find(({ key }) => key === task.key);
    const previous = old && previousValues(old, changes);
    if (!previous || Object.keys(previous).length === 0) continue;
    const groupKey = JSON.stringify(previous);
    const group = groups.get(groupKey);
    if (group) group.tasks.push(task);
    else groups.set(groupKey, { tasks: [task], changes: previous });
  }
  return [...groups.values()];
}
