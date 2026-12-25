/** Search: exact keys first, unfinished and misspelled words, and nothing the person may not see. */
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import type { DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import { addComment, searchEverything } from '../src/index.ts';
import { addProject } from './project-factory.ts';

let connection: DatabaseConnection;
let project: Awaited<ReturnType<typeof addProject>>;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
  project = await addProject(connection.database, 'PAY');
  const { addTask, lead } = project;
  await addTask('Payment by card fails');
  const report = await addTask('Monthly report', { description: '<p>Includes invoices</p>' });
  await addTask('PAY-1 follow-up');
  await addComment(lead, report.key, '<p>The accountant asked for quarterly totals.</p>');
});
afterAll(() => connection.close());

const taskKeys = async (text: string) =>
  (await searchEverything(project.lead, text)).tasks.map((task) => task.key);

describe('search', () => {
  it('puts the task with exactly this key first', async () => {
    expect((await taskKeys('pay-1'))[0]).toBe('PAY-1');
  });

  it.each([
    ['an unfinished word', 'paym', 'PAY-1'],
    ['two swapped letters', 'paymnet', 'PAY-1'],
    ['a wrong letter', 'monthlz', 'PAY-2'],
    ['a misspelled word next to a correct one', 'monthlz report', 'PAY-2'],
    ['a word from the description', 'invoices', 'PAY-2'],
  ])('finds %s', async (_name, text, key) => {
    expect(await taskKeys(text)).toContain(key);
  });

  it('finds comments, projects and people', async () => {
    const byComment = await searchEverything(project.lead, 'accountant');
    expect(byComment.comments).toMatchObject([{ taskKey: 'PAY-2' }]);
    expect(byComment.comments[0]?.excerpt).toContain('accountant');
    expect((await searchEverything(project.lead, 'pay')).projects).toMatchObject([{ key: 'PAY' }]);
    expect((await searchEverything(project.lead, 'contribtuor')).people).toMatchObject([
      { fullName: 'Cara Contributor' },
    ]);
  });

  it('shows strangers no trace of tasks, comments or projects', async () => {
    for (const text of ['pay-1', 'payment', 'accountant', 'project']) {
      expect(await searchEverything(project.stranger, text)).toMatchObject({
        tasks: [],
        comments: [],
        projects: [],
      });
    }
  });

  it('accepts text made only of symbols', async () => {
    expect((await searchEverything(project.lead, "&|!:*'")).tasks).toEqual([]);
  });
});
