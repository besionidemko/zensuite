/** A project whose sprints run over days of the test’s choosing, with shortcuts to plan and close. */
import { afterAll, afterEach, beforeAll, beforeEach, inject, vi } from 'vitest';
import type { TaskSummary } from '@zensuite/contracts';
import type { DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  closeSprint,
  createSprint,
  getTask,
  listOpenSprints,
  startSprint,
  updateTask,
} from '../src/index.ts';
import { addProject } from './project-factory.ts';

/** Both are replaced by the hooks below, the team before every test. */
export let connection: DatabaseConnection;
export let team: Awaited<ReturnType<typeof addProject>>;

export const goTo = (day: string) => vi.setSystemTime(new Date(`${day}T10:00:00Z`));
export const plan = { goal: '', startDate: '2026-03-02', endDate: '2026-03-13' };

export const addSprint = async (name = 'Sprint 1', values = plan) =>
  (await createSprint(team.lead, team.key, { ...values, name })).id;
export const versionOf = async (sprintId: string) =>
  (await listOpenSprints(team.lead, team.key)).find(({ id }) => id === sprintId)?.version ?? 0;
export const start = async (sprintId: string, endDate = plan.endDate) =>
  startSprint(team.lead, team.key, sprintId, { version: await versionOf(sprintId), endDate });
export const close = async (sprintId: string, moveUnfinishedTo: string | null = null) =>
  closeSprint(team.lead, team.key, sprintId, {
    version: await versionOf(sprintId),
    moveUnfinishedTo,
  });
export const change = async (
  task: TaskSummary,
  changes: Omit<Parameters<typeof updateTask>[2], 'version'>,
) => {
  const { version } = await getTask(team.lead, task.key);
  return updateTask(team.contributor, task.key, { version, ...changes });
};
export const finish = (task: TaskSummary) => change(task, { statusId: team.statusId('done') });
export const openSprint = async (sprintId: string) => {
  const found = (await listOpenSprints(team.viewer, team.key)).find(({ id }) => id === sprintId);
  if (!found) throw new Error('The sprint is not open.');
  return found;
};

export function prepareSprintTests() {
  beforeAll(async () => {
    connection = await createTestDatabase(inject('postgresUrl'));
  });
  afterAll(() => connection.close());
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    goTo('2026-03-02');
    team = await addProject(connection.database);
  });
  afterEach(() => {
    vi.useRealTimers();
  });
}
