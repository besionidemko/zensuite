/** Reads and replaces the labels on a task. */
import { eq } from 'drizzle-orm';
import { labels, taskLabels, type Database } from '@zensuite/db';
import type { ActivityChange } from '../discussion/record-activity.ts';
import { describeLabels } from './describe-changes.ts';
import { requireListEntries } from './task-references.ts';

export async function findLabelIds(database: Database, taskId: string) {
  const rows = await database
    .select({ labelId: taskLabels.labelId })
    .from(taskLabels)
    .where(eq(taskLabels.taskId, taskId));
  return rows.map((row) => row.labelId);
}

const isSameSet = (first: readonly string[], second: readonly string[]) =>
  first.length === second.length && first.every((value) => second.includes(value));

/** Returns the history entry, or nothing when the labels stay the same. */
export async function replaceLabels(
  transaction: Database,
  { taskId, projectId }: { taskId: string; projectId: string },
  requestedIds: readonly string[],
): Promise<ActivityChange | undefined> {
  const next = [...new Set(requestedIds)];
  const previous = await findLabelIds(transaction, taskId);
  if (isSameSet(previous, next)) return undefined;

  await requireListEntries(transaction, projectId, labels, next);
  await transaction.delete(taskLabels).where(eq(taskLabels.taskId, taskId));
  if (next.length > 0) {
    await transaction.insert(taskLabels).values(next.map((labelId) => ({ taskId, labelId })));
  }
  return {
    field: 'labels',
    before: await describeLabels(transaction, previous),
    after: await describeLabels(transaction, next),
  };
}
