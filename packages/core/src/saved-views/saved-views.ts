/** Saved views of a project: personal ones, and those shared with every member. */
import { and, asc, eq, or } from 'drizzle-orm';
import type { CreateSavedView, SavedView } from '@zensuite/contracts';
import { savedViews, users } from '@zensuite/db';
import { isPermitted } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { openProject } from '../projects/project-access.ts';

export async function listSavedViews(
  context: ActorContext,
  projectKey: string,
): Promise<SavedView[]> {
  const { database, actor } = context;
  const { project } = await openProject(context, projectKey);
  const rows = await database
    .select({
      id: savedViews.id,
      name: savedViews.name,
      owner: { id: users.id, fullName: users.fullName },
      isShared: savedViews.isShared,
      view: savedViews.view,
      search: savedViews.search,
    })
    .from(savedViews)
    .innerJoin(users, eq(users.id, savedViews.ownerId))
    .where(
      and(
        eq(savedViews.projectId, project.id),
        or(eq(savedViews.ownerId, actor.userId), eq(savedViews.isShared, true)),
      ),
    )
    .orderBy(asc(savedViews.name));
  return rows;
}

/** Sharing puts the view in front of the whole project, so it needs the right to edit tasks. */
export async function createSavedView(
  context: ActorContext,
  projectKey: string,
  view: CreateSavedView,
) {
  const { project } = await openProject(
    context,
    projectKey,
    view.isShared ? 'edit_tasks' : 'view_project',
  );
  await context.database
    .insert(savedViews)
    .values({ ...view, projectId: project.id, ownerId: context.actor.userId });
}

export async function removeSavedView(context: ActorContext, projectKey: string, viewId: string) {
  const { database, actor } = context;
  const { project, projectRole } = await openProject(context, projectKey);
  const canRemoveShared = isPermitted(actor, 'manage_project', { projectRole });
  const { rowCount } = await database
    .delete(savedViews)
    .where(
      and(
        eq(savedViews.id, viewId),
        eq(savedViews.projectId, project.id),
        or(
          eq(savedViews.ownerId, actor.userId),
          canRemoveShared ? eq(savedViews.isShared, true) : undefined,
        ),
      ),
    );
  if (!rowCount) throw new DomainError('not_found', 'This view no longer exists.');
}
