/** Changes a task's values, keeping its history, watchers and notifications up to date. */
import { eq } from 'drizzle-orm';
import type { TaskSummary, UpdateTask } from '@zensuite/contracts';
import { tasks } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { recordActivity } from '../discussion/record-activity.ts';
import { findWatcherIds, startWatching } from '../discussion/watchers.ts';
import { notify } from '../notifications/notify.ts';
import { describeChanges } from './describe-changes.ts';
import { changeTask, type TaskChangeScope } from './task-change.ts';
import { toTaskColumns, type TaskColumns } from './task-columns.ts';
import { replaceLabels } from './task-labels.ts';
import { requireTypeFitsFamily } from './task-references.ts';

export type TaskChanges = Omit<UpdateTask, 'version'>;

async function tellPeople(
  { transaction, announce, actorId, task }: TaskChangeScope,
  columns: TaskColumns,
  mentionedIds: string[],
) {
  const { assigneeId, statusId } = columns;
  const about = { taskId: task.id, projectId: task.projectId, actorId };

  if (assigneeId && assigneeId !== task.assigneeId) {
    await startWatching(transaction, task.id, [assigneeId]);
    await notify(transaction, announce, { ...about, kind: 'assigned', recipientIds: [assigneeId] });
  }
  if (statusId && statusId !== task.statusId) {
    const recipientIds = await findWatcherIds(transaction, task.id);
    await notify(transaction, announce, { ...about, kind: 'status_changed', recipientIds });
  }
  // Editing a description again must not tell the same people twice.
  const newlyMentioned = mentionedIds.filter((id) => !task.description.includes(id));
  await notify(transaction, announce, {
    ...about,
    kind: 'mentioned',
    recipientIds: newlyMentioned,
  });
}

/** For use inside a change that already holds the task. Does nothing when nothing changes. */
export async function applyTaskChanges(
  scope: TaskChangeScope,
  { labelIds, ...values }: TaskChanges,
) {
  const { transaction, actorId, task } = scope;
  const { columns, mentionedIds } = await toTaskColumns(transaction, task, values);
  if (values.type && values.type !== task.type) {
    const parentId = columns.parentId === undefined ? task.parentId : columns.parentId;
    await requireTypeFitsFamily(transaction, { id: task.id, parentId }, values.type);
  }

  const history = await describeChanges(transaction, task, columns);
  if (labelIds) {
    const labelChange = await replaceLabels(
      transaction,
      { taskId: task.id, projectId: task.projectId },
      labelIds,
    );
    if (labelChange) history.push(labelChange);
  }
  if (history.length === 0) return;

  await transaction
    .update(tasks)
    .set({ ...columns, version: task.version + 1, updatedAt: new Date() })
    .where(eq(tasks.id, task.id));
  await recordActivity(transaction, { taskId: task.id, actorId }, history);
  await tellPeople(scope, columns, mentionedIds);
}

export function updateTask(
  context: ActorContext,
  taskKey: string,
  { version, ...changes }: UpdateTask,
): Promise<TaskSummary> {
  return changeTask(context, taskKey, version, (scope) => applyTaskChanges(scope, changes));
}
