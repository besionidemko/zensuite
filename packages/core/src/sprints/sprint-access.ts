/** Finds a sprint inside a project the actor may see, and holds it while it changes. */
import { and, eq } from 'drizzle-orm';
import { sprints, type Database } from '@zensuite/db';
import { DomainError } from '../domain-error.ts';

export type SprintRow = typeof sprints.$inferSelect;
type SprintInProject = { projectId: string; sprintId: string };

const isSprint = ({ projectId, sprintId }: SprintInProject) =>
  and(eq(sprints.projectId, projectId), eq(sprints.id, sprintId));

const sprintNotFound = () =>
  new DomainError('not_found', 'This sprint does not exist, or you may not see it.');

const sprintCompleted = () =>
  new DomainError('sprint_completed', 'This sprint is completed and cannot change anymore.');

export async function findSprint(database: Database, place: SprintInProject) {
  const [sprint] = await database.select().from(sprints).where(isSprint(place));
  if (!sprint) throw sprintNotFound();
  return sprint;
}

/** Holds the sprint until the transaction ends and refuses to overwrite a colleague's change. */
export async function lockOpenSprint(
  transaction: Database,
  place: SprintInProject,
  version?: number,
): Promise<SprintRow> {
  const [sprint] = await transaction.select().from(sprints).where(isSprint(place)).for('update');
  if (!sprint) throw sprintNotFound();
  if (sprint.status === 'completed') throw sprintCompleted();
  if (version !== undefined && sprint.version !== version) {
    throw new DomainError(
      'stale_version',
      'Someone else changed this sprint. Review the latest version and try again.',
    );
  }
  return sprint;
}

/** Tasks may join a sprint until it closes. Holding it makes the closing wait for them. */
export async function requireOpenSprint(transaction: Database, place: SprintInProject) {
  const [sprint] = await transaction.select().from(sprints).where(isSprint(place)).for('share');
  if (!sprint) throw new DomainError('invalid_request', 'This sprint is not part of the project.');
  if (sprint.status === 'completed') throw sprintCompleted();
}

export async function hasSprintClosed(database: Database, sprintId: string) {
  const isClosed = and(eq(sprints.id, sprintId), eq(sprints.status, 'completed'));
  return (await database.$count(sprints, isClosed)) > 0;
}
