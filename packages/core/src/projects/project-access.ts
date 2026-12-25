/** Finds a project for someone, treating projects they may not see as if they did not exist. */
import { and, eq, exists, isNull, sql, type SQL } from 'drizzle-orm';
import type { ProjectRole } from '@zensuite/contracts';
import { projectMembers, projects, type Database } from '@zensuite/db';
import type { Actor } from '../access/actor.ts';
import { isPermitted, requirePermission } from '../access/is-permitted.ts';
import type { PermissionAction } from '../access/role-permissions.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';

export type ProjectRow = typeof projects.$inferSelect;
export type ProjectAccess = { project: ProjectRow; projectRole: ProjectRole | undefined };

export const projectNotFound = () =>
  new DomainError('not_found', 'This project does not exist, or you are not a member of it.');

function isMemberOfProject({ database, actor }: ActorContext, role?: ProjectRole) {
  return exists(
    database
      .select({ found: sql`1` })
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projects.id),
          eq(projectMembers.userId, actor.userId),
          role ? eq(projectMembers.role, role) : undefined,
        ),
      ),
  );
}

/** Limits a query on projects to those the actor may see. Admins see every project. */
export function visibleProjects(context: ActorContext): SQL | undefined {
  return isPermitted(context.actor, 'view_project') ? undefined : isMemberOfProject(context);
}

/** Nothing means every project, including ones that do not exist yet. */
export async function findVisibleProjectIds(
  database: Database,
  actor: Actor,
): Promise<Set<string> | undefined> {
  if (isPermitted(actor, 'view_project')) return undefined;
  const rows = await database
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, actor.userId));
  return new Set(rows.map((row) => row.projectId));
}

/** Limits a query on projects to those whose settings the actor may change. */
export function manageableProjects(context: ActorContext): SQL | undefined {
  return isPermitted(context.actor, 'manage_project')
    ? undefined
    : isMemberOfProject(context, 'lead');
}

export async function findProjectRole(database: Database, projectId: string, userId: string) {
  const [member] = await database
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)));
  return member?.role;
}

/** Also finds projects in the trash. Prefer `openProject` unless that is what you need. */
export async function openProjectEvenDeleted(
  { database, actor }: ActorContext,
  projectKey: string,
  action: PermissionAction = 'view_project',
): Promise<ProjectAccess> {
  const [project] = await database.select().from(projects).where(eq(projects.key, projectKey));
  if (!project) throw projectNotFound();

  const projectRole = await findProjectRole(database, project.id, actor.userId);
  if (!isPermitted(actor, 'view_project', { projectRole })) throw projectNotFound();
  requirePermission(actor, action, { projectRole });
  return { project, projectRole };
}

export async function openProject(
  context: ActorContext,
  projectKey: string,
  action?: PermissionAction,
): Promise<ProjectAccess> {
  const access = await openProjectEvenDeleted(context, projectKey, action);
  if (access.project.deletedAt) throw projectNotFound();
  return access;
}

/** Holds the project until the transaction ends, so numbers and ranks are handed out one by one. */
export async function lockProject(transaction: Database, projectId: string) {
  const [project] = await transaction
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)))
    .for('update');
  if (!project) throw projectNotFound();
  return project;
}
