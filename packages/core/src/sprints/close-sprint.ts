/** Closes the running sprint: writes its report, then moves unfinished tasks on. */
import { eq, isNull } from 'drizzle-orm';
import type { CloseSprint } from '@zensuite/contracts';
import { sprintReports, sprints, tasks, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { buildSprintReport } from './build-report.ts';
import { changeSprints } from './change-sprint.ts';
import { lockOpenSprint } from './sprint-access.ts';
import { lockSprintWithTasks, moveSprintTasks } from './sprint-tasks.ts';
import { takeSprintSnapshots } from './sprint-snapshots.ts';

async function findNextSprint(transaction: Database, projectId: string, sprintId: string | null) {
  if (sprintId === null) return null;
  const next = await lockOpenSprint(transaction, { projectId, sprintId });
  if (next.status !== 'planned') {
    throw new DomainError('invalid_request', 'Choose a sprint that has not started yet.');
  }
  return next;
}

export function closeSprint(
  context: ActorContext,
  projectKey: string,
  sprintId: string,
  { version, moveUnfinishedTo }: CloseSprint,
) {
  return changeSprints(context, projectKey, async ({ transaction, announce, project }) => {
    const projectId = project.id;
    const sprint = await lockSprintWithTasks(transaction, { projectId, sprintId }, version);
    if (sprint.status !== 'active') {
      throw new DomainError('invalid_request', 'Only a running sprint can be closed.');
    }
    const next = await findNextSprint(transaction, projectId, moveUnfinishedTo);

    await takeSprintSnapshots(transaction);
    const report = await buildSprintReport(transaction, sprint, next?.name ?? null);
    await transaction.insert(sprintReports).values({ sprintId, report });
    await transaction
      .update(sprints)
      .set({ status: 'completed', version: sprint.version + 1 })
      .where(eq(sprints.id, sprint.id));
    await moveSprintTasks(
      transaction,
      announce,
      { projectId, actorId: context.actor.userId, from: sprint, to: next },
      isNull(tasks.finishedAt),
    );
  });
}
