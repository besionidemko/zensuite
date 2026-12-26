/** Calls every project and task endpoint directly in every project role, and as an outsider. */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ElevatedRole } from '@zensuite/contracts';
import {
  editing,
  managing,
  reading,
  type EndpointList,
  type Prepared,
} from './project-endpoints.ts';
import { addPeople, prepareProject, type Caller, type People } from './project-fixture.ts';
import { PUBLIC_ORIGIN, startTestServer, type TestServer } from './test-server.ts';

const callers: Caller[] = ['admin', 'lead', 'contributor', 'viewer', 'outsider'];

let app: TestServer;
let people: People;
let otherPersonId: string;
/** For checks that change nothing, because they only read or are refused. */
let shared: Prepared;

beforeAll(async () => {
  app = await startTestServer();
  people = await addPeople(app);
  otherPersonId = (await app.addPerson()).id;
  shared = await prepareProject(people, otherPersonId);
});
afterAll(() => app.stop());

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
    const prepared = changesProject ? await prepareProject(people, otherPersonId) : shared;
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
