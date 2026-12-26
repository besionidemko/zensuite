/** Starts a planned sprint and records what the team commits to. */
import { and, eq, isNull, sql } from 'drizzle-orm';
import { companyDayOf, hasSensibleLength, type StartSprint } from '@zensuite/contracts';
import {
  projects,
  sprintCommitments,
  sprints,
  tasks,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { taskKeyColumn } from '../tasks/task-key.ts';
import { changeSprints } from './change-sprint.ts';
import { lockSprintWithTasks } from './sprint-tasks.ts';
import { takeSprintSnapshots } from './sprint-snapshots.ts';
import { isInScope } from './work-amounts.ts';

async function recordCommitments(transaction: Database, sprintId: string) {
  await transaction.insert(sprintCommitments).select(
    transaction
      .select({
        sprintId: sql`${tasks.sprintId}`.as('sprint_id'),
        taskId: sql`${tasks.id}`.as('task_id'),
        taskKey: sql`${taskKeyColumn}`.as('task_key'),
        title: tasks.title,
        points: tasks.points,
        estimateMinutes: tasks.estimateMinutes,
      })
      .from(tasks)
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
      .where(and(eq(tasks.sprintId, sprintId), isNull(tasks.deletedAt), isInScope)),
  );
}

/** A sprint starts today, whatever day was planned, because its commitment is recorded today. */
export function startSprint(
  context: ActorContext,
  projectKey: string,
  sprintId: string,
  { version, endDate }: StartSprint,
) {
  return changeSprints(context, projectKey, async ({ transaction, project }) => {
    const projectId = project.id;
    const sprint = await lockSprintWithTasks(transaction, { projectId, sprintId }, version);
    const isActive = and(eq(sprints.projectId, projectId), eq(sprints.status, 'active'));
    if ((await transaction.$count(sprints, isActive)) > 0) {
      throw new DomainError('sprint_already_active', 'Close the running sprint first.');
    }
    const startDate = companyDayOf(new Date());
    if (!hasSensibleLength({ startDate, endDate })) {
      throw new DomainError('invalid_request', 'The sprint must end within three months.');
    }
    await transaction
      .update(sprints)
      .set({ status: 'active', startDate, endDate, version: sprint.version + 1 })
      .where(eq(sprints.id, sprint.id));
    await recordCommitments(transaction, sprint.id);
    await takeSprintSnapshots(transaction);
  });
}
