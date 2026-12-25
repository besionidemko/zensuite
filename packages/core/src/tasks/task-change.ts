/** Shared steps for changing one task: permission, locking, version, and telling open browsers. */
import type { TaskSummary } from '@zensuite/contracts';
import type { Database } from '@zensuite/db';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { lockTask, openTask, type TaskRow } from './task-access.ts';
import { loadTaskSummaries } from './task-summary.ts';

export type TaskChangeScope = {
  transaction: Database;
  announce: Announce;
  actorId: string;
  task: TaskRow;
};

export async function announceSavedTask(
  transaction: Database,
  announce: Announce,
  { id, projectId }: { id: string; projectId: string },
  previousKey?: string,
): Promise<TaskSummary> {
  const [task] = await loadTaskSummaries(transaction, [id]);
  if (!task) throw new Error('The task that was just saved cannot be read.');
  announce({
    audience: { projectId },
    event: { type: 'task.saved', task, ...(previousKey !== undefined && { previousKey }) },
  });
  return task;
}

export async function changeTask(
  context: ActorContext,
  taskKey: string,
  version: number,
  apply: (scope: TaskChangeScope) => Promise<void>,
): Promise<TaskSummary> {
  const { task: opened } = await openTask(context, taskKey, 'edit_tasks');
  return commitAndPublish(context, async (transaction, announce) => {
    const task = await lockTask(transaction, opened.id, version);
    await apply({ transaction, announce, actorId: context.actor.userId, task });
    return announceSavedTask(transaction, announce, task);
  });
}
