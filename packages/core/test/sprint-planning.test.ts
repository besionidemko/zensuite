/** Plans and runs sprints: capacity, membership, one at a time, and what counts as added later. */
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
  holidayCalendars,
  holidays,
  projectMembers,
  sprintCommitments,
  tasks,
  timeSettings,
  workSchedules,
} from '@zensuite/db';
import {
  createSprint,
  deleteSprint,
  getProject,
  getTask,
  listActiveSprints,
  listActivity,
  listBoardTasks,
  moveToProject,
  updateSprint,
} from '../src/index.ts';
import { addProject } from './project-factory.ts';
import {
  addSprint,
  change,
  connection,
  finish,
  goTo,
  openSprint,
  start,
  team,
  versionOf,
  plan,
  prepareSprintTests,
} from './sprint-factory.ts';

prepareSprintTests();

describe('planning', () => {
  it('compares the working time of each person with their estimated tasks', async () => {
    const { database } = connection;
    const contributorId = team.contributor.actor.userId;
    const [calendar] = await database.insert(holidayCalendars).values({ name: 'Here' }).returning();
    const calendarId = calendar?.id ?? '';
    await database.insert(holidays).values({ calendarId, day: '2026-03-03', name: 'Off' });
    await database.update(timeSettings).set({ holidayCalendarId: calendarId });
    await database
      .insert(workSchedules)
      .values({ userId: contributorId, minutesByWeekday: [240, 240, 240, 240, 240, 0, 0] });
    const sprintId = await addSprint();
    await team.addTask('Estimated', {
      sprintId,
      assigneeId: contributorId,
      points: 3,
      estimateMinutes: 90,
    });
    await team.addTask('Not estimated', { sprintId, assigneeId: contributorId, points: 2 });
    await team.addTask('Nobody’s', { sprintId, estimateMinutes: 60 });
    await team.addTask('Cancelled', {
      ...{ sprintId, assigneeId: contributorId, points: 8, estimateMinutes: 600 },
      statusId: team.statusId('cancelled'),
    });

    const sprint = await openSprint(sprintId);
    expect(sprint.capacity).toEqual([
      {
        person: { id: contributorId, fullName: 'Cara Contributor' },
        availableMinutes: 9 * 240,
        planned: { points: 5, minutes: 90, tasks: 2 },
        unestimatedTasks: 1,
      },
      {
        person: { id: team.lead.actor.userId, fullName: 'Lena Lead' },
        availableMinutes: 9 * 480,
        planned: { points: 0, minutes: 0, tasks: 0 },
        unestimatedTasks: 0,
      },
    ]);
    expect(sprint.unassigned).toEqual({ points: 0, minutes: 60, tasks: 1 });
    expect(sprint.scope).toEqual({ points: 5, minutes: 150, tasks: 3 });
    expect(sprint.committed).toBeNull();
  });

  it('still shows the tasks of someone who left the project, without any time', async () => {
    const sprintId = await addSprint();
    const { userId } = team.contributor.actor;
    await team.addTask('Left behind', { sprintId, assigneeId: userId });
    await connection.database
      .delete(projectMembers)
      .where(and(eq(projectMembers.projectId, team.project.id), eq(projectMembers.userId, userId)));
    expect((await openSprint(sprintId)).capacity.at(-1)).toMatchObject({
      person: { id: userId },
      availableMinutes: 0,
      planned: { tasks: 1 },
    });
  });

  it('remembers in the history which sprint a task was in', async () => {
    const sprintId = await addSprint('Sprint 7');
    const task = await team.addTask('Planned');
    await change(task, { sprintId });
    const history = await listActivity(team.viewer, task.key, { limit: 10 });
    expect(history.items[0]).toMatchObject({ field: 'sprint', before: null, after: 'Sprint 7' });
  });

  it('refuses a sprint of another project', async () => {
    const other = await addProject(connection.database);
    const { id } = await createSprint(other.lead, other.key, { ...plan, name: 'Theirs' });
    const task = await team.addTask('Ours');
    await expect(change(task, { sprintId: id })).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      updateSprint(team.lead, team.key, id, { version: 1, sprint: { ...plan, name: 'Mine' } }),
    ).rejects.toMatchObject({ code: 'not_found' });
  });

  it('refuses to overwrite a colleague’s change', async () => {
    const sprintId = await addSprint();
    await updateSprint(team.lead, team.key, sprintId, {
      version: 1,
      sprint: { ...plan, name: 'Renamed' },
    });
    await expect(
      updateSprint(team.lead, team.key, sprintId, {
        version: 1,
        sprint: { ...plan, name: 'Late' },
      }),
    ).rejects.toMatchObject({ code: 'stale_version' });
    expect((await openSprint(sprintId)).name).toBe('Renamed');
  });

  it('returns the tasks of a deleted sprint to the backlog', async () => {
    const sprintId = await addSprint();
    const task = await team.addTask('Planned', { sprintId });
    await deleteSprint(team.lead, team.key, sprintId);
    expect((await getTask(team.lead, task.key)).sprintId).toBeNull();
    expect((await getProject(team.lead, team.key)).sprints).toEqual([]);
  });
});

describe('a running sprint', () => {
  it('starts today and allows only one at a time', async () => {
    goTo('2026-03-04');
    const first = await addSprint();
    const second = await addSprint('Sprint 2');
    await start(first);
    expect(await openSprint(first)).toMatchObject({ status: 'active', startDate: '2026-03-04' });
    await expect(start(second)).rejects.toMatchObject({ code: 'sprint_already_active' });
    await expect(deleteSprint(team.lead, team.key, first)).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });

  it('cannot start after its own end, last for years or change its start', async () => {
    const sprintId = await addSprint();
    for (const endDate of ['2026-03-01', '2027-03-02']) {
      await expect(start(sprintId, endDate)).rejects.toMatchObject({ code: 'invalid_request' });
    }
    await start(sprintId);
    await expect(
      updateSprint(team.lead, team.key, sprintId, {
        version: await versionOf(sprintId),
        sprint: { ...plan, name: 'Sprint 1', startDate: '2026-03-03' },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });

  it('flags only tasks that joined after the start', async () => {
    const sprintId = await addSprint();
    const planned = await team.addTask('Planned', { sprintId, points: 3 });
    await start(sprintId);
    const added = await team.addTask('Added', { sprintId, points: 5 });
    expect(added.wasAddedToSprint).toBe(true);

    await change(planned, { sprintId: null });
    expect((await change(planned, { sprintId })).wasAddedToSprint).toBe(false);
    expect(await openSprint(sprintId)).toMatchObject({
      committed: { points: 3, tasks: 1 },
      scope: { points: 8, tasks: 2 },
      addedTasks: 1,
    });
  });

  it('keeps finished tasks on its board however long it lasts', async () => {
    const sprintId = await addSprint();
    const task = await team.addTask('Early', { sprintId });
    await finish(task);
    await connection.database
      .update(tasks)
      .set({ finishedAt: new Date('2020-01-01T00:00:00Z') })
      .where(eq(tasks.id, task.id));
    expect((await listBoardTasks(team.viewer, team.key, {})).tasks).toEqual([]);
    const board = await listBoardTasks(team.viewer, team.key, { sprint: [sprintId] });
    expect(board.tasks.map(({ title }) => title)).toEqual(['Early']);
  });

  it('appears on the home page of its members only', async () => {
    const sprintId = await addSprint();
    await team.addTask('Work', { sprintId, points: 2 });
    await start(sprintId);
    expect(await listActiveSprints(team.viewer)).toMatchObject([
      { id: sprintId, projectKey: team.key, scope: { points: 2, tasks: 1 }, done: { tasks: 0 } },
    ]);
    expect(await listActiveSprints(team.stranger)).toEqual([]);
  });
});

it('lets a task that moves to another project leave its sprint', async () => {
  const other = await addProject(connection.database);
  await connection.database.insert(projectMembers).values({
    projectId: other.project.id,
    userId: team.lead.actor.userId,
    role: 'contributor',
  });
  const sprintId = await addSprint();
  const task = await team.addTask('Moving', { sprintId });
  await start(sprintId);
  const moved = await moveToProject(team.lead, task.key, {
    version: task.version,
    projectKey: other.key,
  });
  expect(moved).toMatchObject({ sprintId: null, wasAddedToSprint: false });
  expect(await openSprint(sprintId)).toMatchObject({
    committed: { tasks: 1 },
    scope: { tasks: 0 },
  });
  expect(
    await connection.database.$count(sprintCommitments, eq(sprintCommitments.sprintId, sprintId)),
  ).toBe(1);
});
