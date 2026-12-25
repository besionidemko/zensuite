/** Ends sessions immediately: signing out, or closing one or all of a person's sessions. */
import { and, eq } from 'drizzle-orm';
import { sessions, users } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';

/** People can end only their own sessions here; others' sessions look as if they do not exist. */
export async function endOwnSession(
  { database, actor, requestId, publish }: ActorContext,
  sessionId: string,
) {
  await database.transaction(async (transaction) => {
    const ended = await transaction
      .delete(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, actor.userId)))
      .returning({ id: sessions.id });
    if (ended.length === 0) throw new DomainError('not_found', 'This session no longer exists.');

    await recordAuditEvent(transaction, {
      action: 'sign_out',
      requestId,
      actorId: actor.userId,
      targetUserId: actor.userId,
    });
  });
  publish({ accessChangedFor: actor.userId });
}

export async function endAllSessionsOfUser(
  { database, actor, requestId, publish }: ActorContext,
  userId: string,
) {
  requirePermission(actor, 'manage_users');
  await database.transaction(async (transaction) => {
    if ((await transaction.$count(users, eq(users.id, userId))) === 0) {
      throw new DomainError('not_found', 'This person does not exist.');
    }
    const ended = await transaction
      .delete(sessions)
      .where(eq(sessions.userId, userId))
      .returning({ id: sessions.id });
    await recordAuditEvent(transaction, {
      action: 'user.sessions_ended',
      requestId,
      actorId: actor.userId,
      targetUserId: userId,
      after: { endedSessions: ended.length },
    });
  });
  publish({ accessChangedFor: userId });
}
