/** Recorded time, grouped by person, project, client, kind of work or part of the year. */
import { and, eq, sql, type SQL } from 'drizzle-orm';
import {
  type ReportColumn,
  type ReportGrouping,
  type ReportQuery,
  type ReportValueType,
  type WeekStart,
} from '@zensuite/contracts';
import { clients, projects, tasks, timeEntries, users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { loadTimeSettings } from '../time/schedules.ts';
import { toReportTable, type ReportRow } from './report-table.ts';
import { chosenTime, inPeriod } from './report-scope.ts';

/** ISO weekdays run from 1 for Monday to 7 for Sunday. */
const isoWeekday: Record<WeekStart, number> = { monday: 1, saturday: 6, sunday: 7 };

const weekOf = (weekStartsOn: WeekStart) =>
  sql`${timeEntries.day} - (EXTRACT(isodow FROM ${timeEntries.day})::int
    - ${sql.raw(String(isoWeekday[weekStartsOn]))} + 7) % 7`;

type Group = { name: SQL; id: SQL; type: ReportValueType };

/** People and projects may share a name, so the id decides what belongs together. */
function groupsFor(weekStartsOn: WeekStart): Record<ReportGrouping, Group> {
  const week = weekOf(weekStartsOn);
  const month = sql`date_trunc('month', ${timeEntries.day})::date`;
  return {
    person: { name: sql`${users.fullName}`, id: sql`${users.id}`, type: 'text' },
    project: { name: sql`${projects.name}`, id: sql`${projects.id}`, type: 'text' },
    client: { name: sql`${clients.name}`, id: sql`${clients.id}`, type: 'text' },
    task_type: { name: sql`${tasks.type}`, id: sql`${tasks.type}`, type: 'task_type' },
    day: { name: sql`${timeEntries.day}`, id: sql`${timeEntries.day}`, type: 'day' },
    week: { name: week, id: week, type: 'day' },
    month: { name: month, id: month, type: 'month' },
  };
}

const minutesWhere = (condition: SQL) =>
  sql<number>`COALESCE(sum(${timeEntries.minutes}) FILTER (WHERE ${condition}), 0)::int`;

export async function buildTimeReport(
  context: ActorContext,
  query: ReportQuery,
  shownRows?: number,
) {
  const { database } = context;
  const { weekStartsOn } = await loadTimeSettings(database);
  const { name, id, type } = groupsFor(weekStartsOn)[query.groupBy];
  const isInTime = type === 'day' || type === 'month';
  const recorded = minutesWhere(sql`true`);
  const rows = await database
    .select({
      name: sql<string | null>`(${name})::text`,
      recorded,
      billable: minutesWhere(sql`${timeEntries.isBillable}`),
      nonBillable: minutesWhere(sql`NOT ${timeEntries.isBillable}`),
    })
    .from(timeEntries)
    .innerJoin(users, eq(users.id, timeEntries.userId))
    .innerJoin(projects, eq(projects.id, timeEntries.projectId))
    .leftJoin(clients, eq(clients.id, projects.clientId))
    .leftJoin(tasks, eq(tasks.id, timeEntries.taskId))
    .where(and(inPeriod(query), await chosenTime(context, query)))
    .groupBy(id, name)
    // Time runs forward. Everything else starts with what took longest.
    .orderBy(isInTime ? sql`${name}` : sql`${recorded} DESC`, sql`${name}`);

  const columns: ReportColumn[] = [
    { name: query.groupBy, type },
    { name: 'recorded', type: 'duration' },
    { name: 'billable', type: 'duration' },
    { name: 'non_billable', type: 'duration' },
  ];
  return toReportTable(
    columns,
    rows.map((row): ReportRow => [row.name, row.recorded, row.billable, row.nonBillable]),
    shownRows,
  );
}
