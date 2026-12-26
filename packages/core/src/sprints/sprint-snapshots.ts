/** Records how every active sprint stands today, so its charts show what was true on each day. */
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { companyDayOf, type SprintDay } from '@zensuite/contracts';
import {
  sprintDailySnapshots,
  sprints,
  tasks,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { isDone, isInScope, loadCurrentWork, taskWorkColumns } from './work-amounts.ts';

/** Runs many times a day. The last run of a day is the one that remains. */
export async function takeSprintSnapshots(database: Database, now = new Date()) {
  const scope = taskWorkColumns(sql`${tasks.id} IS NOT NULL AND ${isInScope}`);
  const done = taskWorkColumns(isDone);
  const { rowCount } = await database
    .insert(sprintDailySnapshots)
    .select(
      database
        .select({
          sprintId: sprints.id,
          day: sql`${companyDayOf(now)}::date`.as('day'),
          scopePoints: scope.points.as('scope_points'),
          scopeMinutes: scope.minutes.as('scope_minutes'),
          scopeTasks: scope.tasks.as('scope_tasks'),
          donePoints: done.points.as('done_points'),
          doneMinutes: done.minutes.as('done_minutes'),
          doneTasks: done.tasks.as('done_tasks'),
        })
        .from(sprints)
        .leftJoin(tasks, and(eq(tasks.sprintId, sprints.id), isNull(tasks.deletedAt)))
        .leftJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
        .where(eq(sprints.status, 'active'))
        .groupBy(sprints.id),
    )
    .onConflictDoUpdate({
      target: [sprintDailySnapshots.sprintId, sprintDailySnapshots.day],
      set: {
        scopePoints: sql`excluded.scope_points`,
        scopeMinutes: sql`excluded.scope_minutes`,
        scopeTasks: sql`excluded.scope_tasks`,
        donePoints: sql`excluded.done_points`,
        doneMinutes: sql`excluded.done_minutes`,
        doneTasks: sql`excluded.done_tasks`,
      },
    });
  return rowCount ?? 0;
}

/** Past days as recorded, and today as it is at this moment. */
export async function loadSprintDays(
  database: Database,
  sprintId: string,
  now = new Date(),
): Promise<SprintDay[]> {
  const today = companyDayOf(now);
  const recorded = await database
    .select()
    .from(sprintDailySnapshots)
    .where(eq(sprintDailySnapshots.sprintId, sprintId))
    .orderBy(asc(sprintDailySnapshots.day));
  const past = recorded
    .filter(({ day }) => day < today)
    .map((row) => ({
      day: row.day,
      scope: { points: row.scopePoints, minutes: row.scopeMinutes, tasks: row.scopeTasks },
      done: { points: row.donePoints, minutes: row.doneMinutes, tasks: row.doneTasks },
    }));
  return [...past, { day: today, ...(await loadCurrentWork(database, sprintId)) }];
}
