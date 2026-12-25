/** Gives each test a project of its own, so tests can change tasks at the same time. */
import { randomInt } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import type {
  Page as ListPage,
  PersonReference,
  ProjectDetail,
  ProjectRole,
  TaskSummary,
} from '@zensuite/contracts';
import { people } from './people.ts';

const FIRST_NUMBER = 100_000;
const PAST_LAST_NUMBER = 1_000_000;

async function send<Answer>(page: Page, method: string, path: string, data?: object) {
  const origin = new URL(page.url()).origin;
  const answer = await page.request.fetch(`/api${path}`, { method, data, headers: { origin } });
  expect(answer.ok(), `${method} ${path} answered ${String(answer.status())}`).toBe(true);
  return (await answer.json()) as Answer;
}

async function personId(page: Page, fullName: string) {
  const found = await send<ListPage<PersonReference>>(
    page,
    'GET',
    `/people?search=${encodeURIComponent(fullName)}`,
  );
  return found.items[0]?.id ?? '';
}

type TestProjectOptions = { roles?: Partial<Record<keyof typeof people, ProjectRole>> };

/** The new project belongs to the person signed in on the page. */
export async function createTestProject(
  page: Page,
  titles: readonly string[] = [],
  { roles = {} }: TestProjectOptions = {},
) {
  await page.goto('/projects');
  const key = `T${String(randomInt(FIRST_NUMBER, PAST_LAST_NUMBER))}`;
  const project = await send<ProjectDetail>(page, 'POST', '/projects', {
    key,
    name: `Test project ${key}`,
  });
  for (const [person, role] of Object.entries(roles)) {
    const id = await personId(page, people[person as keyof typeof people]);
    await send(page, 'PUT', `/projects/${key}/members/${id}`, { role });
  }
  const tasks: TaskSummary[] = [];
  // New tasks go to the top, so the last title is created first.
  for (const title of titles.toReversed()) {
    tasks.unshift(await send<TaskSummary>(page, 'POST', `/projects/${key}/tasks`, { title }));
  }
  return { ...project, tasks, taskKeys: tasks.map((task) => task.key) };
}

export const column = (page: Page, name: string) => page.getByRole('list', { name, exact: true });

/** Titles of the tasks in a column, in the order they are shown. */
export const titlesIn = (page: Page, name: string) => column(page, name).getByRole('link');

/** Short messages at the edge of the screen, which also hold the way to undo. */
export const messages = (page: Page) => page.getByRole('region', { name: /^Notifications/ });
