/** Saves a project's labels, components and milestones, each as one whole list. */
import { and, eq, notInArray } from 'drizzle-orm';
import type {
  ProjectDetail,
  SaveComponents,
  SaveLabels,
  SaveMilestones,
} from '@zensuite/contracts';
import { components, labels, milestones, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { changeProject } from './project-change.ts';

type ProjectList = typeof labels | typeof components | typeof milestones;
type ListEntry = { id?: string | undefined; name: string };

async function saveList(
  transaction: Database,
  projectId: string,
  table: ProjectList,
  entries: readonly ListEntry[],
) {
  const keptIds = entries.flatMap(({ id }) => id ?? []);
  await transaction
    .delete(table)
    .where(
      and(
        eq(table.projectId, projectId),
        keptIds.length > 0 ? notInArray(table.id, keptIds) : undefined,
      ),
    );
  for (const { id, ...values } of entries) {
    if (id === undefined) {
      await transaction.insert(table).values({ ...values, projectId });
      continue;
    }
    const { rowCount } = await transaction
      .update(table)
      .set(values)
      .where(and(eq(table.projectId, projectId), eq(table.id, id)));
    if (rowCount === 0) {
      throw new DomainError('invalid_request', `“${values.name}” no longer exists.`);
    }
  }
}

const saveInto =
  (table: ProjectList) =>
  (
    context: ActorContext,
    projectKey: string,
    { version, items }: { version: number; items: readonly ListEntry[] },
  ): Promise<ProjectDetail> =>
    changeProject(context, {
      projectKey,
      version,
      apply: (transaction, project) => saveList(transaction, project.id, table, items),
    });

export const saveLabels: (
  context: ActorContext,
  projectKey: string,
  change: SaveLabels,
) => Promise<ProjectDetail> = saveInto(labels);

export const saveComponents: (
  context: ActorContext,
  projectKey: string,
  change: SaveComponents,
) => Promise<ProjectDetail> = saveInto(components);

export const saveMilestones: (
  context: ActorContext,
  projectKey: string,
  change: SaveMilestones,
) => Promise<ProjectDetail> = saveInto(milestones);
