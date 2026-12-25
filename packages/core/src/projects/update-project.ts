/** Changes a project's own fields: name, description, color, status, client and dates. */
import { eq } from 'drizzle-orm';
import type { ProjectDetail, UpdateProject } from '@zensuite/contracts';
import { clients, projects, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { providedValues } from '../provided-values.ts';
import { changeProject } from './project-change.ts';

/** Clients are remembered by name, so projects for the same client stay connected. */
async function findOrAddClient(database: Database, name: string) {
  await database.insert(clients).values({ name }).onConflictDoNothing({ target: clients.name });
  const [client] = await database
    .select({ id: clients.id })
    .from(clients)
    .where(eq(clients.name, name));
  if (!client) throw new Error('The client was neither found nor added.');
  return client.id;
}

export function requireDatesInOrder(startDate: string | null, endDate: string | null) {
  if (startDate !== null && endDate !== null && endDate < startDate) {
    throw new DomainError('invalid_request', 'The end date is before the start date.');
  }
}

export function updateProject(
  context: ActorContext,
  projectKey: string,
  { version, client, ...fields }: UpdateProject,
): Promise<ProjectDetail> {
  return changeProject(context, {
    projectKey,
    version,
    apply: async (transaction, project) => {
      const values: Partial<typeof projects.$inferInsert> = providedValues(fields);
      if (client !== undefined) {
        values.clientId = client === null ? null : await findOrAddClient(transaction, client);
      }
      const { startDate = project.startDate, endDate = project.endDate } = values;
      requireDatesInOrder(startDate, endDate);
      if (Object.keys(values).length > 0) {
        await transaction.update(projects).set(values).where(eq(projects.id, project.id));
      }
    },
  });
}
