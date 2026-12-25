/** Opens a session for someone whose identity is already proven, and records the sign-in. */
import { eq } from 'drizzle-orm';
import { sessions, users } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { AnonymousContext } from '../context.ts';
import { SESSION_LIFETIME } from '../sessions/session-lifetime.ts';
import { createSessionToken, hashSessionToken } from '../sessions/session-token.ts';

/** Browsers send whatever they like here, so the stored text is limited. */
const MAXIMUM_USER_AGENT_LENGTH = 300;

type SessionRequest = {
  userId: string;
  method: string;
  userAgent: string | undefined;
};

export type StartedSession = { token: string; expiresAt: Date };

export async function startSession(
  { database, requestId }: AnonymousContext,
  { userId, method, userAgent }: SessionRequest,
  now = new Date(),
): Promise<StartedSession> {
  const token = createSessionToken();
  const expiresAt = new Date(now.getTime() + SESSION_LIFETIME);

  await database.transaction(async (transaction) => {
    await transaction.insert(sessions).values({
      tokenHash: hashSessionToken(token),
      userId,
      userAgent: userAgent?.slice(0, MAXIMUM_USER_AGENT_LENGTH) ?? null,
      createdAt: now,
      lastSeenAt: now,
      expiresAt,
    });
    await transaction.update(users).set({ lastSeenAt: now }).where(eq(users.id, userId));
    await recordAuditEvent(transaction, {
      action: 'sign_in.succeeded',
      requestId,
      actorId: userId,
      targetUserId: userId,
      after: { method },
    });
  });
  return { token, expiresAt };
}
