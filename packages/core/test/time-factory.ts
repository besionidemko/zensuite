/** A small company that records time: a manager, someone who reports to them, and a project. */
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, inject, vi } from 'vitest';
import type { FileStorage, LiveMessage, SetCell, TaskSummary } from '@zensuite/contracts';
import {
  projectMembers,
  timeSettings,
  users,
  type Database,
  type DatabaseConnection,
} from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  approveTimesheets,
  createProject,
  createTask,
  readOwnTimesheet,
  setCell,
  submitTimesheet,
  type ActorContext,
} from '../src/index.ts';
import { addPerson, contextOf } from './people-factory.ts';

const LONG_AGO = new Date('2025-01-01T00:00:00Z');
let companyCount = 0;

async function createCompany(database: Database) {
  const published: LiveMessage[] = [];
  const add = async (
    fullName: string,
    roles: Parameters<typeof contextOf>[2] = [],
    managerId?: string,
  ) => {
    const person = await addPerson(database, { fullName, roles, ...(managerId && { managerId }) });
    await database.update(users).set({ createdAt: LONG_AGO }).where(eq(users.id, person.id));
    return contextOf(database, person.id, roles, (message) => published.push(message));
  };
  const manager = await add('Mona Manager', ['manager']);
  const member = await add('Mel Member', [], manager.actor.userId);
  const key = `T${String((companyCount += 1))}X`;
  const project = await createProject(manager, {
    ...{ key, name: `Project ${key}`, description: '', color: 'blue' },
  });
  const memberId = member.actor.userId;
  await database
    .insert(projectMembers)
    .values({ projectId: project.id, userId: memberId, role: 'contributor' });
  const task = await createTask(manager, key, { title: 'Build it' });
  published.length = 0;
  return { add, manager, member, key, project, task, published };
}

export let connection: DatabaseConnection;
export let company: Awaited<ReturnType<typeof createCompany>>;

/** Moments are in UTC. In Tirana it is one hour later in winter. */
export const goTo = (moment: string) => vi.setSystemTime(new Date(moment));

/** A Wednesday in the middle of the week that starts on Monday, 2 March 2026. */
export const NOW = '2026-03-04T10:00:00Z';
export const WEEK = '2026-03-02';

export function prepareTimeTests() {
  beforeAll(async () => {
    connection = await createTestDatabase(inject('postgresUrl'));
  });
  afterAll(() => connection.close());
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    goTo(NOW);
    await connection.database.update(timeSettings).set({ fallbackApproverId: null });
    company = await createCompany(connection.database);
  });
  afterEach(() => {
    vi.useRealTimers();
  });
}

export const cellOf = (
  day: string,
  minutes: number,
  { projectKey, key: taskKey }: Pick<TaskSummary, 'projectKey' | 'key'> = company.task,
): SetCell => ({ ...{ projectKey, taskKey, day, minutes }, isBillable: true });

export const record = (day: string, minutes: number, by: ActorContext = company.member) =>
  setCell(by, cellOf(day, minutes));

/** Records a normal week and hands it in on Friday afternoon. */
export async function submitWeek(by: ActorContext = company.member, minutesPerDay = 480) {
  goTo('2026-03-06T16:00:00Z');
  for (const day of ['02', '03', '04', '05', '06']) {
    await record(`2026-03-${day}`, minutesPerDay, by);
  }
  const { version } = await readOwnTimesheet(by, WEEK);
  return submitTimesheet(by, { weekStart: WEEK, version });
}

export async function approveWeek() {
  const { id, version } = await submitWeek();
  await approveTimesheets(company.manager, { timesheets: [{ id: id ?? '', version }] });
}

export function createMemoryStorage() {
  const files = new Map<string, Uint8Array>();
  const notUsed = () => Promise.reject(new Error('Not used here.'));
  const storage: FileStorage = {
    createUpload: notUsed,
    describe: notUsed,
    save: (storageKey, content) => {
      files.set(storageKey, content);
      return Promise.resolve();
    },
    createDownload: (storageKey, { fileName }) =>
      Promise.resolve(`https://files.example/${storageKey}/${fileName}`),
    remove: (storageKey) => {
      files.delete(storageKey);
      return Promise.resolve();
    },
  };
  return { files, storage };
}
