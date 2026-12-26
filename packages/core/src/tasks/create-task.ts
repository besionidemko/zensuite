/** Creates a task. Only a title is needed; everything else has a sensible starting value. */
import { and, asc, eq } from 'drizzle-orm';
import type { CreateTask, TaskSummary } from '@zensuite/contracts';
import { projects, taskKeys, tasks, workflowStatuses, type Database } from '@zensuite/db';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { recordActivity } from '../discussion/record-activity.ts';
import { startWatching } from '../discussion/watchers.ts';
import { notify } from '../notifications/notify.ts';
import { lockProject, openProject, type ProjectRow } from '../projects/project-access.ts';
import { ranksAtTop } from './ranks.ts';
import { announceSavedTask } from './task-change.ts';
import { toTaskColumns } from './task-columns.ts';
import { replaceLabels } from './task-labels.ts';

async function findStartingStatusId(transaction: Database, projectId: string) {
  const [status] = await transaction
    .select({ id: workflowStatuses.id })
    .from(workflowStatuses)
    .where(and(eq(workflowStatuses.projectId, projectId), eq(workflowStatuses.category, 'to_do')))
    .orderBy(asc(workflowStatuses.position))
    .limit(1);
  if (!status) throw new Error('Every workflow has a status for work to do.');
  return status.id;
}

/** The project must be locked, so no two tasks get the same number. */
async function insertTask(
  transaction: Database,
  project: ProjectRow,
  { labelIds, ...values }: CreateTask,
  reporterId: string,
) {
  const start = {
    projectId: project.id,
    type: values.type ?? 'task',
    startDate: null,
    dueDate: null,
    finishedAt: null,
    sprintId: null,
  };
  const { columns, mentionedIds } = await toTaskColumns(transaction, start, values);
  const [rank] = await ranksAtTop(transaction, project.id, 1);
  if (rank === undefined) throw new Error('No rank was generated.');

  const number = project.nextTaskNumber;
  const [task] = await transaction
    .insert(tasks)
    .values({
      ...start,
      ...columns,
      title: values.title,
      statusId: columns.statusId ?? (await findStartingStatusId(transaction, project.id)),
      reporterId,
      number,
      rank,
    })
    .returning();
  if (!task) throw new Error('The task was not created.');

  await transaction
    .update(projects)
    .set({ nextTaskNumber: number + 1 })
    .where(eq(projects.id, project.id));
  await transaction.insert(taskKeys).values({ projectKey: project.key, number, taskId: task.id });
  if (labelIds) {
    await replaceLabels(transaction, { taskId: task.id, projectId: project.id }, labelIds);
  }
  return { task, mentionedIds };
}

export async function createTask(
  context: ActorContext,
  projectKey: string,
  values: CreateTask,
): Promise<TaskSummary> {
  const actorId = context.actor.userId;
  const { project: opened } = await openProject(context, projectKey, 'edit_tasks');

  return commitAndPublish(context, async (transaction, announce) => {
    const project = await lockProject(transaction, opened.id);
    const { task, mentionedIds } = await insertTask(transaction, project, values, actorId);

    await recordActivity(transaction, { taskId: task.id, actorId }, [{ field: 'created' }]);
    const assigneeIds = task.assigneeId ? [task.assigneeId] : [];
    await startWatching(transaction, task.id, [...new Set([actorId, ...assigneeIds])]);

    const about = { taskId: task.id, projectId: project.id, actorId };
    await notify(transaction, announce, { ...about, kind: 'assigned', recipientIds: assigneeIds });
    await notify(transaction, announce, {
      ...about,
      kind: 'mentioned',
      recipientIds: mentionedIds,
    });
    return announceSavedTask(transaction, announce, task);
  });
}
