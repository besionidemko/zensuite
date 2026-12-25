/** Task lists: filters, sorting and grouping across pages, board, schedule and visibility. */
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import {
  taskGroupings,
  taskListQuerySchema,
  taskSorts,
  type TaskGrouping,
  type TaskSort,
} from '@zensuite/contracts';
import type { DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  listBoardTasks,
  listProjectTasks,
  listScheduledTasks,
  listTasks,
  saveLabels,
} from '../src/index.ts';
import { addProject } from './project-factory.ts';

let connection: DatabaseConnection;
let sample: Awaited<ReturnType<typeof addSampleTasks>>;

async function addSampleTasks() {
  const project = await addProject(connection.database);
  const { addTask, contributor, lead, statusId } = project;
  const { labels } = await saveLabels(lead, project.key, {
    version: project.project.version,
    items: [{ name: 'Urgent fix', color: 'red' }],
  });
  const assigneeId = contributor.actor.userId;
  const labelIds = labels.map((label) => label.id);

  await addTask('Çelësi i derës', { priority: 'low', dueDate: '2026-03-10', assigneeId });
  await addTask('Login page', { type: 'bug', priority: 'urgent', labelIds, points: 3 });
  await addTask('Database backup', { dueDate: '2026-03-05', startDate: '2026-03-01', points: 8 });
  await addTask('Release notes', { statusId: statusId('done'), priority: 'high', assigneeId });
  return { ...project, assigneeId, labelIds };
}

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
  sample = await addSampleTasks();
});
afterAll(() => connection.close());

async function titlesFor(query: Record<string, string | number>) {
  const page = await listProjectTasks(sample.lead, sample.key, taskListQuerySchema.parse(query));
  return page.items.map((task) => task.title).sort();
}

describe('filters', () => {
  it.each<[string, () => Record<string, string | number>, string[]]>([
    ['a priority', () => ({ priority: 'urgent,high' }), ['Login page', 'Release notes']],
    ['a type', () => ({ type: 'bug' }), ['Login page']],
    ['a category', () => ({ category: 'done' }), ['Release notes']],
    ['an assignee', () => ({ assignee: sample.assigneeId, category: 'to_do' }), ['Çelësi i derës']],
    ['nobody', () => ({ assignee: 'none' }), ['Database backup', 'Login page']],
    ['a label', () => ({ label: sample.labelIds.join(',') }), ['Login page']],
    ['a due date', () => ({ dueFrom: '2026-03-06', dueTo: '2026-03-31' }), ['Çelësi i derës']],
    ['points', () => ({ pointsMin: 5 }), ['Database backup']],
    ['text without its accents', () => ({ search: 'celesi' }), ['Çelësi i derës']],
    ['part of a word', () => ({ search: 'ckup' }), ['Database backup']],
    ['a key', () => ({ search: `${sample.key.toLowerCase()}-2` }), ['Login page']],
  ])('finds tasks by %s', async (_name, query, titles) => {
    expect(await titlesFor(query())).toEqual(titles);
  });

  it('treats search symbols as ordinary text', async () => {
    expect(await titlesFor({ search: "%_'\\ & | !" })).toEqual([]);
  });
});

describe('order', () => {
  const combinations = taskSorts.flatMap((sort) =>
    taskGroupings.map((groupBy): [TaskSort, TaskGrouping] => [sort, groupBy]),
  );

  it.each(combinations)('continues by %s, grouped by %s, without gaps', async (sort, groupBy) => {
    const readPages = async (limit: number) => {
      const keys: string[] = [];
      let cursor: string | undefined;
      do {
        const query = taskListQuerySchema.parse({ sort, groupBy, limit, cursor });
        const page = await listProjectTasks(sample.lead, sample.key, query);
        keys.push(...page.items.map((task) => task.key));
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return keys;
    };
    const everything = await readPages(50);
    expect(everything).toHaveLength(4);
    expect(await readPages(1)).toEqual(everything);
  });

  it('puts the most urgent first and tasks without a date last', async () => {
    const titles = async (sort: TaskSort) =>
      (
        await listProjectTasks(sample.lead, sample.key, taskListQuerySchema.parse({ sort }))
      ).items.map((task) => task.title);
    expect((await titles('priority'))[0]).toBe('Login page');
    expect((await titles('due')).slice(0, 2)).toEqual(['Database backup', 'Çelësi i derës']);
  });

  it('refuses a cursor somebody made up', async () => {
    const query = taskListQuerySchema.parse({ cursor: 'nonsense' });
    await expect(listProjectTasks(sample.lead, sample.key, query)).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });
});

describe('visibility', () => {
  it('lists assigned tasks across projects, but only from projects the person is in', async () => {
    const query = taskListQuerySchema.parse({ assignee: 'me' });
    expect((await listTasks(sample.contributor, query)).items).toHaveLength(2);
    expect((await listTasks(sample.stranger, taskListQuerySchema.parse({}))).items).toEqual([]);
  });
});

describe('collections', () => {
  it('gives the board every current task at once', async () => {
    const board = await listBoardTasks(sample.viewer, sample.key, {});
    expect(board.tasks).toHaveLength(4);
    expect(board.isTruncated).toBe(false);
  });

  it('finds tasks whose days touch the range, however they are dated', async () => {
    const titlesBetween = async (from: string, to: string) =>
      (await listScheduledTasks(sample.viewer, sample.key, { from, to })).tasks.map(
        (task) => task.title,
      );
    expect(await titlesBetween('2026-03-02', '2026-03-03')).toEqual(['Database backup']);
    expect(await titlesBetween('2026-03-10', '2026-03-10')).toEqual(['Çelësi i derës']);
    expect(await titlesBetween('2026-04-01', '2026-04-30')).toEqual([]);
  });
});
