/** Every endpoint of projects and tasks with a request that is valid, grouped by who may call it. */
import type { InjectOptions } from 'fastify';
import {
  companyDayOf,
  type Comment,
  type ProjectDetail,
  type SprintReference,
  type SprintStatus,
  type TaskDetail,
  type TaskSummary,
} from '@zensuite/contracts';

/** A project with one of everything, ready to be called. */
export type Prepared = {
  url: string;
  project: ProjectDetail;
  task: TaskDetail;
  taskUrl: string;
  other: TaskSummary;
  comment: Comment;
  attachmentUrl: string;
  file: { fileName: string; contentType: string; size: number };
  otherPersonId: string;
  sprints: Record<SprintStatus, SprintReference>;
};
type Endpoint = [name: string, build: (prepared: Prepared) => InjectOptions];
export type EndpointList = readonly Endpoint[];

export const get = (url: string): InjectOptions => ({ method: 'GET', url });
const versionOf = ({ project }: Prepared) => ({ version: project.version });
const taskVersion = ({ task }: Prepared) => ({ version: task.version });
const inBulk = ({ task }: Prepared) => ({ tasks: [{ key: task.key, version: task.version }] });

export const sprintPlan = {
  startDate: '2026-01-05',
  endDate: '2026-01-16',
  name: 'Sprint',
  goal: 'Ship it',
};

/** A sprint that starts now may end on the same day. */
export const currentDay = () => companyDayOf(new Date());

/** Everyone in the project, and Admins. */
export const reading: Endpoint[] = [
  ['read a project', ({ url }) => get(url)],
  ['list tasks', ({ url }) => get(`${url}/tasks`)],
  ['read the board', ({ url }) => get(`${url}/board`)],
  ['read the schedule', ({ url }) => get(`${url}/schedule?from=2026-01-01&to=2026-02-01`)],
  ['list open sprints', ({ url }) => get(`${url}/sprints`)],
  ['list completed sprints', ({ url }) => get(`${url}/sprints/completed`)],
  ['follow a sprint', ({ url, sprints }) => get(`${url}/sprints/${sprints.active.id}/progress`)],
  ['read a report', ({ url, sprints }) => get(`${url}/sprints/${sprints.completed.id}/report`)],
  ['list saved views', ({ url }) => get(`${url}/views`)],
  [
    'save a personal view',
    ({ url }) => ({
      method: 'POST',
      url: `${url}/views`,
      payload: { name: 'Mine', isShared: false, view: 'list', search: {} },
    }),
  ],
  ['read a task', ({ taskUrl }) => get(taskUrl)],
  ['read history', ({ taskUrl }) => get(`${taskUrl}/activity`)],
  ['read comments', ({ taskUrl }) => get(`${taskUrl}/comments`)],
  [
    'write a comment',
    ({ taskUrl }) => ({
      method: 'POST',
      url: `${taskUrl}/comments`,
      payload: { body: '<p>Hi</p>' },
    }),
  ],
  [
    'react to a comment',
    ({ taskUrl, comment }) => ({
      method: 'PUT',
      url: `${taskUrl}/comments/${comment.id}/reactions/heart`,
    }),
  ],
  [
    'take back a reaction',
    ({ taskUrl, comment }) => ({
      method: 'DELETE',
      url: `${taskUrl}/comments/${comment.id}/reactions/heart`,
    }),
  ],
  ['watch a task', ({ taskUrl }) => ({ method: 'PUT', url: `${taskUrl}/watching` })],
  ['stop watching', ({ taskUrl }) => ({ method: 'DELETE', url: `${taskUrl}/watching` })],
];

/** Leads and contributors. */
export const editing: Endpoint[] = [
  [
    'create a task',
    ({ url }) => ({ method: 'POST', url: `${url}/tasks`, payload: { title: 'New' } }),
  ],
  [
    'change a task',
    (prepared) => ({
      method: 'PATCH',
      url: prepared.taskUrl,
      payload: { ...taskVersion(prepared), title: 'Changed' },
    }),
  ],
  [
    'move a task',
    (prepared) => ({
      method: 'POST',
      url: `${prepared.taskUrl}/move`,
      payload: { ...taskVersion(prepared), place: { before: prepared.other.key } },
    }),
  ],
  [
    'change many tasks',
    (prepared) => ({
      method: 'POST',
      url: '/api/tasks/bulk-update',
      payload: { ...inBulk(prepared), changes: { priority: 'high' } },
    }),
  ],
  [
    'delete tasks',
    (prepared) => ({
      method: 'POST',
      url: '/api/tasks/bulk-delete',
      payload: inBulk(prepared),
    }),
  ],
  [
    'restore tasks',
    ({ task }) => ({
      method: 'POST',
      url: '/api/tasks/bulk-restore',
      payload: { taskKeys: [task.key] },
    }),
  ],
  [
    'plan a task into a sprint',
    (prepared) => ({
      method: 'PATCH',
      url: prepared.taskUrl,
      payload: { ...taskVersion(prepared), sprintId: prepared.sprints.planned.id },
    }),
  ],
  ['read the trash', ({ url }) => get(`${url}/trash`)],
  [
    'share a view',
    ({ url }) => ({
      method: 'POST',
      url: `${url}/views`,
      payload: { name: 'Ours', isShared: true, view: 'board', search: { type: ['bug'] } },
    }),
  ],
  [
    'add to the checklist',
    ({ taskUrl }) => ({
      method: 'POST',
      url: `${taskUrl}/checklist`,
      payload: { text: 'Another' },
    }),
  ],
  [
    'tick the checklist',
    ({ taskUrl, task }) => ({
      method: 'PATCH',
      url: `${taskUrl}/checklist/${task.checklistItems[0]?.id ?? ''}`,
      payload: { isDone: true },
    }),
  ],
  [
    'remove from the checklist',
    ({ taskUrl, task }) => ({
      method: 'DELETE',
      url: `${taskUrl}/checklist/${task.checklistItems[0]?.id ?? ''}`,
    }),
  ],
  [
    'link tasks',
    ({ taskUrl, other }) => ({
      method: 'POST',
      url: `${taskUrl}/relations`,
      payload: { kind: 'relates_to', taskKey: other.key },
    }),
  ],
  [
    'unlink tasks',
    ({ taskUrl, task }) => ({
      method: 'DELETE',
      url: `${taskUrl}/relations/${task.relations[0]?.id ?? ''}`,
    }),
  ],
  [
    'attach a file',
    ({ taskUrl, file }) => ({ method: 'POST', url: `${taskUrl}/attachments`, payload: file }),
  ],
  ['remove a file', ({ attachmentUrl }) => ({ method: 'DELETE', url: attachmentUrl })],
];

/** Leads and Admins. */
export const managing: Endpoint[] = [
  [
    'change a project',
    (prepared) => ({
      method: 'PATCH',
      url: prepared.url,
      payload: { ...versionOf(prepared), name: 'Renamed' },
    }),
  ],
  ['delete a project', ({ url }) => ({ method: 'DELETE', url })],
  ['restore a project', ({ url }) => ({ method: 'POST', url: `${url}/restore` })],
  [
    'add a member',
    ({ url, otherPersonId }) => ({
      method: 'PUT',
      url: `${url}/members/${otherPersonId}`,
      payload: { role: 'viewer' },
    }),
  ],
  [
    'save the workflow',
    (prepared) => ({
      method: 'PUT',
      url: `${prepared.url}/workflow`,
      payload: { ...versionOf(prepared), statuses: prepared.project.statuses },
    }),
  ],
  [
    'create a sprint',
    ({ url }) => ({ method: 'POST', url: `${url}/sprints`, payload: sprintPlan }),
  ],
  [
    'change a sprint',
    ({ url, sprints }) => ({
      method: 'PATCH',
      url: `${url}/sprints/${sprints.planned.id}`,
      payload: { version: 1, sprint: sprintPlan },
    }),
  ],
  [
    'delete a sprint',
    ({ url, sprints }) => ({ method: 'DELETE', url: `${url}/sprints/${sprints.planned.id}` }),
  ],
  [
    'close a sprint',
    ({ url, sprints }) => ({
      method: 'POST',
      url: `${url}/sprints/${sprints.active.id}/close`,
      payload: { version: 2, moveUnfinishedTo: sprints.planned.id },
    }),
  ],
  ...['labels', 'components', 'milestones'].map((list): Endpoint => [
    `save ${list}`,
    (prepared) => ({
      method: 'PUT',
      url: `${prepared.url}/${list}`,
      payload: { ...versionOf(prepared), items: [] },
    }),
  ]),
];
