/** The task or project that time belongs to: finding it, and describing it in queries. */
import { and, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { ColorName, RecordedWork, TaskType, WorkTarget } from '@zensuite/contracts';
import { projects, taskKeys, tasks, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { openProject } from '../projects/project-access.ts';
import { openTask } from '../tasks/task-access.ts';
import { parseTaskKey } from '../tasks/task-key.ts';

export type WorkIds = { projectId: string; taskId: string | null };

/** A task may have moved since, so its key comes from the project it is in now. */
export const taskProjects = alias(projects, 'task_projects');

/** For queries that join `projects`, and `tasks` with `taskProjects` where there is a task. */
export const workColumns = {
  projectKey: projects.key,
  projectName: projects.name,
  projectColor: projects.color,
  taskKey: sql<string | null>`${taskProjects.key} || '-' || ${tasks.number}`,
  taskTitle: tasks.title,
  taskType: tasks.type,
};
type WorkRow = {
  projectKey: string;
  projectName: string;
  projectColor: ColorName;
  taskKey: string | null;
  taskTitle: string | null;
  taskType: TaskType | null;
};

export function toRecordedWork(row: WorkRow): RecordedWork {
  const { projectKey: key, projectName: name, projectColor: color } = row;
  const { taskKey, taskTitle, taskType } = row;
  return {
    project: { key, name, color },
    task:
      taskKey !== null && taskTitle !== null && taskType !== null
        ? { key: taskKey, title: taskTitle, type: taskType }
        : null,
  };
}

/** Everyone in a project may record time on it, also people who only read along. */
export async function openWork(
  context: ActorContext,
  { projectKey, taskKey }: WorkTarget,
): Promise<WorkIds> {
  if (taskKey === null) {
    return { projectId: (await openProject(context, projectKey)).project.id, taskId: null };
  }
  const { task, project } = await openTask(context, taskKey);
  return { projectId: project.id, taskId: task.id };
}

/** Finds work without asking who may see it. For time that is already recorded on it. */
export async function findWork(
  database: Database,
  { projectKey, taskKey }: WorkTarget,
): Promise<WorkIds | undefined> {
  const [project] = await database
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.key, projectKey));
  if (!project) return undefined;
  if (taskKey === null) return { projectId: project.id, taskId: null };

  const { projectKey: prefix, number } = parseTaskKey(taskKey);
  const [found] = await database
    .select({ taskId: taskKeys.taskId })
    .from(taskKeys)
    .where(and(eq(taskKeys.projectKey, prefix), eq(taskKeys.number, number)));
  return found?.taskId ? { projectId: project.id, taskId: found.taskId } : undefined;
}
