/** Adds up the points, estimates and number of tasks, the three measures of a sprint. */
import { eq, isNull, sql, and, type SQL } from 'drizzle-orm';
import type { WorkAmount } from '@zensuite/contracts';
import { sprintCommitments, tasks, workflowStatuses, type Database } from '@zensuite/db';

type EstimatedWork = { points: number | null; estimateMinutes: number | null };

export const noWork: WorkAmount = { points: 0, minutes: 0, tasks: 0 };

export function sumOfWork(work: readonly EstimatedWork[]): WorkAmount {
  return work.reduce<WorkAmount>(
    (sum, { points, estimateMinutes }) => ({
      points: sum.points + (points ?? 0),
      minutes: sum.minutes + (estimateMinutes ?? 0),
      tasks: sum.tasks + 1,
    }),
    noWork,
  );
}

/** Cancelled work is not going to be done, so it leaves the scope. */
export const isInScope = sql`${workflowStatuses.category} <> 'cancelled'`;
export const isDone = sql`${workflowStatuses.category} = 'done'`;

/** For queries that join workflow statuses. */
export const taskWorkColumns = (condition: SQL) => ({
  points: sql<number>`coalesce(sum(${tasks.points}) FILTER (WHERE ${condition}), 0)::int`,
  minutes: sql<number>`coalesce(sum(${tasks.estimateMinutes}) FILTER (WHERE ${condition}), 0)::int`,
  tasks: sql<number>`(count(*) FILTER (WHERE ${condition}))::int`,
});

/** The work in a sprint right now. */
export async function loadCurrentWork(database: Database, sprintId: string) {
  const [work] = await database
    .select({ scope: taskWorkColumns(isInScope), done: taskWorkColumns(isDone) })
    .from(tasks)
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(and(eq(tasks.sprintId, sprintId), isNull(tasks.deletedAt)));
  return work ?? { scope: noWork, done: noWork };
}

export function loadCommitments(database: Database, sprintId: string) {
  return database.select().from(sprintCommitments).where(eq(sprintCommitments.sprintId, sprintId));
}
