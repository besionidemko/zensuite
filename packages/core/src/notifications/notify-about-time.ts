/** Tells one person about a week, an approval or an export. */
import { and, eq } from 'drizzle-orm';
import type { NotificationKind } from '@zensuite/contracts';
import { notifications, users, type Database } from '@zensuite/db';
import type { Announce } from '../commit-and-publish.ts';

type TimeNotification = {
  kind: NotificationKind;
  userId: string;
  /** Left out when ZenSuite itself has something to say. */
  actorId?: string;
  weekStart?: string;
};

export async function notifyAboutTime(
  transaction: Database,
  announce: Announce,
  { kind, userId, actorId, weekStart }: TimeNotification,
) {
  const isActive = and(eq(users.id, userId), eq(users.status, 'active'));
  if ((await transaction.$count(users, isActive)) === 0) return;
  await transaction
    .insert(notifications)
    .values({ kind, userId, actorId: actorId ?? null, weekStart: weekStart ?? null });
  announce({ audience: { userId }, event: { type: 'notifications.changed' } });
}
