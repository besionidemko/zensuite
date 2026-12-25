/** Removes sessions that can no longer be used. Run regularly by the worker. */
import { lt, or } from 'drizzle-orm';
import { sessions, type Database } from '@zensuite/db';
import { idleCutoff } from './session-lifetime.ts';

export async function deleteExpiredSessions(database: Database, now = new Date()) {
  const result = await database
    .delete(sessions)
    .where(or(lt(sessions.expiresAt, now), lt(sessions.lastSeenAt, idleCutoff(now))));
  return result.rowCount ?? 0;
}
