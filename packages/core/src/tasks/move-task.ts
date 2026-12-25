/** Moves a task to another status, another place in the project's order, or both. */
import { eq } from 'drizzle-orm';
import type { MoveTask, TaskSummary } from '@zensuite/contracts';
import { tasks } from '@zensuite/db';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { lockProject } from '../projects/project-access.ts';
import { rankAtPlace } from './ranks.ts';
import { lockTask, openTask } from './task-access.ts';
import { announceSavedTask } from './task-change.ts';
import { applyTaskChanges } from './update-task.ts';

/**
 * A new place alone keeps the task's version: reordering overwrites nothing,
 * so it must not get in the way of a colleague who is editing the task.
 */
export async function moveTask(
  context: ActorContext,
  taskKey: string,
  { version, statusId, place }: MoveTask,
): Promise<TaskSummary> {
  const { task: opened } = await openTask(context, taskKey, 'edit_tasks');

  return commitAndPublish(context, async (transaction, announce) => {
    if (place) await lockProject(transaction, opened.projectId);
    const task = await lockTask(transaction, opened.id, version);
    if (place) {
      const { id: taskId, projectId } = task;
      const rank = await rankAtPlace(transaction, { projectId, taskId }, place);
      await transaction.update(tasks).set({ rank }).where(eq(tasks.id, taskId));
    }
    if (statusId) {
      const actorId = context.actor.userId;
      await applyTaskChanges({ transaction, announce, actorId, task }, { statusId });
    }
    return announceSavedTask(transaction, announce, task);
  });
}
