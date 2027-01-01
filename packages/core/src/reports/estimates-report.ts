/** Tasks someone worked on in a period: what they were estimated at next to what they took. */
import { and, desc, eq, inArray, lte, sql } from 'drizzle-orm';
import type { ReportColumn, ReportQuery } from '@zensuite/contracts';
import { projects, tasks, timeEntries } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { taskKeyColumn } from '../tasks/task-key.ts';
import { toReportTable, type ReportRow } from './report-table.ts';
import { chosenTime, inPeriod } from './report-scope.ts';

const columns: ReportColumn[] = [
  { name: 'task', type: 'text' },
  { name: 'title', type: 'text' },
  { name: 'project', type: 'text' },
  { name: 'estimate', type: 'duration' },
  { name: 'recorded', type: 'duration' },
  { name: 'difference', type: 'duration' },
];

/** An estimate is for a whole task, so time from before the period counts as well. */
export async function buildEstimatesReport(
  context: ActorContext,
  query: ReportQuery,
  shownRows?: number,
) {
  const { database } = context;
  const chosen = await chosenTime(context, query);
  const tasksInPeriod = database
    .select({ id: timeEntries.taskId })
    .from(timeEntries)
    .where(and(inPeriod(query), chosen));
  const recorded = sql<number>`sum(${timeEntries.minutes})::int`;
  const rows = await database
    .select({
      key: taskKeyColumn,
      title: tasks.title,
      project: projects.name,
      estimate: tasks.estimateMinutes,
      recorded,
    })
    .from(timeEntries)
    .innerJoin(tasks, eq(tasks.id, timeEntries.taskId))
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(and(inArray(timeEntries.taskId, tasksInPeriod), lte(timeEntries.day, query.to), chosen))
    .groupBy(tasks.id, projects.id)
    .orderBy(desc(recorded), tasks.id);
  return toReportTable(
    columns,
    rows.map(({ key, title, project, estimate, recorded: minutes }): ReportRow => [
      ...[key, title, project, estimate, minutes],
      estimate === null ? null : minutes - estimate,
    ]),
    shownRows,
  );
}
