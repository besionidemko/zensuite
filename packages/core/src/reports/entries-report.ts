/** Every single entry of a period, for checking details or working with them elsewhere. */
import { and, asc, count, eq, sql } from 'drizzle-orm';
import type { ReportColumn, ReportQuery, ReportTable } from '@zensuite/contracts';
import { projects, tasks, timeEntries, users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { taskProjects, workColumns } from '../time/recorded-work.ts';
import { toReportTable, type ReportRow } from './report-table.ts';
import { chosenTime, inPeriod } from './report-scope.ts';

const columns: ReportColumn[] = [
  { name: 'day', type: 'day' },
  { name: 'person', type: 'text' },
  { name: 'project', type: 'text' },
  { name: 'task', type: 'text' },
  { name: 'title', type: 'text' },
  { name: 'note', type: 'text' },
  { name: 'is_billable', type: 'yes_no' },
  { name: 'recorded', type: 'duration' },
];

export async function sumEntries(context: ActorContext, query: ReportQuery) {
  const [found] = await context.database
    .select({
      entries: count(),
      minutes: sql<number>`COALESCE(sum(${timeEntries.minutes}), 0)::int`,
    })
    .from(timeEntries)
    .where(and(inPeriod(query), await chosenTime(context, query)));
  return found ?? { entries: 0, minutes: 0 };
}

async function findRows(context: ActorContext, query: ReportQuery, limit?: number) {
  const found = context.database
    .select({
      ...workColumns,
      day: timeEntries.day,
      person: users.fullName,
      note: timeEntries.note,
      isBillable: timeEntries.isBillable,
      minutes: timeEntries.minutes,
    })
    .from(timeEntries)
    .innerJoin(users, eq(users.id, timeEntries.userId))
    .innerJoin(projects, eq(projects.id, timeEntries.projectId))
    .leftJoin(tasks, eq(tasks.id, timeEntries.taskId))
    .leftJoin(taskProjects, eq(taskProjects.id, tasks.projectId))
    .where(and(inPeriod(query), await chosenTime(context, query)))
    .orderBy(asc(timeEntries.day), asc(users.fullName), asc(timeEntries.id));
  const rows = await (limit === undefined ? found : found.limit(limit));
  return rows.map((row): ReportRow => [
    ...[row.day, row.person, row.projectName, row.taskKey, row.taskTitle, row.note],
    ...[row.isBillable, row.minutes],
  ]);
}

export async function buildEntriesReport(
  context: ActorContext,
  query: ReportQuery,
  shownRows?: number,
): Promise<ReportTable> {
  if (shownRows === undefined) return toReportTable(columns, await findRows(context, query));
  // A year holds far more entries than a page shows, so the database adds them up.
  const [rows, { entries, minutes }] = await Promise.all([
    findRows(context, query, shownRows),
    sumEntries(context, query),
  ]);
  const totals = columns.map(({ type }) => (type === 'duration' ? minutes : null));
  return { columns, rows, totals, rowCount: entries };
}
