/** The signed-in person's notifications: reading them and marking them as read. */
import { and, desc, eq, inArray, isNull, lt } from 'drizzle-orm';
import type { NotificationsPage, PageQuery } from '@zensuite/contracts';
import { notifications, projects, tasks, users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { decodeIdCursor, encodeCursor, toPage } from '../cursor.ts';
import { visibleProjects } from '../projects/project-access.ts';
import { taskKeyColumn } from '../tasks/task-key.ts';

/** Leaves out tasks the person can no longer open. */
function selectOwn(context: ActorContext) {
  return and(
    eq(notifications.userId, context.actor.userId),
    isNull(tasks.deletedAt),
    isNull(projects.deletedAt),
    visibleProjects(context),
  );
}

export async function listNotifications(
  context: ActorContext,
  { cursor, limit }: PageQuery,
): Promise<NotificationsPage> {
  const { database } = context;
  const [rows, unread] = await Promise.all([
    database
      .select({
        id: notifications.id,
        kind: notifications.kind,
        actor: { id: users.id, fullName: users.fullName },
        taskKey: taskKeyColumn,
        taskTitle: tasks.title,
        createdAt: notifications.createdAt,
        readAt: notifications.readAt,
      })
      .from(notifications)
      .innerJoin(users, eq(users.id, notifications.actorId))
      .innerJoin(tasks, eq(tasks.id, notifications.taskId))
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(
        and(selectOwn(context), cursor ? lt(notifications.id, decodeIdCursor(cursor)) : undefined),
      )
      .orderBy(desc(notifications.id))
      .limit(limit + 1),
    database
      .select({ id: notifications.id })
      .from(notifications)
      .innerJoin(tasks, eq(tasks.id, notifications.taskId))
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(and(selectOwn(context), isNull(notifications.readAt))),
  ]);
  const page = toPage(
    rows,
    limit,
    ({ taskKey, taskTitle, createdAt, readAt, ...row }) => ({
      ...row,
      task: { key: taskKey, title: taskTitle },
      createdAt: createdAt.toISOString(),
      isRead: readAt !== null,
    }),
    (row) => encodeCursor(row.id),
  );
  return { ...page, unreadCount: unread.length };
}

/** Without ids, marks everything as read. */
export async function markNotificationsRead(
  { database, actor, publish }: ActorContext,
  ids?: string[],
) {
  await database
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, actor.userId),
        isNull(notifications.readAt),
        ids ? inArray(notifications.id, ids) : undefined,
      ),
    );
  publish({ audience: { userId: actor.userId }, event: { type: 'notifications.changed' } });
}
