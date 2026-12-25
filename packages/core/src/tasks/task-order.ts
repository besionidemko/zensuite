/**
 * Sorting and grouping of task lists. Every order is written as expressions that are
 * never empty and always ascending, so a page can continue exactly where the last one ended.
 */
import * as z from 'zod';
import { sql, type SQL } from 'drizzle-orm';
import type { TaskGrouping, TaskSort } from '@zensuite/contracts';
import { tasks, workflowStatuses } from '@zensuite/db';
import { decodeCursor } from '../cursor.ts';
import { assignees } from './task-summary.ts';

/** `type` is how a value read from a cursor is turned back into something comparable. */
type OrderPart = {
  expression: SQL;
  type: 'text' | 'numeric' | 'date' | 'task_priority' | 'task_type';
};

const newestFirst = (column: SQL): OrderPart => ({
  expression: sql`(-extract(epoch FROM ${column}))`,
  type: 'numeric',
});

const sorts: Record<TaskSort, OrderPart> = {
  rank: { expression: sql`${tasks.rank}`, type: 'text' },
  updated: newestFirst(sql`${tasks.updatedAt}`),
  created: newestFirst(sql`${tasks.createdAt}`),
  due: { expression: sql`coalesce(${tasks.dueDate}, 'infinity'::date)`, type: 'date' },
  priority: { expression: sql`${tasks.priority}`, type: 'task_priority' },
  title: { expression: sql`(${tasks.title} COLLATE "und-x-icu")`, type: 'text' },
};

const groups: Record<TaskGrouping, OrderPart> = {
  none: { expression: sql`''::text`, type: 'text' },
  status: {
    expression: sql`(to_char(${workflowStatuses.position}, 'FM000') || ${workflowStatuses.id})`,
    type: 'text',
  },
  // Unassigned tasks come last.
  assignee: {
    expression: sql`(coalesce('0' || ${assignees.fullName} || ${assignees.id}, '1') COLLATE "und-x-icu")`,
    type: 'text',
  },
  priority: { expression: sql`${tasks.priority}`, type: 'task_priority' },
  type: { expression: sql`${tasks.type}`, type: 'task_type' },
};

const positionSchema = z.tuple([z.string(), z.string(), z.uuid()]);

export function taskOrder(sort: TaskSort, groupBy: TaskGrouping, cursor: string | undefined) {
  const group = groups[groupBy];
  const value = sorts[sort];
  const id = sql`${tasks.id}`;

  let after: SQL | undefined;
  if (cursor !== undefined) {
    const [lastGroup, lastValue, lastId] = decodeCursor(cursor, positionSchema);
    after = sql`(${group.expression}, ${value.expression}, ${id}) > (
      ${lastGroup}::${sql.raw(group.type)}, ${lastValue}::${sql.raw(value.type)}, ${lastId}::uuid
    )`;
  }
  return {
    after,
    orderBy: [group.expression, value.expression, id],
    position: sql<
      string[]
    >`json_build_array(${group.expression}::text, ${value.expression}::text, ${id})`,
  };
}
