/** Calls every project and task endpoint directly in every project role, and as an outsider. */
import { randomUUID } from 'node:crypto';
import type { InjectOptions } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type {
  AttachmentUpload,
  Comment,
  ElevatedRole,
  ProjectDetail,
  ProjectRole,
  SavedView,
  TaskDetail,
  TaskSummary,
} from '@zensuite/contracts';
import {
  editing,
  get,
  managing,
  reading,
  type EndpointList,
  type Prepared,
} from './project-endpoints.ts';
import { PUBLIC_ORIGIN, startTestServer, type TestServer } from './test-server.ts';

type Person = Awaited<ReturnType<TestServer['signInAs']>>;
type Caller = 'admin' | ProjectRole | 'outsider';
const callers: Caller[] = ['admin', 'lead', 'contributor', 'viewer', 'outsider'];

let app: TestServer;
let people: Record<Caller, Person>;
let otherPersonId: string;
/** For checks that change nothing, because they only read or are refused. */
let shared: Prepared;

beforeAll(async () => {
  app = await startTestServer();
  const signInAs = (roles: ElevatedRole[] = []) => app.signInAs(roles);
  people = {
    admin: await signInAs(['admin']),
    lead: await signInAs(['manager']),
    contributor: await signInAs(),
    viewer: await signInAs(),
    outsider: await signInAs(['hr', 'manager']),
  };
  otherPersonId = (await app.addPerson()).id;
  shared = await prepareProject();
});
afterAll(() => app.stop());

async function send<Body>(person: Person, options: InjectOptions): Promise<Body> {
  const response = await person.request(options);
  expect(response.statusCode, response.body).toBeLessThan(300);
  return (response.body === '' ? undefined : response.json()) as Body;
}

let projectCount = 0;

async function prepareProject(): Promise<Prepared> {
  const { lead, contributor, viewer } = people;
  const key = `API${String((projectCount += 1))}`;
  const url = `/api/projects/${key}`;
  await send(lead, { method: 'POST', url: '/api/projects', payload: { key, name: key } });
  for (const [person, role] of [
    [contributor, 'contributor'],
    [viewer, 'viewer'],
  ] as const) {
    const memberUrl = `${url}/members/${person.person.id}`;
    await send(lead, { method: 'PUT', url: memberUrl, payload: { role } });
  }
  const addTask = (title: string) =>
    send<TaskSummary>(lead, { method: 'POST', url: `${url}/tasks`, payload: { title } });
  const task = await addTask('First');
  const other = await addTask('Second');
  const taskUrl = `/api/tasks/${task.key}`;
  await send(lead, { method: 'POST', url: `${taskUrl}/checklist`, payload: { text: 'Step' } });
  const comment = await send<Comment>(lead, {
    method: 'POST',
    url: `${taskUrl}/comments`,
    payload: { body: '<p>Hello</p>' },
  });
  const relation = { kind: 'blocks', taskKey: other.key };
  await send(lead, { method: 'POST', url: `${taskUrl}/relations`, payload: relation });
  const file = { fileName: 'a.txt', contentType: 'text/plain', size: 1 };
  const upload = await send<AttachmentUpload>(lead, {
    method: 'POST',
    url: `${taskUrl}/attachments`,
    payload: file,
  });
  const attachmentUrl = `${taskUrl}/attachments/${upload.id}`;
  await send(lead, { method: 'POST', url: `${attachmentUrl}/complete` });
  const project = await send<ProjectDetail>(lead, { method: 'GET', url });
  const detail = await send<TaskDetail>(lead, { method: 'GET', url: taskUrl });
  return {
    url,
    project,
    task: detail,
    taskUrl,
    other,
    comment,
    attachmentUrl,
    file,
    otherPersonId,
  };
}
type Group = { endpoints: EndpointList; allowed: Caller[]; changesProject: boolean };
const groups: Group[] = [
  {
    endpoints: reading,
    allowed: ['admin', 'lead', 'contributor', 'viewer'],
    changesProject: false,
  },
  { endpoints: editing, allowed: ['lead', 'contributor'], changesProject: true },
  { endpoints: managing, allowed: ['admin', 'lead'], changesProject: true },
];
const checks = groups.flatMap(({ endpoints, ...group }) =>
  endpoints.map(([name, build]) => ({ name, build, ...group })),
);

describe.each(checks)('$name', ({ build, allowed, changesProject }) => {
  it.each(allowed)('is allowed for %s', async (caller) => {
    const prepared = changesProject ? await prepareProject() : shared;
    const response = await people[caller].request(build(prepared));
    expect(response.statusCode, response.body).toBeLessThan(300);
  });

  it.each(callers.filter((caller) => !allowed.includes(caller)))(
    'is refused to %s',
    async (caller) => {
      const request = build(shared);
      const response = await people[caller].request(request);
      if (caller !== 'outsider') {
        expect(response.json()).toMatchObject({ error: { code: 'forbidden' } });
      } else if (response.statusCode === 200) {
        // Bulk requests skip tasks the person cannot see instead of failing.
        expect(request.url).toContain('/api/tasks/bulk-');
        expect(response.json()).toMatchObject({ failedKeys: [shared.task.key] });
      } else {
        expect(response.json()).toMatchObject({ error: { code: 'not_found' } });
      }
    },
  );

  it('requires a session', async () => {
    const response = await app.server.inject({
      ...build(shared),
      headers: { origin: PUBLIC_ORIGIN },
    });
    expect(response.statusCode).toBe(401);
  });
});

describe('creating projects', () => {
  it.each<[ElevatedRole[], number]>([
    [['admin'], 200],
    [['manager'], 200],
    [['hr'], 403],
    [[], 403],
  ])('as %j answers %i', async (roles, status) => {
    const person = await app.signInAs(roles);
    const key = `C${randomUUID().slice(0, 8).toUpperCase()}`;
    const response = await person.request({
      method: 'POST',
      url: '/api/projects',
      payload: { key, name: 'Test' },
    });
    expect(response.statusCode).toBe(status);
  });
});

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
