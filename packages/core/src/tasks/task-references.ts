/** Checks that everything a task refers to belongs to its project and fits together. */
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { canBeParentOf, type TaskType } from '@zensuite/contracts';
import {
  components,
  labels,
  milestones,
  taskKeys,
  tasks,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { DomainError } from '../domain-error.ts';
import { findProjectRole } from '../projects/project-access.ts';
import { parseTaskKey } from './task-key.ts';

export async function requireStatus(database: Database, projectId: string, statusId: string) {
  const [status] = await database
    .select()
    .from(workflowStatuses)
    .where(and(eq(workflowStatuses.projectId, projectId), eq(workflowStatuses.id, statusId)));
  if (!status) throw new DomainError('invalid_request', 'This status is not part of the project.');
  return status;
}

export async function requireMember(database: Database, projectId: string, userId: string) {
  if ((await findProjectRole(database, projectId, userId)) === undefined) {
    throw new DomainError('not_a_member', 'This person is not a member of the project.');
  }
}

export async function requireListEntries(
  database: Database,
  projectId: string,
  table: typeof labels | typeof components | typeof milestones,
  ids: readonly string[],
) {
  if (ids.length === 0) return;
  const uniqueIds = [...new Set(ids)];
  const found = await database.$count(
    table,
    and(eq(table.projectId, projectId), inArray(table.id, uniqueIds)),
  );
  if (found !== uniqueIds.length) {
    throw new DomainError('invalid_request', 'A label, component or milestone no longer exists.');
  }
}

const invalidParent = (message: string) => new DomainError('invalid_parent', message);

/** A parent is in the same project and of a larger kind, so a task can never contain itself. */
export async function requireParent(
  database: Database,
  { projectId, type }: { projectId: string; type: TaskType },
  parentKey: string,
) {
  const { projectKey, number } = parseTaskKey(parentKey);
  const [parent] = await database
    .select({ id: tasks.id, type: tasks.type })
    .from(taskKeys)
    .innerJoin(tasks, eq(tasks.id, taskKeys.taskId))
    .where(
      and(
        eq(taskKeys.projectKey, projectKey),
        eq(taskKeys.number, number),
        eq(tasks.projectId, projectId),
        isNull(tasks.deletedAt),
      ),
    );
  if (!parent) throw invalidParent('Choose a parent from the same project.');
  if (!canBeParentOf(parent.type, type)) {
    throw invalidParent('The parent must be a larger kind of work, such as an epic for a story.');
  }
  return parent.id;
}

/** For a task whose type changes while its parent and children stay the same. */
export async function requireTypeFitsFamily(
  database: Database,
  { id, parentId }: { id: string; parentId: string | null },
  type: TaskType,
) {
  const children = await database
    .selectDistinct({ type: tasks.type })
    .from(tasks)
    .where(eq(tasks.parentId, id));
  if (children.some((child) => !canBeParentOf(type, child.type))) {
    throw invalidParent('This task contains tasks that would not fit inside the new type.');
  }
  if (parentId === null) return;
  const [parent] = await database
    .select({ type: tasks.type })
    .from(tasks)
    .where(eq(tasks.id, parentId));
  if (parent && !canBeParentOf(parent.type, type)) {
    throw invalidParent('This type would not fit inside the current parent.');
  }
}
