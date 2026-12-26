/**
 * Moves a task, with everything inside it, to another project. It gets a new key
 * there, and the old key keeps leading to it.
 */
import { asc, eq, sql } from 'drizzle-orm';
import type { StatusCategory, TaskSummary } from '@zensuite/contracts';
import {
  projectMembers,
  projects,
  taskKeys,
  taskLabels,
  tasks,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { recordActivity } from '../discussion/record-activity.ts';
import { DomainError } from '../domain-error.ts';
import { loadStatuses } from '../projects/get-project.ts';
import { lockProject, openProject, type ProjectRow } from '../projects/project-access.ts';
import { ranksAtTop } from './ranks.ts';
import { lockTask, openTask } from './task-access.ts';
import { announceSavedTask } from './task-change.ts';
import { finishedAtFor } from './task-columns.ts';
import { toTaskKey } from './task-key.ts';

type MovedTask = {
  id: string;
  number: number;
  assigneeId: string | null;
  finishedAt: Date | null;
  category: StatusCategory;
  deletedAt: Date | null;
};
type TargetStatus = Awaited<ReturnType<typeof loadStatuses>>[number];

/** The task and all of its descendants, including those in the trash. */
async function findFamily(transaction: Database, rootId: string): Promise<MovedTask[]> {
  const { rows } = await transaction.execute<{ id: string }>(sql`
    WITH RECURSIVE family AS (
      SELECT ${tasks.id} FROM ${tasks} WHERE ${tasks.id} = ${rootId}
      UNION ALL
      SELECT child.id FROM ${tasks} AS child JOIN family ON child.parent_id = family.id
    )
    SELECT id FROM family
  `);
  const familyIds = rows.map((row) => row.id);
  return transaction
    .select({
      id: tasks.id,
      number: tasks.number,
      assigneeId: tasks.assigneeId,
      finishedAt: tasks.finishedAt,
      category: workflowStatuses.category,
      deletedAt: tasks.deletedAt,
    })
    .from(tasks)
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(sql`${tasks.id} = ANY(${sql.param(familyIds)}::uuid[])`)
    .orderBy(asc(tasks.rank));
}

/** The same kind of status, or the closest one that every workflow has. */
function matchingStatus(
  statuses: readonly TargetStatus[],
  { category, finishedAt }: MovedTask,
): TargetStatus {
  const withCategory = (wanted: StatusCategory) =>
    statuses.find((status) => status.category === wanted);
  const status = withCategory(category) ?? withCategory(finishedAt ? 'done' : 'to_do');
  if (!status) throw new Error('Every workflow has a status for work to do and one for done.');
  return status;
}

async function moveFamily(
  transaction: Database,
  { rootId, family, target }: { rootId: string; family: MovedTask[]; target: ProjectRow },
) {
  const statuses = await loadStatuses(transaction, target.id);
  const members = await transaction
    .select({ userId: projectMembers.userId })
    .from(projectMembers)
    .where(eq(projectMembers.projectId, target.id));
  const memberIds = new Set(members.map((member) => member.userId));
  const ranks = await ranksAtTop(transaction, target.id, family.length);

  for (const [index, task] of family.entries()) {
    const status = matchingStatus(statuses, task);
    const number = target.nextTaskNumber + index;
    const canKeepAssignee = task.assigneeId !== null && memberIds.has(task.assigneeId);
    await transaction.delete(taskLabels).where(eq(taskLabels.taskId, task.id));
    await transaction
      .update(tasks)
      .set({
        projectId: target.id,
        number,
        statusId: status.id,
        finishedAt: finishedAtFor(status.category, task.finishedAt),
        assigneeId: canKeepAssignee ? task.assigneeId : null,
        componentId: null,
        milestoneId: null,
        sprintId: null,
        ...(task.id === rootId && { parentId: null }),
        ...(ranks[index] !== undefined && { rank: ranks[index] }),
        version: sql`${tasks.version} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, task.id));
    await transaction.insert(taskKeys).values({ projectKey: target.key, number, taskId: task.id });
  }
  await transaction
    .update(projects)
    .set({ nextTaskNumber: target.nextTaskNumber + family.length })
    .where(eq(projects.id, target.id));
}

export async function moveToProject(
  context: ActorContext,
  taskKey: string,
  { version, projectKey }: { version: number; projectKey: string },
): Promise<TaskSummary> {
  const actorId = context.actor.userId;
  const { task: root, project: source } = await openTask(context, taskKey, 'edit_tasks');
  const { project: opened } = await openProject(context, projectKey, 'edit_tasks');
  if (opened.id === source.id) {
    throw new DomainError('invalid_request', 'The task is already in this project.');
  }

  return commitAndPublish(context, async (transaction, announce) => {
    // Always in the same order, so two moves in opposite directions cannot wait for each other.
    for (const id of [source.id, opened.id].sort()) await lockProject(transaction, id);
    await lockTask(transaction, root.id, version);
    const target = await lockProject(transaction, opened.id);
    const family = await findFamily(transaction, root.id);
    await moveFamily(transaction, { rootId: root.id, family, target });

    let moved: TaskSummary | undefined;
    for (const { id, number, deletedAt } of family) {
      const previousKey = toTaskKey(source.key, number);
      await recordActivity(transaction, { taskId: id, actorId }, [
        { field: 'project', before: source.name, after: target.name },
      ]);
      if (deletedAt) continue;
      announce({
        audience: { projectId: source.id },
        event: { type: 'task.removed', taskKey: previousKey, projectKey: source.key },
      });
      const saved = await announceSavedTask(
        transaction,
        announce,
        { id, projectId: target.id },
        previousKey,
      );
      if (id === root.id) moved = saved;
    }
    if (!moved) throw new Error('The moved task cannot be read.');
    return moved;
  });
}
