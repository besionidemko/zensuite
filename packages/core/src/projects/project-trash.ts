/** Moves projects to the trash and brings them back within 30 days. */
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import type { TrashedProject } from '@zensuite/contracts';
import { projects } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { manageableProjects, openProjectEvenDeleted } from './project-access.ts';

async function setDeletedAt(context: ActorContext, projectKey: string, deletedAt: Date | null) {
  const { project } = await openProjectEvenDeleted(context, projectKey, 'manage_project');
  await context.database.update(projects).set({ deletedAt }).where(eq(projects.id, project.id));
  context.publish({
    audience: { projectId: project.id },
    event: { type: 'project.changed', projectKey },
  });
}

export const deleteProject = (context: ActorContext, projectKey: string) =>
  setDeletedAt(context, projectKey, new Date());

export const restoreProject = (context: ActorContext, projectKey: string) =>
  setDeletedAt(context, projectKey, null);

/** Only projects the actor could restore. */
export async function listTrashedProjects(context: ActorContext): Promise<TrashedProject[]> {
  const rows = await context.database
    .select({ key: projects.key, name: projects.name, deletedAt: projects.deletedAt })
    .from(projects)
    .where(and(isNotNull(projects.deletedAt), manageableProjects(context)))
    .orderBy(desc(projects.deletedAt));
  return rows.flatMap(({ deletedAt, ...project }) =>
    deletedAt ? [{ ...project, deletedAt: deletedAt.toISOString() }] : [],
  );
}
