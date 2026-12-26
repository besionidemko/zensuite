/** One project with its members, workflow and lists, and what the reader may do in it. */
import { asc, desc, eq, sql } from 'drizzle-orm';
import type { ProjectDetail } from '@zensuite/contracts';
import {
  components,
  labels,
  milestones,
  projectMembers,
  projects,
  sprints,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { isPermitted } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { openProject, projectNotFound } from './project-access.ts';
import { loadProjectSummaries } from './project-summary.ts';

export function loadStatuses(database: Database, projectId: string) {
  return database
    .select({
      id: workflowStatuses.id,
      name: workflowStatuses.name,
      category: workflowStatuses.category,
      wipLimit: workflowStatuses.wipLimit,
    })
    .from(workflowStatuses)
    .where(eq(workflowStatuses.projectId, projectId))
    .orderBy(asc(workflowStatuses.position));
}

function loadMembers(database: Database, projectId: string) {
  return database
    .select({ id: users.id, fullName: users.fullName, role: projectMembers.role })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(eq(projectMembers.projectId, projectId))
    .orderBy(asc(projectMembers.role), sql`${users.fullName} COLLATE "und-x-icu"`);
}

function loadLists(database: Database, projectId: string) {
  return Promise.all([
    database
      .select({ id: labels.id, name: labels.name, color: labels.color })
      .from(labels)
      .where(eq(labels.projectId, projectId))
      .orderBy(asc(labels.name)),
    database
      .select({ id: components.id, name: components.name })
      .from(components)
      .where(eq(components.projectId, projectId))
      .orderBy(asc(components.name)),
    database
      .select({ id: milestones.id, name: milestones.name, dueDate: milestones.dueDate })
      .from(milestones)
      .where(eq(milestones.projectId, projectId))
      .orderBy(asc(milestones.dueDate), asc(milestones.name)),
    database
      .select({
        id: sprints.id,
        name: sprints.name,
        status: sprints.status,
        startDate: sprints.startDate,
        endDate: sprints.endDate,
      })
      .from(sprints)
      .where(eq(sprints.projectId, projectId))
      .orderBy(desc(sprints.startDate), desc(sprints.id)),
  ]);
}

export async function getProject(
  context: ActorContext,
  projectKey: string,
): Promise<ProjectDetail> {
  const { database, actor } = context;
  const { project, projectRole } = await openProject(context, projectKey);

  const [[summary], members, statuses, [labelList, componentList, milestoneList, sprintList]] =
    await Promise.all([
      loadProjectSummaries(database, eq(projects.id, project.id)),
      loadMembers(database, project.id),
      loadStatuses(database, project.id),
      loadLists(database, project.id),
    ]);
  if (!summary) throw projectNotFound();

  return {
    ...summary,
    members,
    statuses,
    labels: labelList,
    components: componentList,
    milestones: milestoneList,
    sprints: sprintList,
    permissions: {
      editTasks: isPermitted(actor, 'edit_tasks', { projectRole }),
      manage: isPermitted(actor, 'manage_project', { projectRole }),
    },
  };
}
