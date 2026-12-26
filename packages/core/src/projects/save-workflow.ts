/** Saves a project's workflow, moving tasks out of statuses that were removed. */
import { and, eq, sql } from 'drizzle-orm';
import {
  finishedCategories,
  type ProjectDetail,
  type SaveWorkflow,
  type WorkflowStatus,
} from '@zensuite/contracts';
import { sprints, tasks, workflowStatuses, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { loadStatuses } from './get-project.ts';
import { changeProject } from './project-change.ts';

type SavedStatuses = SaveWorkflow['statuses'];

async function saveStatuses(transaction: Database, projectId: string, statuses: SavedStatuses) {
  for (const [position, { id, ...values }] of statuses.entries()) {
    if (id === undefined) {
      await transaction.insert(workflowStatuses).values({ ...values, position, projectId });
      continue;
    }
    const { rowCount } = await transaction
      .update(workflowStatuses)
      .set({ ...values, position })
      .where(and(eq(workflowStatuses.projectId, projectId), eq(workflowStatuses.id, id)));
    if (rowCount === 0) {
      throw new DomainError('invalid_request', `The status “${values.name}” no longer exists.`);
    }
  }
}

/** Refuses to leave tasks behind: a status in use needs another one to take its tasks. */
async function removeStatus(
  transaction: Database,
  status: WorkflowStatus,
  replacementId: string | undefined,
) {
  const tasksInStatus = eq(tasks.statusId, status.id);
  if ((await transaction.$count(tasks, tasksInStatus)) > 0) {
    if (replacementId === undefined) {
      throw new DomainError(
        'invalid_request',
        `Choose where the tasks in “${status.name}” should go.`,
      );
    }
    await transaction
      .update(tasks)
      .set({ statusId: replacementId, version: sql`${tasks.version} + 1` })
      .where(tasksInStatus);
  }
  await transaction.delete(workflowStatuses).where(eq(workflowStatuses.id, status.id));
}

/** A status may have moved between finished and unfinished, which decides when its tasks ended. */
async function updateFinishedTimes(transaction: Database, projectId: string) {
  const finished = sql.join(
    finishedCategories.map((category) => sql`${category}`),
    sql`, `,
  );
  await transaction.execute(sql`
    UPDATE ${tasks}
    SET finished_at = CASE WHEN ${workflowStatuses.category} IN (${finished}) THEN now() END
    FROM ${workflowStatuses}
    WHERE ${workflowStatuses.id} = ${tasks.statusId}
      AND ${tasks.projectId} = ${projectId}
      AND (${tasks.finishedAt} IS NOT NULL) <> (${workflowStatuses.category} IN (${finished}))
  `);
}

/** Tasks that are open again cannot stay in a sprint that is over. */
async function leaveClosedSprints(transaction: Database, projectId: string) {
  await transaction.execute(sql`
    UPDATE ${tasks}
    SET sprint_id = NULL
    FROM ${sprints}
    WHERE ${sprints.id} = ${tasks.sprintId}
      AND ${sprints.status} = 'completed'
      AND ${tasks.projectId} = ${projectId}
      AND ${tasks.finishedAt} IS NULL
  `);
}

export function saveWorkflow(
  context: ActorContext,
  projectKey: string,
  { version, statuses, replacements }: SaveWorkflow,
): Promise<ProjectDetail> {
  return changeProject(context, {
    projectKey,
    version,
    apply: async (transaction, project) => {
      const keptIds = new Set(statuses.map((status) => status.id));
      const existing = await loadStatuses(transaction, project.id);
      const removed = existing.filter((status) => !keptIds.has(status.id));

      await saveStatuses(transaction, project.id, statuses);
      for (const status of removed) {
        const replacementId = replacements[status.id];
        const isUsable = replacementId !== undefined && keptIds.has(replacementId);
        await removeStatus(transaction, status, isUsable ? replacementId : undefined);
      }
      await updateFinishedTimes(transaction, project.id);
      await leaveClosedSprints(transaction, project.id);
    },
  });
}
