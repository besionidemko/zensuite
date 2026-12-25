/** Calls the API directly as every role, bypassing the interface, to prove the server decides. */
import { randomUUID } from 'node:crypto';
import type { InjectOptions } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ElevatedRole } from '@zensuite/contracts';
import { PUBLIC_ORIGIN, startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(() => app.stop());

type Endpoint = [name: string, request: (userId: string) => InjectOptions];

const adminEndpoints: Endpoint[] = [
  ['list accounts', () => ({ method: 'GET', url: '/api/users' })],
  [
    'change roles',
    (id) => ({
      method: 'PUT',
      url: `/api/users/${id}/roles`,
      payload: { roles: ['hr'], version: 1 },
    }),
  ],
  [
    'change status',
    (id) => ({
      method: 'PUT',
      url: `/api/users/${id}/status`,
      payload: { status: 'deactivated', version: 1 },
    }),
  ],
  ['end sessions', (id) => ({ method: 'DELETE', url: `/api/users/${id}/sessions` })],
  ['read the audit log', () => ({ method: 'GET', url: '/api/audit-events' })],
];

const personalEndpoints: Endpoint[] = [
  ['read own profile', () => ({ method: 'GET', url: '/api/me' })],
  [
    'change preferences',
    () => ({ method: 'PATCH', url: '/api/me/preferences', payload: { theme: 'dark' } }),
  ],
  ['list own sessions', () => ({ method: 'GET', url: '/api/me/sessions' })],
  ['list people', () => ({ method: 'GET', url: '/api/people' })],
  ['read the API description', () => ({ method: 'GET', url: '/api/openapi.json' })],
];

const forbiddenRoles: ElevatedRole[][] = [['hr'], ['manager'], ['hr', 'manager'], []];

describe.each(adminEndpoints)('%s', (_name, buildRequest) => {
  it('works for an Admin', async () => {
    const admin = await app.signInAs(['admin']);
    const target = await app.addPerson();
    const response = await admin.request(buildRequest(target.id));
    expect(response.statusCode).toBeLessThan(300);
  });

  it.each(forbiddenRoles.map((roles) => ({ roles, label: roles.join(' + ') || 'member' })))(
    'is forbidden for $label',
    async ({ roles }) => {
      const person = await app.signInAs(roles);
      const target = await app.addPerson();
      const response = await person.request(buildRequest(target.id));
      expect(response.statusCode).toBe(403);
      expect(response.json()).toMatchObject({ error: { code: 'forbidden' } });
    },
  );
});

describe.each([...adminEndpoints, ...personalEndpoints])('%s', (_name, buildRequest) => {
  it('requires a session', async () => {
    const response = await app.server.inject({
      ...buildRequest(randomUUID()),
      headers: { origin: PUBLIC_ORIGIN },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: { code: 'unauthenticated' } });
  });
});

describe.each(personalEndpoints)('%s', (_name, buildRequest) => {
  it('works for a Member', async () => {
    const member = await app.signInAs();
    const response = await member.request(buildRequest(member.person.id));
    expect(response.statusCode).toBe(200);
  });
});
