/** Tests the running timer: one per person, stopping, midnight, corrections of forgotten ones. */
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { runningTimers, timeEntries, users } from '@zensuite/db';
import {
  createTimeEntry,
  discardTimer,
  getTimer,
  readOwnTimesheet,
  startTimer,
  stopTimer,
  submitTimesheet,
  updateTimer,
} from '../src/index.ts';
import { company, connection, goTo, NOW, prepareTimeTests, WEEK } from './time-factory.ts';

prepareTimeTests();

const work = () => ({ projectKey: company.key, taskKey: company.task.key, note: '' });

describe('timer', () => {
  it('runs until it is stopped and leaves an entry with its times', async () => {
    const { member, task, published } = company;
    const { timer } = await startTimer(member, { ...work(), note: 'Pairing' });
    expect(timer).toMatchObject({ task: { key: task.key }, note: 'Pairing', isBillable: true });

    goTo('2026-03-04T11:30:00Z');
    const { timer: after, stopped } = await stopTimer(member, {});
    expect(after).toBeNull();
    expect(stopped).toMatchObject({ minutes: 90, task: { key: task.key } });
    const { entries } = await readOwnTimesheet(member);
    expect(entries).toMatchObject([
      {
        ...{ day: '2026-03-04', minutes: 90, note: 'Pairing' },
        startedAt: new Date(NOW).toISOString(),
        endedAt: '2026-03-04T11:30:00.000Z',
      },
    ]);
    expect(published).toContainEqual({
      audience: { userId: member.actor.userId },
      event: { type: 'time.changed' },
    });
  });

  it('stops the previous timer when another starts, and says so', async () => {
    const { member } = company;
    await startTimer(member, work());
    goTo('2026-03-04T10:20:00Z');
    const { timer, stopped } = await startTimer(member, { ...work(), taskKey: null });
    expect(stopped).toMatchObject({ minutes: 20, task: { title: 'Build it' } });
    expect(timer).toMatchObject({ task: null, project: { key: company.key } });
  });

  it('never runs twice for one person, even when two devices start it together', async () => {
    const { member } = company;
    await Promise.all([startTimer(member, work()), startTimer(member, work())]);
    const isOwn = eq(runningTimers.userId, member.actor.userId);
    expect(await connection.database.$count(runningTimers, isOwn)).toBe(1);
  });

  it('splits work over midnight, also into the next week', async () => {
    const { member } = company;
    goTo('2026-03-08T22:00:00Z');
    await startTimer(member, work());
    goTo('2026-03-08T23:45:00Z');
    expect((await stopTimer(member, {})).stopped?.minutes).toBe(105);
    const before = await readOwnTimesheet(member, WEEK);
    const after = await readOwnTimesheet(member, '2026-03-09');
    expect(before.entries).toMatchObject([{ day: '2026-03-08', minutes: 60 }]);
    expect(after.entries).toMatchObject([{ day: '2026-03-09', minutes: 45 }]);
  });

  it('follows the time zone of the person', async () => {
    const { member } = company;
    await connection.database
      .update(users)
      .set({ timeZone: 'America/New_York' })
      .where(eq(users.id, member.actor.userId));
    goTo('2026-03-05T03:00:00Z');
    await startTimer(member, work());
    goTo('2026-03-05T04:00:00Z');
    await stopTimer(member, {});
    const { entries } = await readOwnTimesheet(member, WEEK);
    expect(entries).toMatchObject([{ day: '2026-03-04', minutes: 60 }]);
  });

  it('can end at the time work really stopped, but not in the future or before it began', async () => {
    const { member } = company;
    await startTimer(member, work());
    goTo('2026-03-05T08:00:00Z');
    for (const endedAt of ['2026-03-05T09:00:00Z', '2026-03-04T09:00:00Z']) {
      await expect(stopTimer(member, { endedAt })).rejects.toMatchObject({
        code: 'invalid_request',
      });
    }
    const { stopped } = await stopTimer(member, { endedAt: '2026-03-04T16:00:00Z' });
    expect(stopped?.minutes).toBe(360);
  });

  it('changes and discards without recording time', async () => {
    const { member } = company;
    await startTimer(member, work());
    const { timer } = await updateTimer(member, { note: 'Review', isBillable: false });
    expect(timer).toMatchObject({ note: 'Review', isBillable: false });
    goTo('2026-03-04T12:00:00Z');
    expect(await discardTimer(member)).toMatchObject({ timer: null });
    expect((await readOwnTimesheet(member)).entries).toEqual([]);
    await expect(stopTimer(member, {})).rejects.toMatchObject({ code: 'not_found' });
    await expect(updateTimer(member, { note: '' })).rejects.toMatchObject({ code: 'not_found' });
  });

  it('keeps running when the day would become longer than 24 hours', async () => {
    const { member } = company;
    await createTimeEntry(member, { ...work(), day: '2026-03-04', minutes: 1400 });
    await startTimer(member, work());
    goTo('2026-03-04T12:00:00Z');
    await expect(stopTimer(member, {})).rejects.toMatchObject({ code: 'day_too_long' });
    expect((await getTimer(member)).timer).not.toBeNull();
  });

  it('must stop before its week is submitted, and cannot start in a locked week', async () => {
    const { member } = company;
    await startTimer(member, work());
    const { version } = await readOwnTimesheet(member);
    const submit = { weekStart: WEEK, version };
    await expect(submitTimesheet(member, submit)).rejects.toMatchObject({ code: 'timer_running' });
    await discardTimer(member);
    await submitTimesheet(member, submit);
    await expect(startTimer(member, work())).rejects.toMatchObject({ code: 'timesheet_locked' });
  });

  it('refuses work the person cannot see', async () => {
    const stranger = await company.add('Stan Stranger');
    await expect(startTimer(stranger, work())).rejects.toMatchObject({ code: 'not_found' });
  });

  it('has a last line of defence in the database against overlaps', async () => {
    const { member } = company;
    await startTimer(member, work());
    goTo('2026-03-04T11:00:00Z');
    await stopTimer(member, {});
    const isOwn = eq(timeEntries.userId, member.actor.userId);
    const [entry] = await connection.database.select().from(timeEntries).where(isOwn);
    if (!entry) throw new Error('The entry is missing.');
    const { id: _id, ...copy } = entry;
    await expect(connection.database.insert(timeEntries).values(copy)).rejects.toMatchObject({
      cause: { constraint: 'time_entries_timers_do_not_overlap' },
    });
  });
});
