/** Creates sprints, changes their plan and removes ones that never started. */
import { eq } from 'drizzle-orm';
import type { SaveSprint, UpdateSprint } from '@zensuite/contracts';
import { sprints, type Database } from '@zensuite/db';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { lockProject, openProject, type ProjectRow } from '../projects/project-access.ts';
import { lockOpenSprint } from './sprint-access.ts';
import { lockSprintWithTasks, moveSprintTasks } from './sprint-tasks.ts';

type SprintChangeScope = { transaction: Database; announce: Announce; project: ProjectRow };

/** Leads decide about sprints. Which tasks go into one is up to everyone who may edit tasks. */
export async function changeSprints<Result>(
  context: ActorContext,
  projectKey: string,
  apply: (scope: SprintChangeScope) => Promise<Result>,
): Promise<Result> {
  const { project: opened } = await openProject(context, projectKey, 'manage_project');
  return commitAndPublish(context, async (transaction, announce) => {
    const project = await lockProject(transaction, opened.id);
    const result = await apply({ transaction, announce, project });
    announce({
      audience: { projectId: project.id },
      event: { type: 'project.changed', projectKey: project.key },
    });
    return result;
  });
}

export function createSprint(context: ActorContext, projectKey: string, sprint: SaveSprint) {
  return changeSprints(context, projectKey, async ({ transaction, project }) => {
    const [created] = await transaction
      .insert(sprints)
      .values({ ...sprint, projectId: project.id })
      .returning({ id: sprints.id });
    if (!created) throw new Error('The sprint was not created.');
    return created;
  });
}

export function updateSprint(
  context: ActorContext,
  projectKey: string,
  sprintId: string,
  { version, sprint: values }: UpdateSprint,
) {
  return changeSprints(context, projectKey, async ({ transaction, project }) => {
    const sprint = await lockOpenSprint(transaction, { projectId: project.id, sprintId }, version);
    if (sprint.status === 'active' && values.startDate !== sprint.startDate) {
      throw new DomainError('invalid_request', 'The start of a running sprint cannot change.');
    }
    await transaction
      .update(sprints)
      .set({ ...values, version: sprint.version + 1 })
      .where(eq(sprints.id, sprint.id));
  });
}

/** Its tasks return to the backlog. */
export function deleteSprint(context: ActorContext, projectKey: string, sprintId: string) {
  return changeSprints(context, projectKey, async ({ transaction, announce, project }) => {
    const projectId = project.id;
    const sprint = await lockSprintWithTasks(transaction, { projectId, sprintId });
    if (sprint.status !== 'planned') {
      throw new DomainError('invalid_request', 'Close a running sprint instead of deleting it.');
    }
    const actorId = context.actor.userId;
    await moveSprintTasks(transaction, announce, { projectId, actorId, from: sprint, to: null });
    await transaction.delete(sprints).where(eq(sprints.id, sprint.id));
  });
}
