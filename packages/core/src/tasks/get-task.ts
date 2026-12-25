/** One task with everything its page shows, except comments and history, which load in pages. */
import { and, asc, eq, isNotNull, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { Attachment, TaskDetail, TaskLink, TaskRelation } from '@zensuite/contracts';
import {
  attachments,
  checklistItems,
  projects,
  taskRelations,
  tasks,
  taskWatchers,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { relationKindSeenFrom } from '../discussion/relations.ts';
import { visibleProjects } from '../projects/project-access.ts';
import { openTaskEvenDeleted } from './task-access.ts';
import { taskKeyColumn } from './task-key.ts';
import { loadTaskSummaries } from './task-summary.ts';

/** The short form in which a task appears as a link. The query must join project and status. */
export const taskLinkColumns = {
  key: taskKeyColumn,
  title: tasks.title,
  type: tasks.type,
  status: sql<TaskLink['status']>`json_build_object(
    'id', ${workflowStatuses.id},
    'name', ${workflowStatuses.name},
    'category', ${workflowStatuses.category}
  )`,
};

const isAvailable = (): SQL | undefined => and(isNull(tasks.deletedAt), isNull(projects.deletedAt));

function loadChildren(database: Database, taskId: string): Promise<TaskLink[]> {
  return database
    .select(taskLinkColumns)
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(and(eq(tasks.parentId, taskId), isAvailable()))
    .orderBy(asc(tasks.rank));
}

/** Links to tasks in projects the reader may not see are left out. */
async function loadRelations(context: ActorContext, taskId: string): Promise<TaskRelation[]> {
  const isSource = eq(taskRelations.sourceId, taskId);
  const rows = await context.database
    .select({
      id: taskRelations.id,
      type: taskRelations.type,
      isSource: sql<boolean>`${isSource}`,
      task: taskLinkColumns,
    })
    .from(taskRelations)
    .innerJoin(
      tasks,
      or(
        and(isSource, eq(tasks.id, taskRelations.targetId)),
        and(eq(taskRelations.targetId, taskId), eq(tasks.id, taskRelations.sourceId)),
      ),
    )
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(and(isAvailable(), visibleProjects(context)))
    .orderBy(asc(taskRelations.id));
  return rows.map(({ id, type, isSource: isFromHere, task }) => ({
    id,
    kind: relationKindSeenFrom(isFromHere, type),
    task,
  }));
}

function loadWatchers(database: Database, taskId: string) {
  return database
    .select({ id: users.id, fullName: users.fullName })
    .from(taskWatchers)
    .innerJoin(users, eq(users.id, taskWatchers.userId))
    .where(eq(taskWatchers.taskId, taskId))
    .orderBy(asc(users.fullName));
}

function loadChecklist(database: Database, taskId: string) {
  return database
    .select({
      id: checklistItems.id,
      text: checklistItems.text,
      isDone: checklistItems.isDone,
    })
    .from(checklistItems)
    .where(eq(checklistItems.taskId, taskId))
    .orderBy(asc(checklistItems.position));
}

async function loadAttachments(database: Database, taskId: string): Promise<Attachment[]> {
  const rows = await database
    .select({
      id: attachments.id,
      fileName: attachments.fileName,
      contentType: attachments.contentType,
      size: attachments.size,
      uploadedBy: { id: users.id, fullName: users.fullName },
      createdAt: attachments.createdAt,
    })
    .from(attachments)
    .innerJoin(users, eq(users.id, attachments.uploadedBy))
    .where(and(eq(attachments.taskId, taskId), isNotNull(attachments.uploadedAt)))
    .orderBy(asc(attachments.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/** Tasks in the trash can still be read, so people can decide whether to restore them. */
export async function getTask(context: ActorContext, taskKey: string): Promise<TaskDetail> {
  const { database } = context;
  const { task, project } = await openTaskEvenDeleted(context, taskKey);

  const [[summary], watchers, children, relations, checklist, files] = await Promise.all([
    loadTaskSummaries(database, [task.id]),
    loadWatchers(database, task.id),
    loadChildren(database, task.id),
    loadRelations(context, task.id),
    loadChecklist(database, task.id),
    loadAttachments(database, task.id),
  ]);
  if (!summary) throw new Error('The task that was just found cannot be read.');

  return {
    ...summary,
    description: task.description,
    projectName: project.name,
    watchers,
    children,
    relations,
    checklistItems: checklist,
    attachments: files,
    deletedAt: task.deletedAt?.toISOString() ?? null,
  };
}
