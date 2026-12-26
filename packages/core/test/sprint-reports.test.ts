/** Follows a sprint over several days until its report, and checks that nothing changes it later. */
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import type { TaskSummary } from '@zensuite/contracts';
import { projects, sprintDailySnapshots, sprintReports, sprints, tasks } from '@zensuite/db';
import {
  closeSprint,
  getProject,
  getSprintProgress,
  getSprintReport,
  getTask,
  listCompletedSprints,
  restoreTask,
  saveWorkflow,
  takeSprintSnapshots,
  trashTask,
  updateSprint,
  updateTask,
} from '../src/index.ts';
import {
  addSprint,
  change,
  close,
  connection,
  finish,
  goTo,
  openSprint,
  start,
  team,
  plan,
  prepareSprintTests,
} from './sprint-factory.ts';

prepareSprintTests();

describe('from the first day to the report', () => {
  /** Ten points committed, two added, one task removed, one cancelled, one left unfinished. */
  async function runSprint() {
    const sprintId = await addSprint();
    const nextId = await addSprint('Sprint 2');
    const add = (title: string, points: number) =>
      team.addTask(title, { sprintId, points, estimateMinutes: points * 60 });
    const done = await add('Done', 3);
    const unfinished = await add('Unfinished', 4);
    const removed = await add('Removed', 2);
    const cancelled = await add('Cancelled', 1);
    await start(sprintId);

    goTo('2026-03-03');
    await finish(done);
    await takeSprintSnapshots(connection.database);
    goTo('2026-03-04');
    const added = await add('Added', 2);
    await change(removed, { sprintId: null });
    await takeSprintSnapshots(connection.database);
    goTo('2026-03-06');
    await change(cancelled, { statusId: team.statusId('cancelled') });
    await finish(added);
    return { sprintId, nextId, done, unfinished, added };
  }

  const amount = (points: number, taskCount: number) => ({
    points,
    minutes: points * 60,
    tasks: taskCount,
  });
  const expectedDays = [
    { day: '2026-03-02', scope: amount(10, 4), done: amount(0, 0) },
    { day: '2026-03-03', scope: amount(10, 4), done: amount(3, 1) },
    { day: '2026-03-04', scope: amount(10, 4), done: amount(3, 1) },
    { day: '2026-03-06', scope: amount(9, 3), done: amount(5, 2) },
  ];

  it('records each day as it was, with today up to date', async () => {
    const { sprintId } = await runSprint();
    expect(await getSprintProgress(team.viewer, team.key, sprintId)).toEqual({
      startDate: '2026-03-02',
      endDate: '2026-03-13',
      committed: amount(10, 4),
      days: expectedDays,
    });
  });

  it('writes a report and moves unfinished tasks to the next sprint', async () => {
    const { sprintId, nextId, done, unfinished } = await runSprint();
    team.published.length = 0;
    await close(sprintId, nextId);

    const report = await getSprintReport(team.viewer, team.key, sprintId);
    expect(report).toMatchObject({
      name: 'Sprint 1',
      completedOn: '2026-03-06',
      committed: amount(10, 4),
      added: amount(2, 1),
      removed: amount(3, 2),
      completed: amount(5, 2),
      unfinished: amount(4, 1),
      movedTo: 'Sprint 2',
      days: expectedDays,
    });
    const outcomes = report.tasks.map(({ title, outcome, wasAdded }) => [title, outcome, wasAdded]);
    expect(outcomes.sort()).toEqual([
      ['Added', 'completed', true],
      ['Cancelled', 'cancelled', false],
      ['Done', 'completed', false],
      ['Removed', 'removed', false],
      ['Unfinished', 'unfinished', false],
    ]);
    expect((await getTask(team.lead, unfinished.key)).sprintId).toBe(nextId);
    expect((await getTask(team.lead, done.key)).sprintId).toBe(sprintId);
    expect(team.published).toMatchObject([
      { event: { type: 'task.saved' } },
      { event: { type: 'project.changed', projectKey: team.key } },
    ]);
    expect(await listCompletedSprints(team.viewer, team.key)).toMatchObject([
      { id: sprintId, committed: amount(10, 4), completed: amount(5, 2) },
    ]);
  });

  it('leaves the report and the days alone, whatever happens later', async () => {
    const { sprintId, done, added } = await runSprint();
    await close(sprintId);
    const before = await getSprintReport(team.viewer, team.key, sprintId);

    goTo('2026-03-20');
    await change(done, { title: 'Renamed', points: 100 });
    await change(added, { statusId: team.statusId('to_do') });
    await takeSprintSnapshots(connection.database);
    await connection.database.delete(tasks).where(eq(tasks.id, done.id));

    expect(await getSprintReport(team.viewer, team.key, sprintId)).toEqual(before);
    const snapshots = eq(sprintDailySnapshots.sprintId, sprintId);
    expect(await connection.database.$count(sprintDailySnapshots, snapshots)).toBe(4);
    await expect(
      connection.database
        .update(sprintReports)
        .set({ createdAt: new Date() })
        .where(eq(sprintReports.sprintId, sprintId)),
    ).rejects.toThrow();
    await expect(
      connection.database.delete(sprintReports).where(eq(sprintReports.sprintId, sprintId)),
    ).rejects.toThrow();
  });

  it('keeps the commitment when a committed task is deleted for good', async () => {
    const { sprintId, unfinished } = await runSprint();
    await connection.database.delete(tasks).where(eq(tasks.id, unfinished.id));
    await close(sprintId);
    expect(await getSprintReport(team.viewer, team.key, sprintId)).toMatchObject({
      committed: amount(10, 4),
      unfinished: amount(0, 0),
      removed: amount(7, 3),
    });
  });

  it('goes together with its project', async () => {
    const { sprintId } = await runSprint();
    await close(sprintId);
    await connection.database.delete(projects).where(eq(projects.id, team.project.id));
    expect(await connection.database.$count(sprints, eq(sprints.id, sprintId))).toBe(0);
  });
});

describe('a completed sprint', () => {
  let sprintId: string;
  let finished: TaskSummary;

  beforeEach(async () => {
    sprintId = await addSprint();
    finished = await team.addTask('Finished', { sprintId });
    await finish(finished);
  });
  const closeIt = async () => {
    await start(sprintId);
    await close(sprintId);
  };

  it('takes no more tasks and no more changes', async () => {
    await closeIt();
    const task = await team.addTask('Late');
    await expect(change(task, { sprintId })).rejects.toMatchObject({ code: 'sprint_completed' });
    await expect(
      updateSprint(team.lead, team.key, sprintId, { version: 3, sprint: { ...plan, name: 'New' } }),
    ).rejects.toMatchObject({ code: 'sprint_completed' });
    await expect(close(sprintId)).rejects.toMatchObject({ code: 'sprint_completed' });
    await expect(getSprintProgress(team.lead, team.key, sprintId)).rejects.toMatchObject({
      code: 'not_found',
    });
  });

  it('lets a reopened task return to the backlog', async () => {
    await closeIt();
    expect((await change(finished, { title: 'Still in it' })).sprintId).toBe(sprintId);
    const reopened = await change(finished, { statusId: team.statusId('in_progress') });
    expect(reopened.sprintId).toBeNull();
  });

  it('lets go of tasks that a workflow change opens again', async () => {
    await closeIt();
    const project = await getProject(team.lead, team.key);
    const statuses = project.statuses.map((status) =>
      status.id === team.statusId('done') ? { ...status, category: 'in_review' as const } : status,
    );
    statuses.push({
      ...statuses[0],
      id: undefined,
      name: 'Really done',
      category: 'done',
    } as never);
    await saveWorkflow(team.lead, team.key, {
      version: project.version,
      statuses,
      replacements: {},
    });
    expect((await getTask(team.lead, finished.key)).sprintId).toBeNull();
  });

  it('does not hold on to unfinished tasks in the trash', async () => {
    const task = await team.addTask('Thrown away', { sprintId });
    await start(sprintId);
    await trashTask(team.lead, task.key, task.version);
    await close(sprintId);
    expect((await restoreTask(team.lead, task.key)).sprintId).toBeNull();
  });
});

it('closes while colleagues are changing its tasks', async () => {
  const sprintId = await addSprint();
  const list = await Promise.all(
    Array.from({ length: 8 }, (_, index) => team.addTask(`Task ${String(index)}`, { sprintId })),
  );
  const outside = await Promise.all(
    Array.from({ length: 8 }, (_, index) => team.addTask(`Outside ${String(index)}`)),
  );
  await start(sprintId);
  const { version } = await openSprint(sprintId);
  const results = await Promise.allSettled([
    ...list.map((task) =>
      updateTask(team.contributor, task.key, { version: task.version, points: 1 }),
    ),
    ...outside.map((task) =>
      updateTask(team.contributor, task.key, { version: task.version, sprintId }),
    ),
    closeSprint(team.lead, team.key, sprintId, { version, moveUnfinishedTo: null }),
  ]);
  for (const result of results) {
    if (result.status === 'fulfilled') continue;
    expect(['stale_version', 'sprint_completed']).toContain(
      (result.reason as { code: string }).code,
    );
  }
  expect(results.at(-1)?.status).toBe('fulfilled');
  expect(await connection.database.$count(tasks, eq(tasks.sprintId, sprintId))).toBe(0);
});
