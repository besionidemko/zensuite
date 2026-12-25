/** Checks session lifetime, revocation and token storage against PostgreSQL. */
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { sessions, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  authenticateSession,
  deleteExpiredSessions,
  endOwnSession,
  listOpenSessions,
  startSession,
} from '../src/index.ts';
import { addPerson, contextOf } from './people-factory.ts';

const DAY = 24 * 60 * 60 * 1000;
const start = new Date('2026-03-01T09:00:00Z');
const daysLater = (days: number) => new Date(start.getTime() + days * DAY);

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

async function signIn(now = start) {
  const { database } = connection;
  const person = await addPerson(database, { roles: ['hr'] });
  const request = { userId: person.id, method: 'google', userAgent: 'Test browser' };
  const session = await startSession({ database, requestId: 'request' }, request, now);
  return { person, ...session };
}

describe('authenticateSession', () => {
  it('returns the person and their roles for a valid token', async () => {
    const { person, token } = await signIn();
    const session = await authenticateSession(connection.database, token, start);
    expect(session?.actor).toEqual({ userId: person.id, roles: ['hr', 'member'] });
  });

  it('rejects unknown tokens and never stores the token itself', async () => {
    const { token } = await signIn();
    expect(await authenticateSession(connection.database, 'unknown', start)).toBeUndefined();
    const stored = await connection.database.select().from(sessions);
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it('expires after seven days without use', async () => {
    const { token } = await signIn();
    expect(await authenticateSession(connection.database, token, daysLater(7.1))).toBeUndefined();
  });

  it('stays valid while used, but never beyond thirty days', async () => {
    const { token } = await signIn();
    for (const day of [6, 12, 18, 24, 29.9]) {
      expect(await authenticateSession(connection.database, token, daysLater(day))).toBeDefined();
    }
    expect(await authenticateSession(connection.database, token, daysLater(30.1))).toBeUndefined();
  });

  it('rejects a deactivated person at once', async () => {
    const { person, token } = await signIn();
    await connection.database
      .update(users)
      .set({ status: 'deactivated' })
      .where(eq(users.id, person.id));
    expect(await authenticateSession(connection.database, token, start)).toBeUndefined();
  });
});

describe('own sessions', () => {
  it('lists open sessions and marks the current one', async () => {
    const { person, token } = await signIn();
    const current = await authenticateSession(connection.database, token, start);
    const context = contextOf(connection.database, person.id);
    const open = await listOpenSessions(context, current?.sessionId ?? '', start);
    expect(open).toMatchObject([{ userAgent: 'Test browser', isCurrent: true }]);
  });

  it('cannot end a session that belongs to someone else', async () => {
    const owner = await signIn();
    const other = await signIn();
    const session = await authenticateSession(connection.database, owner.token, start);
    await expect(
      endOwnSession(contextOf(connection.database, other.person.id), session?.sessionId ?? ''),
    ).rejects.toMatchObject({ code: 'not_found' });
    expect(await authenticateSession(connection.database, owner.token, start)).toBeDefined();
  });
});

it('deletes only sessions that can no longer be used', async () => {
  const expired = await signIn(daysLater(-40));
  const valid = await signIn();
  expect(await deleteExpiredSessions(connection.database, start)).toBe(1);
  expect(await authenticateSession(connection.database, expired.token, start)).toBeUndefined();
  expect(await authenticateSession(connection.database, valid.token, start)).toBeDefined();
});
