/** The history of a task, newest first. */
import { and, desc, eq, lt } from 'drizzle-orm';
import type { ActivityEntry, Page, PageQuery } from '@zensuite/contracts';
import { taskActivity, users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { decodeIdCursor, encodeCursor, toPage } from '../cursor.ts';
import { openTask } from '../tasks/task-access.ts';

export async function listActivity(
  context: ActorContext,
  taskKey: string,
  { cursor, limit }: PageQuery,
): Promise<Page<ActivityEntry>> {
  const { task } = await openTask(context, taskKey);
  const rows = await context.database
    .select({
      id: taskActivity.id,
      actor: { id: users.id, fullName: users.fullName },
      field: taskActivity.field,
      before: taskActivity.before,
      after: taskActivity.after,
      createdAt: taskActivity.createdAt,
    })
    .from(taskActivity)
    .innerJoin(users, eq(users.id, taskActivity.actorId))
    .where(
      and(
        eq(taskActivity.taskId, task.id),
        cursor ? lt(taskActivity.id, decodeIdCursor(cursor)) : undefined,
      ),
    )
    .orderBy(desc(taskActivity.id))
    .limit(limit + 1);
  return toPage(
    rows,
    limit,
    (row) => ({ ...row, createdAt: row.createdAt.toISOString() }),
    (row) => encodeCursor(row.id),
  );
}
