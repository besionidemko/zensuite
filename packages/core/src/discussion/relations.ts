/** Links between tasks. Each is stored once and shown on both tasks, from either side. */
import { and, eq, or } from 'drizzle-orm';
import type { CreateRelation, RelationKind, RelationType } from '@zensuite/contracts';
import { taskRelations } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { openTask } from '../tasks/task-access.ts';
import { announceDiscussion } from './announce-discussion.ts';
import { changeAroundTask } from './change-around-task.ts';

/** How each kind is stored. `isReversed` means the other task is the source. */
const storedKinds: Record<RelationKind, { type: RelationType; isReversed: boolean }> = {
  blocks: { type: 'blocks', isReversed: false },
  blocked_by: { type: 'blocks', isReversed: true },
  relates_to: { type: 'relates_to', isReversed: false },
  duplicates: { type: 'duplicates', isReversed: false },
  duplicated_by: { type: 'duplicates', isReversed: true },
};

export function relationKindSeenFrom(isSource: boolean, type: RelationType): RelationKind {
  if (isSource || type === 'relates_to') return type;
  return type === 'blocks' ? 'blocked_by' : 'duplicated_by';
}

export async function addRelation(
  context: ActorContext,
  taskKey: string,
  { kind, taskKey: otherKey }: CreateRelation,
) {
  // Both tasks show the link, so the actor must be able to see the other one.
  const other = await openTask(context, otherKey);
  const { type, isReversed } = storedKinds[kind];

  await changeAroundTask(context, taskKey, async ({ transaction, announce, access: { task } }) => {
    if (other.task.id === task.id) {
      throw new DomainError('invalid_request', 'A task cannot be linked to itself.');
    }
    const [sourceId, targetId] = isReversed ? [other.task.id, task.id] : [task.id, other.task.id];
    const [existing] = await transaction
      .select({ id: taskRelations.id })
      .from(taskRelations)
      .where(
        and(
          eq(taskRelations.type, type),
          or(
            and(eq(taskRelations.sourceId, sourceId), eq(taskRelations.targetId, targetId)),
            and(eq(taskRelations.sourceId, targetId), eq(taskRelations.targetId, sourceId)),
          ),
        ),
      );
    if (existing) {
      throw new DomainError('invalid_request', 'These tasks are already linked in this way.');
    }
    await transaction.insert(taskRelations).values({ type, sourceId, targetId });
    announceDiscussion(announce, { projectId: other.task.projectId, taskKey: other.key });
    // Not everyone who reads this history may know about tasks in other projects.
    const isSameProject = other.task.projectId === task.projectId;
    return { field: 'relation', after: isSameProject ? other.key : null };
  });
}

export function removeRelation(context: ActorContext, taskKey: string, relationId: string) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const { rowCount } = await transaction
      .delete(taskRelations)
      .where(
        and(
          eq(taskRelations.id, relationId),
          or(eq(taskRelations.sourceId, task.id), eq(taskRelations.targetId, task.id)),
        ),
      );
    if (!rowCount) throw new DomainError('not_found', 'This link no longer exists.');
    return undefined;
  });
}
