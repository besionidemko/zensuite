/** Checks health, metrics, documentation, security headers and unexpected errors. */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(() => app.stop());

it('reports liveness and readiness', async () => {
  expect((await app.server.inject({ url: '/health/live' })).statusCode).toBe(200);
  const ready = await app.server.inject({ url: '/health/ready' });
  expect(ready.json()).toEqual({ database: true, redis: true });
});

it('exposes request metrics by route, without personal data in labels', async () => {
  const { request, person } = await app.signInAs();
  await request({ url: '/api/people' });
  const metrics = await app.server.inject({ url: '/metrics' });
  expect(metrics.body).toContain('route="/api/people"');
  expect(metrics.body).not.toContain(person.id);
});

it('describes every endpoint in the generated OpenAPI document', async () => {
  const { request } = await app.signInAs();
  const document = (await request({ url: '/api/openapi.json' })).json<{
    paths: Record<string, unknown>;
  }>();
  expect(Object.keys(document.paths)).toEqual(
    expect.arrayContaining(['/api/me/', '/api/people/', '/api/users/{userId}/roles']),
  );
});

it('sends strict security headers and forbids caching', async () => {
  const { headers } = await app.server.inject({ url: '/api/me' });
  expect(headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'");
  expect(headers['cache-control']).toBe('no-store');
  expect(headers['x-content-type-options']).toBe('nosniff');
});

it('answers unknown addresses and unreadable bodies in the common error format', async () => {
  const unknown = await app.server.inject({ url: '/api/unknown' });
  expect(unknown.statusCode).toBe(404);
  expect(unknown.json()).toMatchObject({ error: { code: 'not_found' } });

  const { request } = await app.signInAs();
  const unreadable = await request({
    method: 'PATCH',
    url: '/api/me/preferences',
    headers: { 'content-type': 'application/json' },
    payload: '{ broken',
  });
  expect(unreadable.statusCode).toBe(400);
  expect(unreadable.json()).toMatchObject({ error: { code: 'invalid_request' } });
});
