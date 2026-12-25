/** Shared steps for changing a project: permission, locking, version, and telling open browsers. */
import { eq } from 'drizzle-orm';
import type { ProjectDetail } from '@zensuite/contracts';
import { projects, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { getProject } from './get-project.ts';
import { lockProject, openProject, type ProjectRow } from './project-access.ts';

type ProjectChange = {
  projectKey: string;
  /** Leave out for changes that cannot overwrite a colleague's work. */
  version?: number;
  apply: (transaction: Database, project: ProjectRow) => Promise<void>;
};

export async function changeProject(
  context: ActorContext,
  { projectKey, version, apply }: ProjectChange,
): Promise<ProjectDetail> {
  const { project: opened } = await openProject(context, projectKey, 'manage_project');

  await context.database.transaction(async (transaction) => {
    const project = await lockProject(transaction, opened.id);
    if (version !== undefined && project.version !== version) {
      throw new DomainError(
        'stale_version',
        'Someone else changed this project. Review the latest version and try again.',
      );
    }
    await apply(transaction, project);
    await transaction
      .update(projects)
      .set({ version: project.version + 1, updatedAt: new Date() })
      .where(eq(projects.id, project.id));
  });
  context.publish({
    audience: { projectId: opened.id },
    event: { type: 'project.changed', projectKey },
  });
  return getProject(context, projectKey);
}
