/** Tells people about something that happened to a task. */
import { and, eq, exists, inArray, ne, or, sql } from 'drizzle-orm';
import type { NotificationKind } from '@zensuite/contracts';
import { notifications, projectMembers, userRoles, users, type Database } from '@zensuite/db';
import type { Announce } from '../commit-and-publish.ts';

type NewNotification = {
  kind: NotificationKind;
  taskId: string;
  projectId: string;
  actorId: string;
  recipientIds: string[];
};

/** Leaves out whoever caused it, people who left, and people who may not see the project. */
function findRecipients(
  transaction: Database,
  { recipientIds, actorId, projectId }: NewNotification,
) {
  const isMember = exists(
    transaction
      .select({ found: sql`1` })
      .from(projectMembers)
      .where(and(eq(projectMembers.userId, users.id), eq(projectMembers.projectId, projectId))),
  );
  const isAdmin = exists(
    transaction
      .select({ found: sql`1` })
      .from(userRoles)
      .where(and(eq(userRoles.userId, users.id), eq(userRoles.role, 'admin'))),
  );
  return transaction
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        inArray(users.id, recipientIds),
        ne(users.id, actorId),
        eq(users.status, 'active'),
        or(isMember, isAdmin),
      ),
    );
}

export async function notify(
  transaction: Database,
  announce: Announce,
  notification: NewNotification,
) {
  if (notification.recipientIds.length === 0) return;
  const recipients = await findRecipients(transaction, notification);
  if (recipients.length === 0) return;

  const { kind, taskId, actorId } = notification;
  await transaction
    .insert(notifications)
    .values(recipients.map(({ id }) => ({ userId: id, kind, taskId, actorId })));
  for (const { id } of recipients) {
    announce({ audience: { userId: id }, event: { type: 'notifications.changed' } });
  }
}
