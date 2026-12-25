/** Proves that open browsers hear about changes quickly, and only about what they may see. */
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { LiveEvent, TaskSummary } from '@zensuite/contracts';
import { SESSION_ENDED_CODE } from '../src/features/live/live-connections.ts';
import { PUBLIC_ORIGIN, SESSION_COOKIE, startTestServer, type TestServer } from './test-server.ts';

type Person = Awaited<ReturnType<TestServer['signInAs']>>;
type Received = LiveEvent | { type: 'ready' };

let app: TestServer;
let address: string;
let lead: Person;
const sockets: WebSocket[] = [];

beforeAll(async () => {
  app = await startTestServer();
  await app.server.listen({ port: 0, host: '127.0.0.1' });
  const { port } = app.server.server.address() as AddressInfo;
  address = `ws://127.0.0.1:${String(port)}/api/live`;
  lead = await app.signInAs(['manager']);
});
afterAll(async () => {
  for (const socket of sockets) socket.terminate();
  await app.stop();
});

function openSocket(token: string, origin = PUBLIC_ORIGIN) {
  const socket = new WebSocket(address, {
    headers: { origin, cookie: `${SESSION_COOKIE}=${token}` },
  });
  sockets.push(socket);
  return socket;
}

async function listen(person: Person) {
  const events: Received[] = [];
  const socket = openSocket(person.token);
  socket.on('message', (data: Buffer) => {
    events.push(JSON.parse(data.toString('utf8')) as Received);
  });
  await expect.poll(() => events).toEqual([{ type: 'ready' }]);
  return { socket, events, types: () => events.map((event) => event.type) };
}

async function addProject(key: string) {
  const response = await lead.request({
    method: 'POST',
    url: '/api/projects',
    payload: { key, name: key },
  });
  expect(response.statusCode).toBe(200);
  const addTask = async (title: string) =>
    (
      await lead.request({
        method: 'POST',
        url: `/api/projects/${key}/tasks`,
        payload: { title },
      })
    ).json<TaskSummary>();
  const setMember = (person: Person, role: string) =>
    lead.request({
      method: 'PUT',
      url: `/api/projects/${key}/members/${person.person.id}`,
      payload: { role },
    });
  return { addTask, setMember };
}

describe('live events', () => {
  it('reach members within a second and nobody else', async () => {
    const { addTask, setMember } = await addProject('LIVE');
    const member = await app.signInAs();
    await setMember(member, 'viewer');
    const [inside, outside, admin] = await Promise.all([
      listen(member),
      listen(await app.signInAs(['hr'])),
      listen(await app.signInAs(['admin'])),
    ]);

    const task = await addTask('Seen at once');
    await expect
      .poll(() => inside.events, { timeout: 1000, interval: 10 })
      .toContainEqual({ type: 'task.saved', task });
    await expect.poll(() => admin.types()).toContain('task.saved');
    expect(outside.types()).toEqual(['ready']);
  });

  it('follow changes in membership without connecting again', async () => {
    const { addTask, setMember } = await addProject('JOIN');
    const person = await app.signInAs();
    const { types } = await listen(person);
    await setMember(person, 'viewer');
    await expect
      .poll(async () => {
        await addTask('Now visible');
        return types();
      })
      .toContain('task.saved');

    await lead.request({
      method: 'DELETE',
      url: `/api/projects/JOIN/members/${person.person.id}`,
    });
    const unseen = async () => {
      const before = types().length;
      await addTask('No longer visible');
      await new Promise((resolve) => setTimeout(resolve, 100));
      return types().length - before;
    };
    await expect.poll(unseen).toBe(0);
  });

  it('tell a person about their own notifications only', async () => {
    const { setMember } = await addProject('NOTE');
    const [assignee, colleague] = [await app.signInAs(), await app.signInAs()];
    await setMember(assignee, 'contributor');
    await setMember(colleague, 'contributor');
    const [first, second] = [await listen(assignee), await listen(colleague)];
    await lead.request({
      method: 'POST',
      url: '/api/projects/NOTE/tasks',
      payload: { title: 'Yours', assigneeId: assignee.person.id },
    });
    await expect.poll(() => first.types()).toContain('notifications.changed');
    await expect.poll(() => second.types()).toContain('task.saved');
    expect(second.types()).not.toContain('notifications.changed');
  });
});

describe('connections', () => {
  it('end as soon as the session does', async () => {
    const person = await app.signInAs();
    const { socket } = await listen(person);
    const closed = once(socket, 'close');
    await person.request({ method: 'POST', url: '/api/me/sign-out' });
    expect((await closed)[0]).toBe(SESSION_ENDED_CODE);
  });

  it.each([
    ['another website', () => lead.token, 'https://other.example', 403],
    ['someone who is not signed in', () => 'made-up', PUBLIC_ORIGIN, 401],
  ])('are refused to %s', async (_name, token, origin, status) => {
    const socket = openSocket(token(), origin);
    socket.on('error', () => undefined);
    const [, response] = (await once(socket, 'unexpected-response')) as [
      unknown,
      { statusCode: number },
    ];
    expect(response.statusCode).toBe(status);
  });
});
