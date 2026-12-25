/** Moves tasks to the trash and brings them back within 30 days. */
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import type { TaskSummary, TrashedTask } from '@zensuite/contracts';
import { projects, tasks } from '@zensuite/db';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { recordActivity } from '../discussion/record-activity.ts';
import { openProject } from '../projects/project-access.ts';
import { lockTask, openTask, openTaskEvenDeleted } from './task-access.ts';
import { announceSavedTask } from './task-change.ts';
import { taskKeyColumn } from './task-key.ts';

const TRASH_LIST_LENGTH = 200;

export async function trashTask(context: ActorContext, taskKey: string, version: number) {
  const actorId = context.actor.userId;
  const { task: opened, project, key } = await openTask(context, taskKey, 'edit_tasks');

  await commitAndPublish(context, async (transaction, announce) => {
    const task = await lockTask(transaction, opened.id, version);
    await transaction
      .update(tasks)
      .set({ deletedAt: new Date(), version: task.version + 1 })
      .where(eq(tasks.id, task.id));
    await recordActivity(transaction, { taskId: task.id, actorId }, [{ field: 'deleted' }]);
    announce({
      audience: { projectId: project.id },
      event: { type: 'task.removed', taskKey: key, projectKey: project.key },
    });
  });
}

export async function restoreTask(context: ActorContext, taskKey: string): Promise<TaskSummary> {
  const actorId = context.actor.userId;
  const { task } = await openTaskEvenDeleted(context, taskKey, 'edit_tasks');

  return commitAndPublish(context, async (transaction, announce) => {
    const { rowCount } = await transaction
      .update(tasks)
      .set({ deletedAt: null, version: task.version + 1 })
      .where(and(eq(tasks.id, task.id), isNotNull(tasks.deletedAt)));
    if (rowCount) {
      await recordActivity(transaction, { taskId: task.id, actorId }, [{ field: 'restored' }]);
    }
    return announceSavedTask(transaction, announce, task);
  });
}

export async function restoreTasks(context: ActorContext, taskKeys: readonly string[]) {
  for (const taskKey of taskKeys) await restoreTask(context, taskKey);
}

export async function listTrashedTasks(
  context: ActorContext,
  projectKey: string,
): Promise<TrashedTask[]> {
  const { project } = await openProject(context, projectKey, 'edit_tasks');
  const rows = await context.database
    .select({ key: taskKeyColumn, title: tasks.title, deletedAt: tasks.deletedAt })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(and(eq(tasks.projectId, project.id), isNotNull(tasks.deletedAt)))
    .orderBy(desc(tasks.deletedAt))
    .limit(TRASH_LIST_LENGTH);
  return rows.flatMap(({ deletedAt, ...task }) =>
    deletedAt ? [{ ...task, deletedAt: deletedAt.toISOString() }] : [],
  );
}
