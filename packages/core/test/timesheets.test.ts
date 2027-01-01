/** Tests a week from the first entry to a corrected, locked one. */
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { projectMembers, timeEntries, timeSettings, timesheets, users } from '@zensuite/db';
import {
  approveTimesheets,
  createTimeEntry,
  deleteTimeEntry,
  listApprovals,
  listNotifications,
  readOwnTimesheet,
  readTimesheet,
  rejectTimesheet,
  setCell,
  submitTimesheet,
  updateTimeEntry,
} from '../src/index.ts';
import {
  cellOf,
  company,
  connection,
  prepareTimeTests,
  record,
  submitWeek,
  WEEK,
} from './time-factory.ts';

prepareTimeTests();

const work = () => ({ projectKey: company.key, taskKey: company.task.key, note: '' });

describe('recording by hand', () => {
  it('adds, changes, moves and removes an entry', async () => {
    const { member } = company;
    const entry = { ...work(), day: '2026-03-04', minutes: 90, note: 'Review' };
    const { entries } = await createTimeEntry(member, entry);
    expect(entries).toMatchObject([{ minutes: 90, note: 'Review', isBillable: true }]);
    const id = entries[0]?.id ?? '';

    const changed = await updateTimeEntry(member, id, { minutes: 30, isBillable: false });
    expect(changed.entries).toMatchObject([{ minutes: 30, isBillable: false, note: 'Review' }]);
    const moved = await updateTimeEntry(member, id, { day: '2026-02-27' });
    expect(moved.entries).toEqual([]);
    expect((await readOwnTimesheet(member, '2026-02-27')).entries).toHaveLength(1);
    expect((await deleteTimeEntry(member, id)).entries).toEqual([]);
  });

  it('accepts neither the future nor more than 24 hours a day', async () => {
    const { member } = company;
    await expect(record('2026-03-05', 60)).rejects.toMatchObject({ code: 'future_time' });
    await record('2026-03-04', 1440);
    const more = { ...work(), day: '2026-03-04', minutes: 1 };
    await expect(createTimeEntry(member, more)).rejects.toMatchObject({ code: 'day_too_long' });
    expect((await readOwnTimesheet(member)).balance.recorded).toBe(1440);
  });

  it('holds the limit when two devices record at the same moment', async () => {
    const entry = { ...work(), day: '2026-03-04', minutes: 800 };
    const results = await Promise.allSettled([
      createTimeEntry(company.member, entry),
      createTimeEntry(company.member, entry),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('touches only the entries of the person', async () => {
    const { member, manager } = company;
    const { entries } = await record('2026-03-04', 60);
    const id = entries[0]?.id ?? '';
    for (const attempt of [
      () => updateTimeEntry(manager, id, { minutes: 5 }),
      () => deleteTimeEntry(manager, id),
    ]) {
      await expect(attempt()).rejects.toMatchObject({ code: 'not_found' });
    }
    expect((await readOwnTimesheet(member)).entries).toHaveLength(1);
  });

  it('lets a known row change after access to the project ended, but adds no new one', async () => {
    const { member, key } = company;
    await record('2026-03-03', 60);
    await connection.database
      .delete(projectMembers)
      .where(eq(projectMembers.userId, member.actor.userId));
    expect((await record('2026-03-03', 45)).balance.recorded).toBe(45);
    const wholeProject = { ...cellOf('2026-03-03', 30), projectKey: key, taskKey: null };
    await expect(setCell(member, wholeProject)).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('submitting and deciding', () => {
  it('locks a submitted week and reopens a rejected one', async () => {
    const { member, manager } = company;
    const { id, version, status } = await submitWeek();
    expect(status).toBe('submitted');
    await expect(record('2026-03-06', 1)).rejects.toMatchObject({ code: 'timesheet_locked' });

    const rejection = { version, comment: 'Friday was off' };
    await rejectTimesheet(manager, id ?? '', rejection);
    expect(await readOwnTimesheet(member, WEEK)).toMatchObject({
      ...{ status: 'rejected', comment: 'Friday was off' },
      decidedBy: { fullName: 'Mona Manager' },
    });
    const { version: latest } = await record('2026-03-06', 0);
    const again = await submitTimesheet(member, { weekStart: WEEK, version: latest });
    expect(again).toMatchObject({ status: 'submitted', comment: '', decidedBy: null });
    const { items } = await listNotifications(member, { limit: 10 });
    expect(items).toMatchObject([{ kind: 'timesheet_rejected', weekStart: WEEK, task: null }]);
  });

  it('refuses a stale page, a future week and a day that starts no week', async () => {
    const { member } = company;
    await record('2026-03-04', 60);
    const attempts = [
      [{ weekStart: WEEK, version: 1 }, 'stale_version'],
      [{ weekStart: '2026-03-09', version: 1 }, 'future_time'],
      [{ weekStart: '2026-03-03', version: 1 }, 'invalid_request'],
    ] as const;
    for (const [attempt, code] of attempts) {
      await expect(submitTimesheet(member, attempt)).rejects.toMatchObject({ code });
    }
  });

  it('approves many at once and skips what changed in the meantime', async () => {
    const { manager, member, add } = company;
    const second = await add('Sam Second', [], manager.actor.userId);
    const { id: memberWeek, version } = await submitWeek();
    const { projectId, taskId } = await onlyWork();
    const isFriday = { day: '2026-03-06', minutes: 60, isBillable: true };
    const [week] = await connection.database
      .insert(timesheets)
      .values({ userId: second.actor.userId, weekStart: WEEK })
      .returning();
    const userId = second.actor.userId;
    const timesheetId = week?.id ?? '';
    await connection.database
      .insert(timeEntries)
      .values({ projectId, taskId, userId, timesheetId, ...isFriday });
    const theirs = await submitTimesheet(second, { weekStart: WEEK, version: 1 });

    const waiting = await listApprovals(manager);
    // The week with missing hours needs a closer look, so it comes first.
    expect(waiting.timesheets.map(({ person }) => person.fullName)).toEqual([
      'Sam Second',
      'Mel Member',
    ]);
    const result = await approveTimesheets(manager, {
      timesheets: [
        { id: memberWeek ?? '', version },
        { id: theirs.id ?? '', version: theirs.version - 1 },
      ],
    });
    expect(result).toEqual({ approvedIds: [memberWeek], skippedIds: [theirs.id] });
    expect((await readOwnTimesheet(member, WEEK)).status).toBe('approved');
  });

  it('lets nobody decide about their own week, or about people who are not theirs', async () => {
    const { manager, add } = company;
    const { id, version } = await submitWeek();
    const chosen = { timesheets: [{ id: id ?? '', version }] };
    const others = [
      company.member,
      await add('Ada Admin', ['admin']),
      await add('Hana Human', ['hr']),
      await add('Otto Other', ['manager']),
    ];
    for (const person of others) {
      await expect(approveTimesheets(person, chosen)).rejects.toMatchObject({ code: 'not_found' });
    }
    await expect(readTimesheet(others[3] ?? manager, company.member.actor.userId, WEEK))
      .rejects //
      .toMatchObject({ code: 'not_found' });
    const seen = await readTimesheet(manager, company.member.actor.userId, WEEK);
    expect(seen.balance.recorded).toBe(2400);
  });
});

async function onlyWork() {
  const [entry] = await connection.database
    .select({ projectId: timeEntries.projectId, taskId: timeEntries.taskId })
    .from(timeEntries)
    .where(eq(timeEntries.userId, company.member.actor.userId));
  if (!entry) throw new Error('No time was recorded.');
  return entry;
}

describe('the fallback approver', () => {
  it('approves for people without a manager, but not for themselves', async () => {
    const { manager } = company;
    const fallback = await company.add('Finn Fallback', ['manager']);
    const submit = () => submitTimesheet(manager, { weekStart: WEEK, version: 1 });
    await expect(submit()).rejects.toMatchObject({ code: 'no_approver' });
    await connection.database
      .update(timeSettings)
      .set({ fallbackApproverId: fallback.actor.userId });
    await submit();
    expect((await listApprovals(fallback)).timesheets).toMatchObject([
      { person: { fullName: 'Mona Manager' } },
    ]);
    const own = submitTimesheet(fallback, { weekStart: WEEK, version: 1 });
    await expect(own).rejects.toMatchObject({ code: 'no_approver' });
  });

  it('steps in when the manager left', async () => {
    const fallback = await company.add('Finn Fallback', ['manager']);
    const { database } = connection;
    await database.update(timeSettings).set({ fallbackApproverId: fallback.actor.userId });
    const isManager = eq(users.id, company.manager.actor.userId);
    await database.update(users).set({ status: 'deactivated' }).where(isManager);
    expect((await readOwnTimesheet(company.member)).approver).toMatchObject({
      fullName: 'Finn Fallback',
    });
  });
});
