/** Holds and moves the tasks of a sprint as a group, with an entry in each task's history. */
import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import { taskActivity, tasks, type Database } from '@zensuite/db';
import type { Announce } from '../commit-and-publish.ts';
import { loadTaskSummaries } from '../tasks/task-summary.ts';
import { lockOpenSprint } from './sprint-access.ts';

const lockTasksOf = (transaction: Database, sprintId: string) =>
  transaction
    .select({ id: tasks.id })
    .from(tasks)
    .where(eq(tasks.sprintId, sprintId))
    .orderBy(asc(tasks.id))
    .for('update');

/**
 * Tasks first, then the sprint: the order in which a change to a single task takes them, so
 * the two never wait for each other. Tasks that joined in between are held afterwards.
 */
export async function lockSprintWithTasks(
  transaction: Database,
  place: { projectId: string; sprintId: string },
  version?: number,
) {
  await lockTasksOf(transaction, place.sprintId);
  const sprint = await lockOpenSprint(transaction, place, version);
  await lockTasksOf(transaction, place.sprintId);
  return sprint;
}

type SprintMove = {
  projectId: string;
  actorId: string;
  from: { id: string; name: string };
  /** Nothing means the backlog. */
  to: { id: string; name: string } | null;
};

/** Includes tasks in the trash, so a restored one never lands in a closed sprint. */
export async function moveSprintTasks(
  transaction: Database,
  announce: Announce,
  { projectId, actorId, from, to }: SprintMove,
  condition?: SQL,
) {
  const moved = await transaction
    .update(tasks)
    .set({ sprintId: to?.id ?? null, version: sql`${tasks.version} + 1`, updatedAt: new Date() })
    .where(and(eq(tasks.sprintId, from.id), condition))
    .returning({ id: tasks.id, deletedAt: tasks.deletedAt });
  if (moved.length === 0) return;

  await transaction.insert(taskActivity).values(
    moved.map(({ id }) => ({
      taskId: id,
      actorId,
      field: 'sprint' as const,
      before: from.name,
      after: to?.name ?? null,
    })),
  );
  const visible = moved.filter((task) => !task.deletedAt).map((task) => task.id);
  for (const task of await loadTaskSummaries(transaction, visible)) {
    announce({ audience: { projectId }, event: { type: 'task.saved', task } });
  }
}
