/** Loads tasks in the shape every list, board and live update uses, in one query. */
import { and, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { TaskSummary } from '@zensuite/contracts';
import {
  attachments,
  checklistItems,
  comments,
  labels,
  projects,
  sprintCommitments,
  sprints,
  taskLabels,
  tasks,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { taskKeyColumn } from './task-key.ts';

export const assignees = alias(users, 'assignees');
const reporters = alias(users, 'reporters');
const parents = alias(tasks, 'parents');

const labelsOfTask = sql<TaskSummary['labels']>`(
  SELECT coalesce(
    json_agg(
      json_build_object('id', ${labels.id}, 'name', ${labels.name}, 'color', ${labels.color})
      ORDER BY ${labels.name}
    ),
    '[]'
  )
  FROM ${taskLabels} JOIN ${labels} ON ${labels.id} = ${taskLabels.labelId}
  WHERE ${taskLabels.taskId} = ${tasks.id}
)`;

const checklistOfTask = sql<TaskSummary['checklist']>`(
  SELECT json_build_object(
    'done', count(*) FILTER (WHERE ${checklistItems.isDone}),
    'total', count(*)
  )
  FROM ${checklistItems} WHERE ${checklistItems.taskId} = ${tasks.id}
)`;

const commentCount = sql<number>`(
  SELECT count(*)::int FROM ${comments}
  WHERE ${comments.taskId} = ${tasks.id} AND ${comments.deletedAt} IS NULL
)`;

const attachmentCount = sql<number>`(
  SELECT count(*)::int FROM ${attachments}
  WHERE ${attachments.taskId} = ${tasks.id} AND ${attachments.uploadedAt} IS NOT NULL
)`;

const wasAddedToSprint = sql<boolean>`(
  EXISTS (
    SELECT FROM ${sprints}
    WHERE ${sprints.id} = ${tasks.sprintId} AND ${sprints.status} = 'active'
  )
  AND NOT EXISTS (
    SELECT FROM ${sprintCommitments}
    WHERE ${sprintCommitments.sprintId} = ${tasks.sprintId}
      AND ${sprintCommitments.taskId} = ${tasks.id}
  )
)`;

const summaryColumns = {
  id: tasks.id,
  key: taskKeyColumn,
  projectKey: projects.key,
  type: tasks.type,
  title: tasks.title,
  status: {
    id: workflowStatuses.id,
    name: workflowStatuses.name,
    category: workflowStatuses.category,
  },
  priority: tasks.priority,
  assignee: { id: assignees.id, fullName: assignees.fullName },
  reporter: { id: reporters.id, fullName: reporters.fullName },
  labels: labelsOfTask,
  componentId: tasks.componentId,
  milestoneId: tasks.milestoneId,
  sprintId: tasks.sprintId,
  wasAddedToSprint,
  parent: {
    // A parent always belongs to the same project, so it shares the project's key.
    key: sql<string>`${projects.key} || '-' || ${parents.number}`,
    title: parents.title,
  },
  points: tasks.points,
  estimateMinutes: tasks.estimateMinutes,
  startDate: tasks.startDate,
  dueDate: tasks.dueDate,
  rank: tasks.rank,
  checklist: checklistOfTask,
  commentCount,
  attachmentCount,
  version: tasks.version,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

type TaskQuery = {
  where: SQL | undefined;
  orderBy: SQL[];
  limit: number;
  /** Where each task stands in the chosen order, for lists that continue on a next page. */
  position?: SQL<string[]>;
};

const noPosition = sql<string[]>`'[]'::json`;

export async function loadTaskRows(
  database: Database,
  { where, orderBy, limit, position = noPosition }: TaskQuery,
) {
  return database
    .select({ ...summaryColumns, position })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .innerJoin(reporters, eq(reporters.id, tasks.reporterId))
    .leftJoin(assignees, eq(assignees.id, tasks.assigneeId))
    .leftJoin(parents, and(eq(parents.id, tasks.parentId), isNull(parents.deletedAt)))
    .where(where)
    .orderBy(...orderBy)
    .limit(limit);
}

type TaskRow = Awaited<ReturnType<typeof loadTaskRows>>[number];

export function toTaskSummary({ position: _position, ...row }: TaskRow): TaskSummary {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function loadTaskSummaries(database: Database, taskIds: string[]) {
  if (taskIds.length === 0) return [];
  const rows = await loadTaskRows(database, {
    where: inArray(tasks.id, taskIds),
    orderBy: [sql`${tasks.rank}`, sql`${tasks.id}`],
    limit: taskIds.length,
  });
  return rows.map(toTaskSummary);
}
