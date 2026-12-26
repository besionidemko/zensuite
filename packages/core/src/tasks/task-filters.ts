/** Turns the filters a person chose into one SQL condition. */
import {
  and,
  between,
  eq,
  exists,
  gte,
  inArray,
  isNull,
  lte,
  notExists,
  or,
  sql,
  type Column,
  type SQL,
} from 'drizzle-orm';
import type { TaskFilters } from '@zensuite/contracts';
import { projects, taskKeys, taskLabels, tasks, workflowStatuses } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { prefixQuery } from '../search/prefix-query.ts';
import { parseTaskKey, taskKeyColumn } from './task-key.ts';

const isOneOf = (column: Column, values: readonly string[] | undefined) =>
  values ? inArray(column, [...values]) : undefined;

/** `none` stands for tasks where the field is empty. */
function isOneOfOrEmpty(column: Column, values: readonly string[] | undefined) {
  if (!values) return undefined;
  const ids = values.filter((value) => value !== 'none');
  return or(
    values.includes('none') ? isNull(column) : undefined,
    ids.length > 0 ? inArray(column, ids) : undefined,
  );
}

function hasLabel({ database }: ActorContext, values: readonly string[] | undefined) {
  if (!values) return undefined;
  const ids = values.filter((value) => value !== 'none');
  const labelsOfTask = (condition?: SQL) =>
    database
      .select({ found: sql`1` })
      .from(taskLabels)
      .where(and(eq(taskLabels.taskId, tasks.id), condition));
  return or(
    values.includes('none') ? notExists(labelsOfTask()) : undefined,
    ids.length > 0 ? exists(labelsOfTask(inArray(taskLabels.labelId, ids))) : undefined,
  );
}

function hasParent({ database }: ActorContext, parentKey: string | undefined) {
  if (!parentKey) return undefined;
  const { projectKey, number } = parseTaskKey(parentKey);
  return inArray(
    tasks.parentId,
    database
      .select({ id: taskKeys.taskId })
      .from(taskKeys)
      .where(and(eq(taskKeys.projectKey, projectKey), eq(taskKeys.number, number))),
  );
}

function matchesText(text: string | undefined): SQL | undefined {
  if (!text) return undefined;
  const query = prefixQuery(text);
  return or(
    sql`${taskKeyColumn} = ${text.toUpperCase()}`,
    query ? sql`${tasks.search} @@ to_tsquery('simple', ${query})` : undefined,
    sql`strpos(search_text(${tasks.title}), search_text(${text})) > 0`,
  );
}

function isWithin<Value extends number | string>(
  column: Column,
  from: Value | undefined,
  to: Value | undefined,
) {
  if (from !== undefined && to !== undefined) return between(column, from, to);
  if (from !== undefined) return gte(column, from);
  return to === undefined ? undefined : lte(column, to);
}

/** For queries that join projects and workflow statuses, as every task query does. */
export function matchesFilters(context: ActorContext, filters: TaskFilters): SQL | undefined {
  const meAsId = (values: readonly string[] | undefined) =>
    values?.map((value) => (value === 'me' ? context.actor.userId : value));

  return and(
    isNull(tasks.deletedAt),
    isNull(projects.deletedAt),
    matchesText(filters.search),
    isOneOf(tasks.statusId, filters.status),
    isOneOf(workflowStatuses.category, filters.category),
    isOneOf(tasks.type, filters.type),
    isOneOf(tasks.priority, filters.priority),
    isOneOfOrEmpty(tasks.assigneeId, meAsId(filters.assignee)),
    isOneOfOrEmpty(tasks.reporterId, meAsId(filters.reporter)),
    hasLabel(context, filters.label),
    isOneOfOrEmpty(tasks.componentId, filters.component),
    isOneOfOrEmpty(tasks.sprintId, filters.sprint),
    isOneOfOrEmpty(tasks.milestoneId, filters.milestone),
    hasParent(context, filters.parent),
    isWithin(tasks.startDate, filters.startFrom, filters.startTo),
    isWithin(tasks.dueDate, filters.dueFrom, filters.dueTo),
    isWithin(tasks.points, filters.pointsMin, filters.pointsMax),
    isWithin(tasks.estimateMinutes, filters.estimateMin, filters.estimateMax),
  );
}
