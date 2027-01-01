/** One person's week as it is shown: days, entries, state, approver and corrections. */
import { and, asc, eq } from 'drizzle-orm';
import { dayIn, weekEndOf, weekStartOf, type TimeEntry, type Timesheet } from '@zensuite/contracts';
import { projects, tasks, timeEntries, timesheets, users, type Database } from '@zensuite/db';
import { isPermitted } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { findApprover } from './approvers.ts';
import { balanceOf } from './hours-balance.ts';
import { loadCorrections } from './load-corrections.ts';
import { taskProjects, toRecordedWork, workColumns } from './recorded-work.ts';
import { loadSchedules, loadTimeSettings } from './schedules.ts';

async function loadEntries(database: Database, timesheetId: string): Promise<TimeEntry[]> {
  const rows = await database
    .select({
      ...workColumns,
      id: timeEntries.id,
      day: timeEntries.day,
      minutes: timeEntries.minutes,
      note: timeEntries.note,
      isBillable: timeEntries.isBillable,
      startedAt: timeEntries.startedAt,
      endedAt: timeEntries.endedAt,
    })
    .from(timeEntries)
    .innerJoin(projects, eq(projects.id, timeEntries.projectId))
    .leftJoin(tasks, eq(tasks.id, timeEntries.taskId))
    .leftJoin(taskProjects, eq(taskProjects.id, tasks.projectId))
    .where(eq(timeEntries.timesheetId, timesheetId))
    .orderBy(asc(timeEntries.id));
  return rows.map((row) => ({
    ...toRecordedWork(row),
    id: row.id,
    day: row.day,
    minutes: row.minutes,
    note: row.note,
    isBillable: row.isBillable,
    startedAt: row.startedAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
  }));
}

async function loadWeek(database: Database, personId: string, weekStart: string) {
  const [week] = await database
    .select()
    .from(timesheets)
    .where(and(eq(timesheets.userId, personId), eq(timesheets.weekStart, weekStart)));
  const [entries, corrections, deciders] = await Promise.all([
    week ? loadEntries(database, week.id) : [],
    week ? loadCorrections(database, eq(timesheets.id, week.id)) : [],
    week?.decidedBy
      ? database
          .select({ id: users.id, fullName: users.fullName })
          .from(users)
          .where(eq(users.id, week.decidedBy))
      : [],
  ]);
  return { week, entries, corrections, decidedBy: deciders[0] ?? null };
}

async function findPerson(database: Database, personId: string) {
  const [person] = await database
    .select({ id: users.id, fullName: users.fullName, timeZone: users.timeZone })
    .from(users)
    .where(eq(users.id, personId));
  return person;
}

const timesheetNotFound = () =>
  new DomainError('not_found', 'This timesheet does not exist, or you may not see it.');

type StoredWeek = Awaited<ReturnType<typeof loadWeek>>['week'];

/** A week is only stored once something happens in it. Until then it is an empty draft. */
function stateOf(week: StoredWeek) {
  if (!week) {
    const nothing = { id: null, submittedAt: null, decidedAt: null, comment: '' };
    return { ...nothing, status: 'draft', version: 1 } as const;
  }
  const { id, status, version, comment, submittedAt, decidedAt } = week;
  return {
    ...{ id, status, version, comment },
    submittedAt: submittedAt?.toISOString() ?? null,
    decidedAt: decidedAt?.toISOString() ?? null,
  };
}

/** Without a day, the week that is running where the person is. */
async function readWeek(
  database: Database,
  personId: string,
  requestedDay?: string,
): Promise<Timesheet> {
  const person = await findPerson(database, personId);
  if (!person) throw timesheetNotFound();
  const { id, fullName, timeZone } = person;
  const { weekStartsOn } = await loadTimeSettings(database);
  const weekStart = weekStartOf(requestedDay ?? dayIn(timeZone, new Date()), weekStartsOn);
  const period = { first: weekStart, last: weekEndOf(weekStart) };
  const [{ week, entries, corrections, decidedBy }, schedules, approver] = await Promise.all([
    loadWeek(database, personId, weekStart),
    loadSchedules(database, [personId], period),
    findApprover(database, personId),
  ]);
  const { overtimeAfterMinutes, isBillableByDefault } = schedules.settings;
  const days = schedules.daysOf(personId, period);
  const recorded = entries.reduce((sum, { minutes }) => sum + minutes, 0);
  return {
    ...stateOf(week),
    person: { id, fullName },
    ...{ weekStart, days, entries, approver, decidedBy, corrections, isBillableByDefault },
    balance: balanceOf(days, recorded, overtimeAfterMinutes),
  };
}

export const readOwnTimesheet = ({ database, actor }: ActorContext, day?: string) =>
  readWeek(database, actor.userId, day);

/** Only the person and whoever approves for them. For everyone else the week does not exist. */
export async function readTimesheet(
  { database, actor }: ActorContext,
  personId: string,
  day: string,
) {
  if (personId !== actor.userId) {
    const approverId = (await findApprover(database, personId))?.id ?? '';
    if (!isPermitted(actor, 'approve_timesheets', { personId, approverId })) {
      throw timesheetNotFound();
    }
  }
  return readWeek(database, personId, day);
}
