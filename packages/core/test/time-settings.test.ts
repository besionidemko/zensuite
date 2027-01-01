/** Tests the company's rules for time, holiday calendars, working hours, reminders and the trash. */
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { auditEvents, notifications, tasks, timeEntries, timesheets } from '@zensuite/db';
import {
  createHolidayCalendar,
  deleteHolidayCalendar,
  getTimeSettings,
  listHolidayCalendars,
  listWorkSchedules,
  purgeTrash,
  readOwnTimesheet,
  requestCorrection,
  saveTimeSettings,
  saveWorkSchedule,
  sendTimeReminders,
  updateHolidayCalendar,
  type ActorContext,
} from '../src/index.ts';
import {
  approveWeek,
  cellOf,
  company,
  connection,
  createMemoryStorage,
  goTo,
  prepareTimeTests,
  record,
  submitWeek,
  WEEK,
} from './time-factory.ts';

prepareTimeTests();

const change = async (hr: ActorContext, values: object) => {
  const { fallbackApprover, canChangeWeekStart: _can, ...settings } = await getTimeSettings(hr);
  const fallbackApproverId = fallbackApprover?.id ?? null;
  return saveTimeSettings(hr, { ...settings, fallbackApproverId, ...values });
};

describe('settings', () => {
  it('belong to HR and Admins, and every change is audited', async () => {
    const hr = await company.add('Hana Human', ['hr']);
    await expect(getTimeSettings(company.manager)).rejects.toMatchObject({ code: 'forbidden' });
    const before = await getTimeSettings(hr);
    expect(before.weekStartsOn).toBe('monday');
    const saved = await change(hr, { isBillableByDefault: false });
    expect(saved).toMatchObject({ isBillableByDefault: false, version: before.version + 1 });
    const stale = change(hr, { version: before.version });
    await expect(stale).rejects.toMatchObject({ code: 'stale_version' });
    const isChange = eq(auditEvents.action, 'time_settings.changed');
    expect(await connection.database.$count(auditEvents, isChange)).toBeGreaterThan(0);
    await change(hr, { isBillableByDefault: true });
  });

  it('accept only a Manager as fallback, and keep the week once time is recorded', async () => {
    const hr = await company.add('Hana Human', ['hr']);
    const { userId } = company.member.actor;
    const wrongApprover = change(hr, { fallbackApproverId: userId });
    await expect(wrongApprover).rejects.toMatchObject({ code: 'invalid_request' });
    await record('2026-03-04', 60);
    expect((await getTimeSettings(hr)).canChangeWeekStart).toBe(false);
    const newWeek = change(hr, { weekStartsOn: 'sunday' });
    await expect(newWeek).rejects.toMatchObject({ code: 'week_start_in_use' });
  });
});

describe('holidays and working hours', () => {
  it('shape the week of the person they apply to', async () => {
    const hr = await company.add('Hana Human', ['hr']);
    const { member } = company;
    const day = { day: '2026-03-04', name: 'Spring day' };
    const name = `Calendar ${company.key}`;
    const calendar = await createHolidayCalendar(hr, { name, holidays: [day] });
    await expect(createHolidayCalendar(hr, { name, holidays: [] })).rejects.toMatchObject({
      code: 'invalid_request',
    });
    const schedule = {
      minutesByWeekday: [240, 240, 240, 0, 0, 0, 0],
      holidayCalendarId: calendar.id,
    };
    await saveWorkSchedule(hr, member.actor.userId, schedule);
    const search = 'Mel Member';
    const { items } = await listWorkSchedules(hr, { search, limit: 50 });
    expect(items.find(({ id }) => id === member.actor.userId)).toMatchObject(schedule);

    const week = await readOwnTimesheet(member);
    expect(week.days[2]).toEqual({
      day: '2026-03-04',
      expectedMinutes: 240,
      holiday: 'Spring day',
    });
    expect(week.balance).toMatchObject({ expected: 720, holidays: 240, missing: 480 });

    const { id, version } = calendar;
    const renamed = { version, name: `${name} 2`, holidays: [] };
    expect(await updateHolidayCalendar(hr, id, renamed)).toMatchObject({ version: version + 1 });
    await expect(updateHolidayCalendar(hr, id, renamed)).rejects.toMatchObject({
      code: 'stale_version',
    });
    expect((await readOwnTimesheet(member)).balance.holidays).toBe(0);
    await deleteHolidayCalendar(hr, id);
    expect((await listHolidayCalendars(hr)).map((item) => item.id)).not.toContain(id);
    expect((await readOwnTimesheet(member)).balance.expected).toBe(720);
  });
});

describe('reminders', () => {
  const remind = () => sendTimeReminders(connection.database, () => undefined);
  const kindsFor = async ({ actor }: ActorContext) =>
    (
      await connection.database
        .select({ kind: notifications.kind, weekStart: notifications.weekStart })
        .from(notifications)
        .where(eq(notifications.userId, actor.userId))
    ).filter(({ kind }) => kind === 'timesheet_due' || kind === 'approvals_waiting');

  it('come once, from nine in the morning of the last day to submit', async () => {
    const { member, manager } = company;
    goTo('2026-03-09T07:30:00Z');
    await remind();
    expect(await kindsFor(member)).toEqual([]);
    goTo('2026-03-09T08:30:00Z');
    await remind();
    await remind();
    expect(await kindsFor(member)).toEqual([{ kind: 'timesheet_due', weekStart: WEEK }]);
    // Nobody could approve the manager's own week.
    expect(await kindsFor(manager)).toEqual([]);
  });

  it('leave out people who submitted, and reach approvers on workdays only', async () => {
    const { member, manager } = company;
    await submitWeek();
    goTo('2026-03-07T09:00:00Z');
    await remind();
    expect(await kindsFor(manager)).toEqual([]);
    goTo('2026-03-09T09:00:00Z');
    await remind();
    await remind();
    expect(await kindsFor(manager)).toEqual([{ kind: 'approvals_waiting', weekStart: null }]);
    expect(await kindsFor(member)).toEqual([]);
  });

  it('also mention corrections', async () => {
    await approveWeek();
    const cells = [cellOf('2026-03-05', 10)];
    await requestCorrection(company.member, { weekStart: WEEK, reason: 'Wrong', cells });
    goTo('2026-03-09T09:00:00Z');
    await remind();
    expect(await kindsFor(company.manager)).toHaveLength(1);
  });
});

describe('the trash', () => {
  it('keeps tasks for good that time was recorded on', async () => {
    const { database } = connection;
    const { task } = company;
    await record('2026-03-04', 60);
    const isTask = eq(tasks.id, task.id);
    await database
      .update(tasks)
      .set({ deletedAt: new Date('2026-01-01') })
      .where(isTask);
    await purgeTrash(database, createMemoryStorage().storage);
    expect(await database.$count(tasks, isTask)).toBe(1);
    await database.delete(timeEntries).where(eq(timeEntries.taskId, task.id));
    await database.delete(timesheets).where(eq(timesheets.userId, company.member.actor.userId));
    await purgeTrash(database, createMemoryStorage().storage);
    expect(await database.$count(tasks, isTask)).toBe(0);
  });
});
