/** Who is told about a task: people can start and stop watching, and taking part starts it too. */
import { and, eq } from 'drizzle-orm';
import { taskWatchers, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { openTask } from '../tasks/task-access.ts';

export async function startWatching(database: Database, taskId: string, userIds: string[]) {
  if (userIds.length === 0) return;
  await database
    .insert(taskWatchers)
    .values(userIds.map((userId) => ({ taskId, userId })))
    .onConflictDoNothing();
}

export async function findWatcherIds(database: Database, taskId: string) {
  const watchers = await database
    .select({ userId: taskWatchers.userId })
    .from(taskWatchers)
    .where(eq(taskWatchers.taskId, taskId));
  return watchers.map((watcher) => watcher.userId);
}

/** Everyone who may see a task may watch it, viewers included. */
export async function setWatching(context: ActorContext, taskKey: string, isWatching: boolean) {
  const { database, actor } = context;
  const { task } = await openTask(context, taskKey);
  if (isWatching) {
    await startWatching(database, task.id, [actor.userId]);
    return;
  }
  await database
    .delete(taskWatchers)
    .where(and(eq(taskWatchers.taskId, task.id), eq(taskWatchers.userId, actor.userId)));
}
