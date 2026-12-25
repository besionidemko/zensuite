/** Checks role and status changes: safeguards, concurrency and audit entries. */
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from 'vitest';
import { auditEvents, userRoles, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  changeRoles,
  changeStatus,
  endAllSessionsOfUser,
  listManagedUsers,
  startSession,
  authenticateSession,
  type ActorContext,
} from '../src/index.ts';
import { addPerson, contextOf } from './people-factory.ts';

let connection: DatabaseConnection;
let admin: ActorContext;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

beforeEach(async () => {
  await connection.database.delete(userRoles);
  const person = await addPerson(connection.database, { roles: ['admin'] });
  admin = contextOf(connection.database, person.id, ['admin']);
});

describe('changeRoles', () => {
  it('replaces roles, raises the version and records before and after', async () => {
    const person = await addPerson(connection.database, { roles: ['hr'] });
    const changed = await changeRoles(admin, person.id, { roles: ['manager'], version: 1 });
    expect(changed).toMatchObject({ roles: ['manager'], version: 2 });

    const events = await connection.database
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.targetUserId, person.id));
    expect(events).toMatchObject([
      {
        action: 'user.roles_changed',
        actorId: admin.actor.userId,
        before: { roles: ['hr'] },
        after: { roles: ['manager'] },
      },
    ]);
  });

  it.each(['hr', 'manager'] as const)('refuses %s', async (role) => {
    const person = await addPerson(connection.database);
    const context = contextOf(connection.database, admin.actor.userId, [role]);
    await expect(
      changeRoles(context, person.id, { roles: ['admin'], version: 1 }),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('refuses changing your own roles', async () => {
    await expect(
      changeRoles(admin, admin.actor.userId, { roles: ['admin', 'hr'], version: 1 }),
    ).rejects.toMatchObject({ code: 'own_account_locked' });
  });

  it('refuses a change based on an outdated version', async () => {
    const person = await addPerson(connection.database);
    await changeRoles(admin, person.id, { roles: ['hr'], version: 1 });
    await expect(
      changeRoles(admin, person.id, { roles: ['manager'], version: 1 }),
    ).rejects.toMatchObject({ code: 'stale_version' });
  });

  it('keeps the Manager role while someone reports to the person', async () => {
    const manager = await addPerson(connection.database, { roles: ['manager'] });
    await addPerson(connection.database, { managerId: manager.id });
    await expect(changeRoles(admin, manager.id, { roles: [], version: 1 })).rejects.toMatchObject({
      code: 'has_direct_reports',
    });
  });

  it('keeps one Admin when two Admins remove each other at the same moment', async () => {
    const second = await addPerson(connection.database, { roles: ['admin'] });
    const secondAdmin = contextOf(connection.database, second.id, ['admin']);
    const results = await Promise.allSettled([
      changeRoles(admin, second.id, { roles: [], version: 1 }),
      changeRoles(secondAdmin, admin.actor.userId, { roles: [], version: 1 }),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')).toMatchObject({
      reason: { code: 'last_admin' },
    });
  });
});

describe('changeStatus', () => {
  it('ends sessions on deactivation and allows reactivation', async () => {
    const person = await addPerson(connection.database);
    const { token } = await startSession(admin, {
      userId: person.id,
      method: 'google',
      userAgent: undefined,
    });
    await changeStatus(admin, person.id, { status: 'deactivated', version: 1 });
    expect(await authenticateSession(connection.database, token)).toBeUndefined();

    const active = await changeStatus(admin, person.id, { status: 'active', version: 2 });
    expect(active).toMatchObject({ status: 'active', version: 3 });
  });
});

describe('endAllSessionsOfUser', () => {
  it('signs the person out everywhere and reports unknown people', async () => {
    const person = await addPerson(connection.database);
    const request = { userId: person.id, method: 'google', userAgent: undefined };
    const { token } = await startSession(admin, request);
    await endAllSessionsOfUser(admin, person.id);
    expect(await authenticateSession(connection.database, token)).toBeUndefined();
    await expect(
      endAllSessionsOfUser(admin, '00000000-0000-7000-8000-000000000000'),
    ).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('listManagedUsers', () => {
  it('pages through everyone once, in alphabetical order for Albanian names', async () => {
    await connection.database.update(users).set({ fullName: 'Zana' });
    for (const fullName of ['Çlirim', 'Cen', 'Dea', 'arta', 'Ëma', 'Elira']) {
      await addPerson(connection.database, { fullName });
    }
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await listManagedUsers(admin, { limit: 4, ...(cursor && { cursor }) });
      names.push(...page.items.map((user) => user.fullName));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);

    expect(names).toHaveLength(await connection.database.$count(users));
    expect(names.slice(0, 6)).toEqual(['arta', 'Cen', 'Çlirim', 'Dea', 'Elira', 'Ëma']);
  });

  it('filters by role, status and a search with special characters', async () => {
    const person = await addPerson(connection.database, { fullName: '100% Real_Name' });
    const search = (text: string) => listManagedUsers(admin, { limit: 10, search: text });
    expect((await search('100%')).items.map((user) => user.id)).toEqual([person.id]);
    expect((await search('real_name')).items).toHaveLength(1);
    expect((await listManagedUsers(admin, { limit: 10, role: 'admin' })).items).toHaveLength(1);
    expect((await listManagedUsers(admin, { limit: 10, status: 'deactivated' })).items).toEqual([]);
  });

  it('rejects a damaged cursor', async () => {
    await expect(listManagedUsers(admin, { limit: 10, cursor: 'broken' })).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });
});
