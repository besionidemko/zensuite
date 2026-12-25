/**
 * Shared steps for changes around a task rather than to it: checklist, relations and
 * files. They keep the task's version, so they never get in the way of someone editing it.
 */
import type { Database } from '@zensuite/db';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { openTask, type TaskAccess } from '../tasks/task-access.ts';
import { announceSavedTask } from '../tasks/task-change.ts';
import { announceDiscussion } from './announce-discussion.ts';
import { recordActivity, type ActivityChange } from './record-activity.ts';

type Scope = { transaction: Database; announce: Announce; access: TaskAccess };

/** `apply` returns what to add to the task's history, if anything. */
export async function changeAroundTask(
  context: ActorContext,
  taskKey: string,
  apply: (scope: Scope) => Promise<ActivityChange | undefined>,
) {
  const access = await openTask(context, taskKey, 'edit_tasks');
  const { task, key } = access;
  await commitAndPublish(context, async (transaction, announce) => {
    const change = await apply({ transaction, announce, access });
    if (change) {
      const actorId = context.actor.userId;
      await recordActivity(transaction, { taskId: task.id, actorId }, [change]);
    }
    await announceSavedTask(transaction, announce, task);
    announceDiscussion(announce, { projectId: task.projectId, taskKey: key });
  });
}
