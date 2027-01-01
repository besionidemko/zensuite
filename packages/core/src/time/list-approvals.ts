/** Everything that waits for one approver, with the weeks that need a closer look first. */
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { weekEndOf, type Approvals, type WaitingTimesheet } from '@zensuite/contracts';
import { timeEntries, timesheetCorrections, timesheets, users, type Database } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { findPeopleApprovedBy } from './approvers.ts';
import { balanceOf } from './hours-balance.ts';
import { loadCorrections } from './load-corrections.ts';
import { loadSchedules } from './schedules.ts';

const loadSubmitted = (database: Database, personIds: string[]) =>
  database
    .select({
      week: timesheets,
      person: { id: users.id, fullName: users.fullName },
      recorded: sql<number>`COALESCE((
        SELECT sum(${timeEntries.minutes}) FROM ${timeEntries}
        WHERE ${timeEntries.timesheetId} = ${timesheets.id}
      ), 0)::int`,
    })
    .from(timesheets)
    .innerJoin(users, eq(users.id, timesheets.userId))
    .where(and(eq(timesheets.status, 'submitted'), inArray(timesheets.userId, personIds)))
    .orderBy(asc(timesheets.weekStart), sql`${users.fullName} COLLATE "und-x-icu"`);

const isException = ({ balance }: WaitingTimesheet) => balance.missing > 0 || balance.overtime > 0;

async function listSubmitted(database: Database, personIds: string[]) {
  const rows = await loadSubmitted(database, personIds);
  const weekStarts = rows.map(({ week }) => week.weekStart).sort();
  const [first, last] = [weekStarts[0], weekStarts.at(-1)];
  if (!first || !last) return [];

  const period = { first, last: weekEndOf(last) };
  const { settings, daysOf } = await loadSchedules(database, personIds, period);
  const waiting = rows.map(({ week, person, recorded }): WaitingTimesheet => {
    const { id, version, weekStart, submittedAt } = week;
    const days = daysOf(person.id, { first: weekStart, last: weekEndOf(weekStart) });
    return {
      ...{ id, version, person, weekStart },
      submittedAt: (submittedAt ?? new Date()).toISOString(),
      balance: balanceOf(days, recorded, settings.overtimeAfterMinutes),
    };
  });
  // Sorting keeps the order of equals, so both groups stay sorted by week and name.
  return waiting.sort((one, other) => Number(isException(other)) - Number(isException(one)));
}

export async function listApprovals({ database, actor }: ActorContext): Promise<Approvals> {
  requirePermission(actor, 'approve_timesheets', { approverId: actor.userId });
  const personIds = await findPeopleApprovedBy(database, actor.userId);
  if (personIds.length === 0) return { timesheets: [], corrections: [] };
  const [submitted, corrections] = await Promise.all([
    listSubmitted(database, personIds),
    loadCorrections(
      database,
      and(eq(timesheetCorrections.status, 'pending'), inArray(timesheets.userId, personIds)),
    ),
  ]);
  return { timesheets: submitted, corrections };
}
