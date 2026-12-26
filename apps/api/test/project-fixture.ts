/** People in every project role, and projects that already hold one of everything. */
import type { InjectOptions } from 'fastify';
import { expect } from 'vitest';
import type {
  AttachmentUpload,
  Comment,
  ElevatedRole,
  ProjectDetail,
  ProjectRole,
  SprintStatus,
  TaskDetail,
  TaskSummary,
} from '@zensuite/contracts';
import { currentDay, get, sprintPlan, type Prepared } from './project-endpoints.ts';
import type { TestServer } from './test-server.ts';

type Person = Awaited<ReturnType<TestServer['signInAs']>>;
export type Caller = 'admin' | ProjectRole | 'outsider';
export type People = Record<Caller, Person>;

export async function addPeople(app: TestServer): Promise<People> {
  const signInAs = (roles: ElevatedRole[] = []) => app.signInAs(roles);
  return {
    admin: await signInAs(['admin']),
    lead: await signInAs(['manager']),
    contributor: await signInAs(),
    viewer: await signInAs(),
    outsider: await signInAs(['hr', 'manager']),
  };
}

export async function send<Body>(person: Person, options: InjectOptions): Promise<Body> {
  const response = await person.request(options);
  expect(response.statusCode, response.body).toBeLessThan(300);
  return (response.body === '' ? undefined : response.json()) as Body;
}

/** One completed, one running and one planned sprint. */
async function prepareSprints(lead: Person, url: string): Promise<Prepared['sprints']> {
  const post = <Body>(path: string, payload: object) =>
    send<Body>(lead, { method: 'POST', url: `${url}/sprints${path}`, payload });
  const ids: string[] = [];
  for (const name of ['Completed', 'Active', 'Planned']) {
    ids.push((await post<{ id: string }>('', { ...sprintPlan, name })).id);
  }
  const [completed = '', active = ''] = ids;
  await post(`/${completed}/start`, { version: 1, endDate: currentDay() });
  await post(`/${completed}/close`, { version: 2, moveUnfinishedTo: null });
  await post(`/${active}/start`, { version: 1, endDate: currentDay() });

  const { sprints } = await send<ProjectDetail>(lead, get(url));
  const inState = (status: SprintStatus) => {
    const sprint = sprints.find((candidate) => candidate.status === status);
    if (!sprint) throw new Error(`There is no ${status} sprint.`);
    return sprint;
  };
  return {
    completed: inState('completed'),
    active: inState('active'),
    planned: inState('planned'),
  };
}

let projectCount = 0;

export async function prepareProject(
  { lead, contributor, viewer }: People,
  otherPersonId: string,
): Promise<Prepared> {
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
  const sprints = await prepareSprints(lead, url);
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
    sprints,
  };
}
