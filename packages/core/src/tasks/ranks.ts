/** Finds a rank for a task's place in its project. Lock the project first. */
import { and, asc, desc, eq, gt, lt, ne } from 'drizzle-orm';
import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';
import type { TaskPlace } from '@zensuite/contracts';
import { taskKeys, tasks, type Database } from '@zensuite/db';
import { DomainError } from '../domain-error.ts';
import { parseTaskKey } from './task-key.ts';

async function findFirstRank(transaction: Database, projectId: string) {
  const [first] = await transaction
    .select({ rank: tasks.rank })
    .from(tasks)
    .where(eq(tasks.projectId, projectId))
    .orderBy(asc(tasks.rank))
    .limit(1);
  return first?.rank ?? null;
}

/** New tasks go on top, where people see what they just created. */
export async function ranksAtTop(transaction: Database, projectId: string, count: number) {
  return generateNKeysBetween(null, await findFirstRank(transaction, projectId), count);
}

export async function rankAtPlace(
  transaction: Database,
  { projectId, taskId }: { projectId: string; taskId: string },
  place: TaskPlace,
) {
  const isAfter = 'after' in place;
  const neighborKey = parseTaskKey(isAfter ? place.after : place.before);
  const [neighbor] = await transaction
    .select({ id: tasks.id, rank: tasks.rank })
    .from(taskKeys)
    .innerJoin(tasks, eq(tasks.id, taskKeys.taskId))
    .where(
      and(
        eq(taskKeys.projectKey, neighborKey.projectKey),
        eq(taskKeys.number, neighborKey.number),
        eq(tasks.projectId, projectId),
      ),
    );
  if (!neighbor || neighbor.id === taskId) {
    throw new DomainError('invalid_request', 'The task next to this one is no longer there.');
  }

  const [other] = await transaction
    .select({ rank: tasks.rank })
    .from(tasks)
    .where(
      and(
        eq(tasks.projectId, projectId),
        ne(tasks.id, taskId),
        isAfter ? gt(tasks.rank, neighbor.rank) : lt(tasks.rank, neighbor.rank),
      ),
    )
    .orderBy(isAfter ? asc(tasks.rank) : desc(tasks.rank))
    .limit(1);
  const otherRank = other?.rank ?? null;
  return isAfter
    ? generateKeyBetween(neighbor.rank, otherRank)
    : generateKeyBetween(otherRank, neighbor.rank);
}
