/** Gives the sample people a month of recorded time, with weeks in every state. */
import { eq, sql } from 'drizzle-orm';
import {
  addDays,
  DAYS_PER_WEEK,
  daysFrom,
  isWorkday,
  weekStartOf,
  type TimesheetStatus,
} from '@zensuite/contracts';
import type { Database } from '../client.ts';
import {
  holidayCalendars,
  holidays,
  projectMembers,
  tasks,
  timeEntries,
  timeSettings,
  timesheets,
  users,
} from '../schema/index.ts';
import { dayInDays, momentInDays } from './sample-days.ts';
import { findIdByEmail, sampleEmail } from './sample-people.ts';

const PAST_WEEKS = 4;

/** Approves for the chief executive, who reports to nobody. */
const FALLBACK_APPROVER = 'Elira Dervishi';

/** The holidays with a fixed date. Feasts that move each year are announced by the government. */
const fixedHolidays: [monthAndDay: string, name: string][] = [
  ['01-01', 'New Year’s Day'],
  ['01-02', 'New Year’s Holiday'],
  ['03-14', 'Summer Day'],
  ['03-22', 'Nevruz'],
  ['05-01', 'International Workers’ Day'],
  ['09-05', 'Saint Teresa Day'],
  ['11-28', 'Independence Day'],
  ['11-29', 'Liberation Day'],
  ['12-08', 'National Youth Day'],
  ['12-25', 'Christmas Day'],
];

/** Last week waits for approval, except for people whose week tells another story. */
const lastWeekOf: Record<string, { status: TimesheetStatus; extraMinutes?: number }> = {
  'Luan Meta': { status: 'rejected' },
  'Gent Bajrami': { status: 'submitted', extraMinutes: 90 },
  'Vesa Morina': { status: 'submitted', extraMinutes: -60 },
  'Ermal Toska': { status: 'draft' },
};

const notes = ['', 'Pair programming', '', 'Review and fixes', '', '', 'Call with the client'];

async function addCompanyRules(database: Database) {
  const [calendar] = await database
    .insert(holidayCalendars)
    .values({ name: 'Albania' })
    .onConflictDoNothing()
    .returning();
  if (calendar) {
    const year = new Date().getUTCFullYear();
    const days = [year - 1, year, year + 1].flatMap((each) =>
      fixedHolidays.map(([monthAndDay, name]) => ({
        ...{ calendarId: calendar.id, name },
        day: `${String(each)}-${monthAndDay}`,
      })),
    );
    await database.insert(holidays).values(days);
  }
  const fallbackApproverId = await findIdByEmail(database, sampleEmail(FALLBACK_APPROVER));
  await database.update(timeSettings).set({
    ...(calendar && { holidayCalendarId: calendar.id }),
    fallbackApproverId: fallbackApproverId ?? null,
  });
  const known = await database.select({ day: holidays.day }).from(holidays);
  return new Set(known.map(({ day }) => day));
}

/** What someone works on: their own tasks first, and the project itself for everything else. */
async function loadWork(database: Database, userId: string) {
  const own = await database
    .select({ projectId: tasks.projectId, taskId: tasks.id })
    .from(tasks)
    .where(eq(tasks.assigneeId, userId))
    .orderBy(tasks.number)
    .limit(4);
  const joined = await database
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId))
    .orderBy(projectMembers.projectId);
  return { tasks: own, project: joined[0]?.projectId };
}

type SampleWeek = {
  userId: string;
  approverId: string;
  weekStart: string;
  status: TimesheetStatus;
  entries: ReturnType<typeof entriesOf>;
};

function entriesOf(
  work: Awaited<ReturnType<typeof loadWork>>,
  days: string[],
  userId: string,
  extraMinutes: number,
) {
  const { project } = work;
  if (!project) return [];
  return days.flatMap((day, index) => {
    const onProject = index % 2 === 0 ? 60 : 90;
    const own = work.tasks[index % Math.max(work.tasks.length, 1)];
    const rest = 480 - onProject + (index === 0 ? extraMinutes : 0);
    const entry = { userId, day, note: notes[index % notes.length] ?? '' };
    return [
      { ...entry, projectId: project, taskId: null, minutes: onProject, isBillable: false },
      {
        ...{ ...entry, note: '', minutes: rest, isBillable: true },
        ...(own ?? { projectId: project, taskId: null }),
      },
    ];
  });
}

/** Weeks are locked once they are handed in, so all entries come first. */
async function addWeeks(database: Database, weeks: SampleWeek[]) {
  const added = await database
    .insert(timesheets)
    .values(weeks.map(({ userId, weekStart }) => ({ userId, weekStart })))
    .returning();
  const planned = new Map(weeks.map((week) => [`${week.userId} ${week.weekStart}`, week]));
  const known = added.flatMap(({ id, userId, weekStart }) => {
    const week = planned.get(`${userId} ${weekStart}`);
    return week ? [{ ...week, id }] : [];
  });
  await database
    .insert(timeEntries)
    .values(
      known.flatMap(({ id, entries }) => entries.map((entry) => ({ ...entry, timesheetId: id }))),
    );
  for (const week of known) if (week.status !== 'draft') await handIn(database, week);
}

async function handIn(database: Database, week: SampleWeek & { id: string }) {
  const { id, approverId, weekStart, status } = week;
  const isDecided = status !== 'submitted';
  await database
    .update(timesheets)
    .set({
      status,
      submittedAt: new Date(`${addDays(weekStart, 4)}T16:00:00Z`),
      ...(isDecided && {
        decidedAt: new Date(`${addDays(weekStart, 6)}T09:00:00Z`),
        decidedBy: approverId,
      }),
      ...(status === 'rejected' && { comment: 'Thursday is missing the call with the client.' }),
      version: isDecided ? 3 : 2,
    })
    .where(eq(timesheets.id, id));
}

function statusOf(fullName: string, weeksAgo: number) {
  if (weeksAgo === 0) return { status: 'draft' as const };
  if (weeksAgo > 1) return { status: 'approved' as const };
  return lastWeekOf[fullName] ?? { status: 'submitted' as const };
}

/** Returns how many weeks were added. Nothing is, once anybody has recorded time. */
export async function addSampleTime(database: Database) {
  return database.transaction(async (transaction) => {
    if ((await transaction.$count(timesheets)) > 0) return 0;
    const freeDays = await addCompanyRules(transaction);
    const fallback = await findIdByEmail(transaction, sampleEmail(FALLBACK_APPROVER));
    const thisWeek = weekStartOf(dayInDays(0), 'monday');
    // They have worked here for longer than their time goes back.
    const since = momentInDays(-(PAST_WEEKS + 2) * DAYS_PER_WEEK);
    await transaction
      .update(users)
      .set({ createdAt: sql`least(${users.createdAt}, ${since.toISOString()}::timestamptz)` });

    const weeks: SampleWeek[] = [];
    for (const { id: userId, fullName, managerId } of await transaction.select().from(users)) {
      const approverId = managerId ?? fallback;
      if (!approverId || approverId === userId) continue;
      const work = await loadWork(transaction, userId);
      for (let weeksAgo = PAST_WEEKS; weeksAgo >= 0; weeksAgo -= 1) {
        const weekStart = addDays(thisWeek, -weeksAgo * DAYS_PER_WEEK);
        const days = daysFrom(weekStart, addDays(weekStart, DAYS_PER_WEEK - 1)).filter(
          (day) => isWorkday(day) && !freeDays.has(day) && day < dayInDays(0),
        );
        const { status, extraMinutes = 0 } = statusOf(fullName, weeksAgo);
        const entries = entriesOf(work, days, userId, extraMinutes);
        if (entries.length > 0) weeks.push({ userId, approverId, weekStart, status, entries });
      }
    }
    await addWeeks(transaction, weeks);
    return weeks.length;
  });
}
