/** Turns a session token into the signed-in person, or nothing when it is no longer valid. */
import { and, eq, gt } from 'drizzle-orm';
import { sessions, users, type Database } from '@zensuite/db';
import { createActor, type Actor } from '../access/actor.ts';
import { elevatedRolesOfUser } from '../users/elevated-roles.ts';
import { idleCutoff, LAST_SEEN_PRECISION } from './session-lifetime.ts';
import { hashSessionToken } from './session-token.ts';

export type AuthenticatedSession = { sessionId: string; actor: Actor };

async function findValidSession(database: Database, token: string, now: Date) {
  const [session] = await database
    .select({
      id: sessions.id,
      userId: sessions.userId,
      lastSeenAt: sessions.lastSeenAt,
      roles: elevatedRolesOfUser,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hashSessionToken(token)),
        eq(users.status, 'active'),
        gt(sessions.expiresAt, now),
        gt(sessions.lastSeenAt, idleCutoff(now)),
      ),
    );
  return session;
}

/** Checks a session without counting as activity, for connections that stay open by themselves. */
export async function readSession(
  database: Database,
  token: string,
): Promise<AuthenticatedSession | undefined> {
  const session = await findValidSession(database, token, new Date());
  return session && { sessionId: session.id, actor: createActor(session.userId, session.roles) };
}

export async function authenticateSession(
  database: Database,
  token: string,
  now = new Date(),
): Promise<AuthenticatedSession | undefined> {
  const session = await findValidSession(database, token, now);
  if (!session) return undefined;

  if (now.getTime() - session.lastSeenAt.getTime() > LAST_SEEN_PRECISION) {
    await database.update(sessions).set({ lastSeenAt: now }).where(eq(sessions.id, session.id));
    await database.update(users).set({ lastSeenAt: now }).where(eq(users.id, session.userId));
  }
  return { sessionId: session.id, actor: createActor(session.userId, session.roles) };
}
