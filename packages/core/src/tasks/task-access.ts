/** Finds a task by any key it ever had, for people who may see its project. */
import { and, eq, isNull } from 'drizzle-orm';
import { projects, taskKeys, tasks, type Database } from '@zensuite/db';
import { isPermitted, requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { findProjectRole, type ProjectRow } from '../projects/project-access.ts';
import { parseTaskKey, toTaskKey } from './task-key.ts';

export type TaskRow = typeof tasks.$inferSelect;
export type TaskAccess = { task: TaskRow; project: ProjectRow; key: string };
type TaskAction = 'view_project' | 'edit_tasks';

const taskNotFound = () =>
  new DomainError('not_found', 'This task does not exist, or you may not see it.');

/** Also finds tasks in the trash. Prefer `openTask` unless that is what you need. */
export async function openTaskEvenDeleted(
  { database, actor }: ActorContext,
  taskKey: string,
  action: TaskAction = 'view_project',
): Promise<TaskAccess> {
  const { projectKey, number } = parseTaskKey(taskKey);
  const [found] = await database
    .select({ task: tasks, project: projects })
    .from(taskKeys)
    .innerJoin(tasks, eq(tasks.id, taskKeys.taskId))
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(
      and(
        eq(taskKeys.projectKey, projectKey),
        eq(taskKeys.number, number),
        isNull(projects.deletedAt),
      ),
    );
  if (!found) throw taskNotFound();

  const projectRole = await findProjectRole(database, found.project.id, actor.userId);
  if (!isPermitted(actor, 'view_project', { projectRole })) throw taskNotFound();
  requirePermission(actor, action, { projectRole });
  return { ...found, key: toTaskKey(found.project.key, found.task.number) };
}

export async function openTask(
  context: ActorContext,
  taskKey: string,
  action?: TaskAction,
): Promise<TaskAccess> {
  const access = await openTaskEvenDeleted(context, taskKey, action);
  if (access.task.deletedAt) throw taskNotFound();
  return access;
}

/** Holds the task until the transaction ends and refuses to overwrite a colleague's change. */
export async function lockTask(transaction: Database, taskId: string, version: number) {
  const [task] = await transaction
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt)))
    .for('update');
  if (!task) throw taskNotFound();
  if (task.version !== version) {
    throw new DomainError(
      'stale_version',
      'Someone else changed this task. Review the latest version and try again.',
    );
  }
  return task;
}
