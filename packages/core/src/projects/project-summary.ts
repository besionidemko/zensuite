/** Loads projects in the shape lists and cards show. */
import { and, count, eq, isNull, sql, type SQL } from 'drizzle-orm';
import type { ProjectSummary } from '@zensuite/contracts';
import { clients, projectMembers, projects, tasks, users, type Database } from '@zensuite/db';

export async function loadProjectSummaries(
  database: Database,
  condition: SQL | undefined,
): Promise<ProjectSummary[]> {
  const taskCounts = database
    .select({
      open: sql<number>`count(*) FILTER (WHERE ${tasks.finishedAt} IS NULL)::int`.as('open'),
      finished: count(tasks.finishedAt).as('finished'),
    })
    .from(tasks)
    .where(and(eq(tasks.projectId, projects.id), isNull(tasks.deletedAt)))
    .as('task_counts');

  return database
    .select({
      id: projects.id,
      key: projects.key,
      name: projects.name,
      description: projects.description,
      color: projects.color,
      status: projects.status,
      client: clients.name,
      startDate: projects.startDate,
      endDate: projects.endDate,
      lead: { id: users.id, fullName: users.fullName },
      openTaskCount: taskCounts.open,
      finishedTaskCount: taskCounts.finished,
      version: projects.version,
    })
    .from(projects)
    .innerJoin(
      projectMembers,
      and(eq(projectMembers.projectId, projects.id), eq(projectMembers.role, 'lead')),
    )
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .crossJoinLateral(taskCounts)
    .leftJoin(clients, eq(clients.id, projects.clientId))
    .where(condition)
    .orderBy(sql`${projects.name} COLLATE "und-x-icu"`, projects.id);
}
