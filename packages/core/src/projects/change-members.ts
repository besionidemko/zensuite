/** Adds and removes project members, always keeping exactly one lead. */
import { and, eq } from 'drizzle-orm';
import type { ProjectDetail, ProjectRole } from '@zensuite/contracts';
import { projectMembers, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { requireActiveUser } from './create-project.ts';
import { getProject } from './get-project.ts';
import { findProjectRole, openProject } from './project-access.ts';
import { changeProject } from './project-change.ts';

const membership = (projectId: string, userId: string) =>
  and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId));

const leadRequired = () =>
  new DomainError('lead_required', 'A project needs a lead. Make someone else the lead first.');

async function demoteCurrentLead(transaction: Database, projectId: string) {
  await transaction
    .update(projectMembers)
    .set({ role: 'contributor' })
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.role, 'lead')));
}

export async function setMemberRole(
  context: ActorContext,
  projectKey: string,
  { userId, role }: { userId: string; role: ProjectRole },
): Promise<ProjectDetail> {
  await changeProject(context, {
    projectKey,
    apply: async (transaction, project) => {
      const currentRole = await findProjectRole(transaction, project.id, userId);
      if (currentRole === role) return;
      if (currentRole === 'lead') throw leadRequired();
      if (currentRole === undefined) await requireActiveUser(transaction, userId);
      if (role === 'lead') await demoteCurrentLead(transaction, project.id);
      await transaction
        .insert(projectMembers)
        .values({ projectId: project.id, userId, role })
        .onConflictDoUpdate({
          target: [projectMembers.projectId, projectMembers.userId],
          set: { role },
        });
    },
  });
  context.publish({ accessChangedFor: userId });
  return getProject(context, projectKey);
}

/** People keep their assigned tasks when they leave, so nobody's work silently loses its owner. */
export async function removeMember(context: ActorContext, projectKey: string, userId: string) {
  const { project } = await openProject(context, projectKey, 'manage_project');
  await context.database.transaction(async (transaction) => {
    const [member] = await transaction
      .select({ role: projectMembers.role })
      .from(projectMembers)
      .where(membership(project.id, userId))
      .for('update');
    if (!member) throw new DomainError('not_found', 'This person is not a member of the project.');
    if (member.role === 'lead') throw leadRequired();
    await transaction.delete(projectMembers).where(membership(project.id, userId));
  });
  context.publish({ accessChangedFor: userId });
  context.publish({
    audience: { projectId: project.id },
    event: { type: 'project.changed', projectKey },
  });
}
