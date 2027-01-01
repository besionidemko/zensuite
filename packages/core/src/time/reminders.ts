/** Reminds people to submit a week before its deadline, and approvers of what waits for them. */
import { and, eq, inArray, lt, sql } from 'drizzle-orm';
import {
  addDays,
  DAYS_PER_WEEK,
  dayIn,
  isWorkday,
  weekEndOf,
  weekStartOf,
  type LiveMessage,
} from '@zensuite/contracts';
import {
  sentReminders,
  timeEntries,
  timesheetCorrections,
  timesheets,
  users,
  type Database,
} from '@zensuite/db';
import { notifyAboutTime } from '../notifications/notify-about-time.ts';
import { approverIdColumn } from './approvers.ts';
import { availableMinutesOf } from './hours-balance.ts';
import { loadSchedules, type Schedules } from './schedules.ts';

const FIRST_HOUR = 9;
/** Reminders missed while the worker was down are still sent, but not weeks later. */
const LATEST_DAYS = 3;

type Publish = (message: LiveMessage) => void;
type Reminder = {
  kind: 'timesheet_due' | 'approvals_waiting';
  userId: string;
  day: string;
  weekStart?: string;
};

const hourIn = (timeZone: string, now: Date) =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric' }).format(now));

/** The same reminder is sent once, also when two workers run at the same moment. */
async function send(database: Database, publish: Publish, reminder: Reminder) {
  const { kind, userId, day, weekStart } = reminder;
  const messages: LiveMessage[] = [];
  const isSent = await database.transaction(async (transaction) => {
    const [added] = await transaction
      .insert(sentReminders)
      .values({ kind, userId, day })
      .onConflictDoNothing()
      .returning();
    if (!added) return false;
    await notifyAboutTime(transaction, (message) => messages.push(message), {
      ...{ kind, userId, ...(weekStart && { weekStart }) },
    });
    return true;
  });
  messages.forEach(publish);
  return isSent;
}

const loadPeople = (database: Database) =>
  database
    .select({
      id: users.id,
      timeZone: users.timeZone,
      createdAt: users.createdAt,
      approverId: approverIdColumn,
    })
    .from(users)
    .where(eq(users.status, 'active'));
type ActivePerson = Awaited<ReturnType<typeof loadPeople>>[number];

/** The week whose last day to submit is today or was just now, if there is one. */
function findDueWeek({ settings }: Schedules, today: string) {
  const thisWeek = weekStartOf(today, settings.weekStartsOn);
  return [thisWeek, addDays(thisWeek, -DAYS_PER_WEEK)].find((weekStart) => {
    const due = addDays(weekEndOf(weekStart), settings.submissionDueDays);
    return due <= today && today < addDays(due, LATEST_DAYS);
  });
}

async function hasOpenWeek(
  database: Database,
  { daysOf }: Schedules,
  person: ActivePerson,
  weekStart: string,
) {
  const [week] = await database
    .select({ id: timesheets.id, status: timesheets.status })
    .from(timesheets)
    .where(and(eq(timesheets.userId, person.id), eq(timesheets.weekStart, weekStart)));
  if (week?.status === 'submitted' || week?.status === 'approved') return false;
  const last = weekEndOf(weekStart);
  const wasThere = dayIn(person.timeZone, person.createdAt) <= last;
  if (wasThere && availableMinutesOf(daysOf(person.id, { first: weekStart, last })) > 0)
    return true;
  // Someone without working hours has nothing to submit, unless they recorded time.
  const isInWeek = eq(timeEntries.timesheetId, week?.id ?? sql`NULL`);
  return (await database.$count(timeEntries, isInWeek)) > 0;
}

/** Counts from the start of the day, so nobody is reminded of what just arrived. */
async function hasWaitingApprovals(database: Database, personIds: string[], now: Date) {
  const yesterday = new Date(now.getTime() - FIRST_HOUR * 60 * 60 * 1000);
  const weeks = await database.$count(
    timesheets,
    and(
      eq(timesheets.status, 'submitted'),
      lt(timesheets.submittedAt, yesterday),
      inArray(timesheets.userId, personIds),
    ),
  );
  if (weeks > 0) return true;
  const [correction] = await database
    .select({ id: timesheetCorrections.id })
    .from(timesheetCorrections)
    .innerJoin(timesheets, eq(timesheets.id, timesheetCorrections.timesheetId))
    .where(
      and(
        eq(timesheetCorrections.status, 'pending'),
        lt(timesheetCorrections.requestedAt, yesterday),
        inArray(timesheets.userId, personIds),
      ),
    )
    .limit(1);
  return correction !== undefined;
}

export async function sendTimeReminders(database: Database, publish: Publish, now = new Date()) {
  const people = await loadPeople(database);
  const personIds = people.map(({ id }) => id);
  const moment = now.toISOString().slice(0, 10);
  const period = {
    first: addDays(moment, -3 * DAYS_PER_WEEK),
    last: addDays(moment, DAYS_PER_WEEK),
  };
  const schedules = await loadSchedules(database, personIds, period);
  const approved = Map.groupBy(people, ({ approverId }) => approverId);

  async function remindOfWeek(person: ActivePerson, today: string) {
    // Nobody could approve it, so it cannot be submitted either.
    if (person.approverId === null) return false;
    const due = findDueWeek(schedules, today);
    if (!due || !(await hasOpenWeek(database, schedules, person, due))) return false;
    const { id: userId } = person;
    return send(database, publish, { kind: 'timesheet_due', userId, day: due, weekStart: due });
  }

  async function remindOfApprovals({ id: userId }: ActivePerson, today: string) {
    const reports = (approved.get(userId) ?? []).map(({ id }) => id);
    if (reports.length === 0 || !isWorkday(today)) return false;
    if (!(await hasWaitingApprovals(database, reports, now))) return false;
    return send(database, publish, { kind: 'approvals_waiting', userId, day: today });
  }

  let sent = 0;
  for (const person of people) {
    if (hourIn(person.timeZone, now) < FIRST_HOUR) continue;
    const today = dayIn(person.timeZone, now);
    if (await remindOfWeek(person, today)) sent += 1;
    if (await remindOfApprovals(person, today)) sent += 1;
  }
  return sent;
}
