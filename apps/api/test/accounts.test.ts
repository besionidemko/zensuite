/** Checks profile, preferences, sessions, roles and the audit log through HTTP. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AuditEvent, ManagedUser, OpenSession, Page } from '@zensuite/contracts';
import { PUBLIC_ORIGIN, SESSION_COOKIE, startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(() => app.stop());

describe('the signed-in person', () => {
  it('sees their roles and capabilities', async () => {
    const admin = await app.signInAs(['admin']);
    expect((await admin.request({ url: '/api/me' })).json()).toMatchObject({
      id: admin.person.id,
      roles: ['admin', 'member'],
      capabilities: { manageUsers: true, viewAuditLog: true },
      preferences: { locale: 'en', theme: 'system' },
    });
  });

  it('changes only the preferences they send', async () => {
    const member = await app.signInAs();
    const response = await member.request({
      method: 'PATCH',
      url: '/api/me/preferences',
      payload: { locale: 'sq' },
    });
    expect(response.json()).toMatchObject({
      preferences: { locale: 'sq', theme: 'system', density: 'comfortable' },
    });
  });

  it('gets a clear error for an unknown time zone', async () => {
    const member = await app.signInAs();
    const response = await member.request({
      method: 'PATCH',
      url: '/api/me/preferences',
      payload: { timeZone: 'Mars/Olympus' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: { code: 'invalid_request', fields: [{ path: 'timeZone' }] },
    });
  });

  it('is signed out at once, with the cookie removed', async () => {
    const member = await app.signInAs();
    const response = await member.request({ method: 'POST', url: '/api/me/sign-out' });
    expect(response.statusCode).toBe(204);
    expect(response.cookies).toMatchObject([{ name: SESSION_COOKIE, value: '' }]);
    expect((await member.request({ url: '/api/me' })).statusCode).toBe(401);
  });

  it('cannot end a session of someone else and learns nothing about it', async () => {
    const owner = await app.signInAs();
    const other = await app.signInAs();
    const { items } = (await owner.request({ url: '/api/me/sessions' })).json<{
      items: OpenSession[];
    }>();
    const response = await other.request({
      method: 'DELETE',
      url: `/api/me/sessions/${items[0]?.id ?? ''}`,
    });
    expect(response.statusCode).toBe(404);
    expect((await owner.request({ url: '/api/me' })).statusCode).toBe(200);
  });
});

describe('an Admin', () => {
  it('changes roles, which take effect on the next request and are audited', async () => {
    const admin = await app.signInAs(['admin']);
    const member = await app.signInAs();
    expect((await member.request({ url: '/api/users' })).statusCode).toBe(403);

    const response = await admin.request({
      method: 'PUT',
      url: `/api/users/${member.person.id}/roles`,
      payload: { roles: ['admin'], version: 1 },
    });
    expect(response.json<ManagedUser>()).toMatchObject({ roles: ['admin'], version: 2 });
    expect((await member.request({ url: '/api/users' })).statusCode).toBe(200);

    const log = await admin.request({ url: '/api/audit-events?action=user.roles_changed' });
    expect(log.json<Page<AuditEvent>>().items[0]).toMatchObject({
      actor: { id: admin.person.id },
      targetUser: { id: member.person.id },
      before: { roles: [] },
      after: { roles: ['admin'] },
    });
  });

  it('is told when someone else changed the account first', async () => {
    const admin = await app.signInAs(['admin']);
    const target = await app.addPerson();
    const change = (roles: string[]) =>
      admin.request({
        method: 'PUT',
        url: `/api/users/${target.id}/roles`,
        payload: { roles, version: 1 },
      });
    expect((await change(['hr'])).statusCode).toBe(200);
    const second = await change(['manager']);
    expect(second.statusCode).toBe(409);
    expect(second.json()).toMatchObject({ error: { code: 'stale_version' } });
  });

  it('deactivates a person, ending their session immediately', async () => {
    const admin = await app.signInAs(['admin']);
    const member = await app.signInAs();
    await admin.request({
      method: 'PUT',
      url: `/api/users/${member.person.id}/status`,
      payload: { status: 'deactivated', version: 1 },
    });
    expect((await member.request({ url: '/api/me' })).statusCode).toBe(401);
  });
});

describe('requests from other sites', () => {
  it.each([['https://evil.example'], [undefined]])('are refused with origin %s', async (origin) => {
    const response = await app.server.inject({
      method: 'POST',
      url: '/api/me/sign-out',
      headers: origin ? { origin } : {},
    });
    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ error: { code: 'untrusted_origin' } });
  });

  it('are accepted only with the exact ZenSuite origin', async () => {
    const response = await app.server.inject({
      method: 'POST',
      url: '/api/me/sign-out',
      headers: { origin: PUBLIC_ORIGIN },
    });
    expect(response.statusCode).toBe(401);
  });
});
