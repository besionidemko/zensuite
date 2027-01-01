/** Holds a person's week while it changes, and guards the rules every change must keep. */
import { and, eq, sql } from 'drizzle-orm';
import {
  dayIn,
  MAXIMUM_MINUTES_PER_DAY,
  weekStartOf,
  type TimesheetStatus,
} from '@zensuite/contracts';
import { timeEntries, timesheets, users, type Database } from '@zensuite/db';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { loadTimeSettings, type TimeSettingsRow } from './schedules.ts';

export type WeekRow = typeof timesheets.$inferSelect;

export type OwnTimeScope = {
  transaction: Database;
  announce: Announce;
  settings: TimeSettingsRow;
  userId: string;
  timeZone: string;
  now: Date;
  today: string;
};

const lockedStatuses: readonly TimesheetStatus[] = ['submitted', 'approved'];

/** Reads through the transaction, so permission is decided on the state being changed. */
export const within = (context: ActorContext, transaction: Database): ActorContext => ({
  ...context,
  database: transaction,
});

/** One change after the other for each person, whatever device it comes from. */
export function changeOwnTime<Result>(
  context: ActorContext,
  apply: (scope: OwnTimeScope) => Promise<Result>,
): Promise<Result> {
  const { userId } = context.actor;
  return commitAndPublish(context, async (transaction, announce) => {
    const [person] = await transaction
      .select({ timeZone: users.timeZone })
      .from(users)
      .where(eq(users.id, userId))
      .for('no key update');
    if (!person) throw new DomainError('unauthenticated', 'Sign in to continue.');
    const { timeZone } = person;
    const settings = await loadTimeSettings(transaction);
    const now = new Date();
    const today = dayIn(timeZone, now);
    const result = await apply({
      ...{ transaction, announce, settings, userId, timeZone, now, today },
    });
    announce({ audience: { userId }, event: { type: 'time.changed' } });
    return result;
  });
}

export async function lockWeek(transaction: Database, userId: string, weekStart: string) {
  await transaction.insert(timesheets).values({ userId, weekStart }).onConflictDoNothing();
  const [week] = await transaction
    .select()
    .from(timesheets)
    .where(and(eq(timesheets.userId, userId), eq(timesheets.weekStart, weekStart)))
    .for('update');
  if (!week) throw new Error('The week was not created.');
  return week;
}

export const timesheetLocked = () =>
  new DomainError(
    'timesheet_locked',
    'This week is submitted or approved. Ask for a correction to change it.',
  );

export const futureTime = () =>
  new DomainError('future_time', 'Time can be recorded only for today and earlier days.');

export const isLocked = ({ status }: { status: TimesheetStatus }) =>
  lockedStatuses.includes(status);

/** Finds the week of a day and makes sure that it may still change. */
export async function openWeekForChange(scope: OwnTimeScope, day: string) {
  if (day > scope.today) throw futureTime();
  const weekStart = weekStartOf(day, scope.settings.weekStartsOn);
  const week = await lockWeek(scope.transaction, scope.userId, weekStart);
  if (isLocked(week)) throw timesheetLocked();
  return week;
}

/** The new version makes a page that still shows the old week notice when it is submitted. */
export async function markWeekChanged(transaction: Database, { id }: WeekRow) {
  await transaction
    .update(timesheets)
    .set({ version: sql`${timesheets.version} + 1` })
    .where(eq(timesheets.id, id));
}

/** Call it after a change. The locked week keeps other changes to the day out. */
export async function requireDayWithinLimit(transaction: Database, userId: string, day: string) {
  const [total] = await transaction
    .select({ minutes: sql<number>`COALESCE(sum(${timeEntries.minutes}), 0)::int` })
    .from(timeEntries)
    .where(and(eq(timeEntries.userId, userId), eq(timeEntries.day, day)));
  if ((total?.minutes ?? 0) > MAXIMUM_MINUTES_PER_DAY) {
    throw new DomainError('day_too_long', 'A day cannot hold more than 24 hours.');
  }
}
