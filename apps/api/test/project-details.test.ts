/** Checks what single project endpoints answer beyond who may call them. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SavedView } from '@zensuite/contracts';
import { currentDay, get, sprintPlan } from './project-endpoints.ts';
import { addPeople, prepareProject as prepareFor, send, type People } from './project-fixture.ts';
import { startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
let people: People;

beforeAll(async () => {
  app = await startTestServer();
  people = await addPeople(app);
});
afterAll(() => app.stop());

const prepareProject = async () => prepareFor(people, (await app.addPerson()).id);

describe('details', () => {
  it('sends a download to the storage, which has another origin', async () => {
    const { attachmentUrl } = await prepareProject();
    const response = await people.viewer.request(get(`${attachmentUrl}/content`));
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toMatch(/^https:\/\/files\.example\//);
    const refused = await people.outsider.request(get(`${attachmentUrl}/content`));
    expect(refused.statusCode).toBe(404);
  });

  it('refuses file types that a browser could run', async () => {
    const { taskUrl } = await prepareProject();
    const response = await people.lead.request({
      method: 'POST',
      url: `${taskUrl}/attachments`,
      payload: { fileName: 'page.html', contentType: 'text/html', size: 10 },
    });
    expect(response.statusCode).toBe(400);
  });

  it('answers a change based on an old version with a conflict', async () => {
    const { taskUrl, task } = await prepareProject();
    const change = { method: 'PATCH', url: taskUrl } as const;
    const payload = { version: task.version, title: 'Mine' };
    expect((await people.lead.request({ ...change, payload })).statusCode).toBe(200);
    const late = await people.contributor.request({ ...change, payload });
    expect(late.statusCode).toBe(409);
    expect(late.json()).toMatchObject({ error: { code: 'stale_version' } });
  });

  it('keeps saved views in the order and shape they were saved', async () => {
    const { url } = await prepareProject();
    const search = { type: ['bug', 'story'], search: 'login', pointsMin: 3 };
    await send(people.viewer, {
      method: 'POST',
      url: `${url}/views`,
      payload: { name: 'Mine', isShared: false, view: 'list', search },
    });
    const { items } = await send<{ items: SavedView[] }>(people.viewer, get(`${url}/views`));
    expect(items).toMatchObject([{ name: 'Mine', search }]);
  });

  it('starts a sprint only when no other is running, and only for leads', async () => {
    const { url, sprints } = await prepareProject();
    const start = {
      method: 'POST',
      url: `${url}/sprints/${sprints.planned.id}/start`,
      payload: { version: 1, endDate: currentDay() },
    } as const;
    const early = await people.lead.request(start);
    expect(early.statusCode).toBe(409);
    expect(early.json()).toMatchObject({ error: { code: 'sprint_already_active' } });

    await send(people.lead, {
      method: 'POST',
      url: `${url}/sprints/${sprints.active.id}/close`,
      payload: { version: 2, moveUnfinishedTo: null },
    });
    for (const person of [people.contributor, people.viewer]) {
      expect((await person.request(start)).statusCode).toBe(403);
    }
    expect((await people.outsider.request(start)).statusCode).toBe(404);
    expect((await people.lead.request(start)).statusCode).toBe(204);
  });

  it('refuses a sprint that ends before it starts or never ends', async () => {
    const { url } = await prepareProject();
    for (const endDate of ['2026-01-04', '2027-01-05']) {
      const payload = { ...sprintPlan, endDate };
      const answer = await people.lead.request({ method: 'POST', url: `${url}/sprints`, payload });
      expect(answer.statusCode).toBe(400);
    }
  });

  it('lists running sprints of own projects only', async () => {
    const { sprints } = await prepareProject();
    type Answer = { items: { id: string }[] };
    const own = await send<Answer>(people.viewer, get('/api/active-sprints'));
    expect(own.items.map(({ id }) => id)).toContain(sprints.active.id);
    expect(await send<Answer>(people.outsider, get('/api/active-sprints'))).toEqual({ items: [] });
  });

  it('searches and lists notifications for anyone signed in', async () => {
    await prepareProject();
    const results = await send(people.outsider, get('/api/search?text=first'));
    expect(results).toMatchObject({ tasks: [], comments: [], projects: [] });
    expect(await send(people.outsider, get('/api/notifications'))).toMatchObject({
      unreadCount: 0,
    });
    await send(people.outsider, { method: 'POST', url: '/api/notifications/read', payload: {} });
  });
});
