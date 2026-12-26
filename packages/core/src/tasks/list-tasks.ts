/** Task lists for every view: paged lists, whole boards, and tasks within a range of dates. */
import { and, eq, gt, gte, isNotNull, isNull, lte, or, sql, type SQL } from 'drizzle-orm';
import type {
  Page,
  ScheduledTasksQuery,
  TaskCollection,
  TaskFilters,
  TaskListQuery,
  TaskSummary,
} from '@zensuite/contracts';
import { projects, tasks } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { encodeCursor, toPage } from '../cursor.ts';
import { openProject, visibleProjects } from '../projects/project-access.ts';
import { matchesFilters } from './task-filters.ts';
import { taskOrder } from './task-order.ts';
import { loadTaskRows, toTaskSummary } from './task-summary.ts';

const MAXIMUM_COLLECTION_SIZE = 1000;
const FINISHED_TASKS_STAY_DAYS = 30;

async function listPage(
  context: ActorContext,
  { limit, cursor, sort, groupBy, ...filters }: TaskListQuery,
  scope: SQL | undefined,
): Promise<Page<TaskSummary>> {
  const order = taskOrder(sort, groupBy, cursor);
  const rows = await loadTaskRows(context.database, {
    where: and(scope, matchesFilters(context, filters), order.after),
    orderBy: order.orderBy,
    limit: limit + 1,
    position: order.position,
  });
  return toPage(rows, limit, toTaskSummary, (row) => encodeCursor(row.position));
}

/** Tasks across every project the actor may see. */
export function listTasks(context: ActorContext, query: TaskListQuery) {
  return listPage(context, query, visibleProjects(context));
}

export async function listProjectTasks(
  context: ActorContext,
  projectKey: string,
  query: TaskListQuery,
) {
  const { project } = await openProject(context, projectKey);
  return listPage(context, query, eq(tasks.projectId, project.id));
}

async function loadCollection(
  context: ActorContext,
  where: SQL | undefined,
): Promise<TaskCollection> {
  const rows = await loadTaskRows(context.database, {
    where,
    orderBy: [sql`${tasks.rank}`, sql`${tasks.id}`],
    limit: MAXIMUM_COLLECTION_SIZE + 1,
  });
  return {
    tasks: rows.slice(0, MAXIMUM_COLLECTION_SIZE).map(toTaskSummary),
    isTruncated: rows.length > MAXIMUM_COLLECTION_SIZE,
  };
}

/**
 * Finished work leaves the board after a while, so the board stays about current
 * work. The board of a sprint shows all of its tasks, however long the sprint lasts.
 */
export async function listBoardTasks(
  context: ActorContext,
  projectKey: string,
  filters: TaskFilters,
): Promise<TaskCollection> {
  const { project } = await openProject(context, projectKey);
  const oldest = sql`now() - make_interval(days => ${FINISHED_TASKS_STAY_DAYS})`;
  return loadCollection(
    context,
    and(
      eq(projects.id, project.id),
      matchesFilters(context, filters),
      or(
        isNull(tasks.finishedAt),
        gt(tasks.finishedAt, oldest),
        filters.sprint ? isNotNull(tasks.sprintId) : undefined,
      ),
    ),
  );
}

/** Tasks whose start or due date, or the days between them, touch the given range. */
export async function listScheduledTasks(
  context: ActorContext,
  projectKey: string,
  { from, to, ...filters }: ScheduledTasksQuery,
): Promise<TaskCollection> {
  const { project } = await openProject(context, projectKey);
  const firstDay = sql`coalesce(${tasks.startDate}, ${tasks.dueDate})`;
  const lastDay = sql`coalesce(${tasks.dueDate}, ${tasks.startDate})`;
  return loadCollection(
    context,
    and(
      eq(projects.id, project.id),
      matchesFilters(context, filters),
      or(isNotNull(tasks.startDate), isNotNull(tasks.dueDate)),
      lte(firstDay, to),
      gte(lastDay, from),
    ),
  );
}
