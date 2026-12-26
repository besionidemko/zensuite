/** Sprints as people read them: the open ones with capacity, progress, and past reports. */
import { and, desc, eq, exists, isNull, sql } from 'drizzle-orm';
import type {
  ActiveSprint,
  CompletedSprint,
  SprintProgress,
  SprintReport,
} from '@zensuite/contracts';
import {
  projectMembers,
  projects,
  sprintReports,
  sprints,
  tasks,
  workflowStatuses,
} from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { openProject } from '../projects/project-access.ts';
import { findSprint } from './sprint-access.ts';
import { loadSprintDays } from './sprint-snapshots.ts';
import { isDone, isInScope, loadCommitments, sumOfWork, taskWorkColumns } from './work-amounts.ts';

const VELOCITY_SPRINTS = 12;

/** For the burndown and burnup of the running sprint. */
export async function getSprintProgress(
  context: ActorContext,
  projectKey: string,
  sprintId: string,
): Promise<SprintProgress> {
  const { project } = await openProject(context, projectKey);
  const sprint = await findSprint(context.database, { projectId: project.id, sprintId });
  if (sprint.status !== 'active') {
    throw new DomainError('not_found', 'Only a running sprint has progress to follow.');
  }
  const [commitments, days] = await Promise.all([
    loadCommitments(context.database, sprintId),
    loadSprintDays(context.database, sprintId),
  ]);
  const { startDate, endDate } = sprint;
  return { startDate, endDate, committed: sumOfWork(commitments), days };
}

export async function getSprintReport(
  context: ActorContext,
  projectKey: string,
  sprintId: string,
): Promise<SprintReport> {
  const { project } = await openProject(context, projectKey);
  await findSprint(context.database, { projectId: project.id, sprintId });
  const [found] = await context.database
    .select({ report: sprintReports.report })
    .from(sprintReports)
    .where(eq(sprintReports.sprintId, sprintId));
  if (!found) throw new DomainError('not_found', 'This sprint has no report until it is closed.');
  return found.report;
}

/** The latest completed sprints, newest first, which together show the velocity. */
export async function listCompletedSprints(
  context: ActorContext,
  projectKey: string,
): Promise<CompletedSprint[]> {
  const { project } = await openProject(context, projectKey);
  const rows = await context.database
    .select({ report: sprintReports.report })
    .from(sprintReports)
    .innerJoin(sprints, eq(sprints.id, sprintReports.sprintId))
    .where(eq(sprints.projectId, project.id))
    .orderBy(desc(sprintReports.createdAt), desc(sprints.id))
    .limit(VELOCITY_SPRINTS);
  return rows.map(({ report }) => {
    const { id, name, goal, startDate, endDate, completedOn, committed, completed } = report;
    return { id, name, goal, startDate, endDate, completedOn, committed, completed };
  });
}

/** Running sprints of the projects the actor works in, for their home page. */
export function listActiveSprints({ database, actor }: ActorContext): Promise<ActiveSprint[]> {
  const isMember = and(
    eq(projectMembers.projectId, projects.id),
    eq(projectMembers.userId, actor.userId),
  );
  return database
    .select({
      id: sprints.id,
      name: sprints.name,
      goal: sprints.goal,
      startDate: sprints.startDate,
      endDate: sprints.endDate,
      projectKey: projects.key,
      projectName: projects.name,
      scope: taskWorkColumns(sql`${tasks.id} IS NOT NULL AND ${isInScope}`),
      done: taskWorkColumns(isDone),
    })
    .from(sprints)
    .innerJoin(projects, and(eq(projects.id, sprints.projectId), isNull(projects.deletedAt)))
    .leftJoin(tasks, and(eq(tasks.sprintId, sprints.id), isNull(tasks.deletedAt)))
    .leftJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(
      and(
        eq(sprints.status, 'active'),
        exists(
          database
            .select({ found: sql`1` })
            .from(projectMembers)
            .where(isMember),
        ),
      ),
    )
    .groupBy(sprints.id, projects.id)
    .orderBy(sprints.endDate, projects.key);
}
