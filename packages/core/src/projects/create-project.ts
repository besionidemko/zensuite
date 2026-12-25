/** Creates a project with its lead and a workflow that is ready to use. */
import { and, eq } from 'drizzle-orm';
import type { CreateProject, ProjectDetail } from '@zensuite/contracts';
import {
  defaultWorkflow,
  projectMembers,
  projects,
  taskKeys,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { getProject } from './get-project.ts';

const keyTaken = () =>
  new DomainError('project_key_taken', 'Another project uses, or used, this key. Choose another.');

/** A key stays reserved after its project is gone, because old task links still use it. */
async function requireUnusedKey(database: Database, key: string) {
  const [used] = await database
    .select({ number: taskKeys.number })
    .from(taskKeys)
    .where(eq(taskKeys.projectKey, key))
    .limit(1);
  if (used) throw keyTaken();
}

export async function requireActiveUser(database: Database, userId: string) {
  const [user] = await database
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.status, 'active')));
  if (!user) throw new DomainError('not_found', 'This person does not exist or has left.');
}

/** Everything a project needs to work, for people and for sample data alike. */
export async function insertProject(
  database: Database,
  { leadId, ...values }: Omit<CreateProject, 'leadId'> & { leadId: string },
) {
  await requireUnusedKey(database, values.key);
  const [project] = await database
    .insert(projects)
    .values(values)
    .onConflictDoNothing({ target: projects.key })
    .returning();
  if (!project) throw keyTaken();

  await database
    .insert(workflowStatuses)
    .values(
      defaultWorkflow.map((status, position) => ({ ...status, position, projectId: project.id })),
    );
  await database
    .insert(projectMembers)
    .values({ projectId: project.id, userId: leadId, role: 'lead' });
  return project;
}

export async function createProject(
  context: ActorContext,
  { leadId = context.actor.userId, ...values }: CreateProject,
): Promise<ProjectDetail> {
  const { database, actor, publish } = context;
  requirePermission(actor, 'create_projects');

  await database.transaction(async (transaction) => {
    await requireActiveUser(transaction, leadId);
    const project = await insertProject(transaction, { ...values, leadId });
    if (leadId === actor.userId) return;
    // Whoever creates a project for someone else can still work in it.
    await transaction
      .insert(projectMembers)
      .values({ projectId: project.id, userId: actor.userId, role: 'contributor' });
  });
  for (const userId of new Set([actor.userId, leadId])) publish({ accessChangedFor: userId });
  return getProject(context, values.key);
}
