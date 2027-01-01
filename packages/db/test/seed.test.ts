/** Checks that sample data is complete and that seeding twice adds nothing. */
import { eq, isNull, sql } from 'drizzle-orm';
import { afterAll, beforeAll, expect, inject, it } from 'vitest';
import {
  projectMembers,
  sprintReports,
  sprints,
  tasks,
  timesheets,
  users,
  type DatabaseConnection,
} from '../src/index.ts';
import { sampleEmail, samplePeople, sampleProjects, seedDatabase } from '../src/seed/index.ts';
import { createTestDatabase } from '../src/testing/index.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});

afterAll(() => connection.close());

it('adds everyone once, with only the chief executive lacking a manager', async () => {
  const { weeks, ...added } = await seedDatabase(connection.database);
  expect(added).toEqual({ people: samplePeople.length, projects: sampleProjects.length });
  expect(weeks).toBeGreaterThan(0);
  expect(await seedDatabase(connection.database)).toEqual({ people: 0, projects: 0, weeks: 0 });

  const withoutManager = await connection.database
    .select({ fullName: users.fullName })
    .from(users)
    .where(isNull(users.managerId));
  expect(withoutManager).toEqual([{ fullName: 'Arta Hoxha' }]);
});

it('gives sprints a past that fits their tasks', async () => {
  const { database } = connection;
  const rows = await database.select().from(sprints).orderBy(sprints.startDate);
  expect(rows.map(({ status }) => status)).toEqual([
    ...['completed', 'completed', 'completed', 'active', 'planned'],
  ]);
  for (const { report } of await database.select().from(sprintReports)) {
    expect(report.committed.tasks + report.added.tasks).toBe(
      report.completed.tasks + report.unfinished.tasks,
    );
    expect(report.days.at(-1)).toEqual({
      day: report.endDate,
      scope: expect.objectContaining({ tasks: report.tasks.length }) as object,
      done: report.completed,
    });
  }
});

it('assigns work only to people in the project, with something due today', async () => {
  const { rows } = await connection.database.execute(sql`
    SELECT ${tasks.title} FROM ${tasks}
    LEFT JOIN ${projectMembers}
      ON ${projectMembers.projectId} = ${tasks.projectId}
      AND ${projectMembers.userId} = ${tasks.assigneeId}
      AND ${projectMembers.role} <> 'viewer'
    WHERE ${tasks.assigneeId} IS NOT NULL AND ${projectMembers.userId} IS NULL
  `);
  expect(rows).toEqual([]);
  const dueToday = eq(tasks.dueDate, new Date().toISOString().slice(0, 10));
  expect(await connection.database.$count(tasks, dueToday)).toBeGreaterThan(0);
});

it('records time in weeks of every state', async () => {
  const { database } = connection;
  const weeks = await database.select().from(timesheets);
  const statuses = new Set(weeks.map(({ status }) => status));
  expect([...statuses].sort()).toEqual(['approved', 'draft', 'rejected', 'submitted']);
});

it('builds plain email addresses from names with diacritics', () => {
  expect(sampleEmail('Çlirim Duka')).toBe('clirim.duka@zentech.example');
});
