/** Lists where the signed-in person is currently signed in. */
import { and, desc, eq, gt } from 'drizzle-orm';
import type { OpenSession } from '@zensuite/contracts';
import { sessions } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { idleCutoff } from './session-lifetime.ts';

export async function listOpenSessions(
  { database, actor }: ActorContext,
  currentSessionId: string,
  now = new Date(),
): Promise<OpenSession[]> {
  const rows = await database
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, actor.userId),
        gt(sessions.expiresAt, now),
        gt(sessions.lastSeenAt, idleCutoff(now)),
      ),
    )
    .orderBy(desc(sessions.lastSeenAt));

  return rows.map((session) => ({
    id: session.id,
    userAgent: session.userAgent,
    createdAt: session.createdAt.toISOString(),
    lastSeenAt: session.lastSeenAt.toISOString(),
    isCurrent: session.id === currentSessionId,
  }));
}
