/** The checklist inside a task. */
import { and, eq, sql } from 'drizzle-orm';
import type { UpdateChecklistItem } from '@zensuite/contracts';
import { checklistItems, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { providedValues } from '../provided-values.ts';
import { changeAroundTask } from './change-around-task.ts';

type ItemPath = { taskKey: string; itemId: string };

async function findItem(transaction: Database, taskId: string, itemId: string) {
  const [item] = await transaction
    .select()
    .from(checklistItems)
    .where(and(eq(checklistItems.id, itemId), eq(checklistItems.taskId, taskId)))
    .for('update');
  if (!item) throw new DomainError('not_found', 'This checklist item no longer exists.');
  return item;
}

export function addChecklistItem(context: ActorContext, taskKey: string, text: string) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const nextPosition = sql`(
      SELECT coalesce(max(position), 0) + 1 FROM checklist_items WHERE task_id = ${task.id}
    )`;
    await transaction
      .insert(checklistItems)
      .values({ taskId: task.id, text, position: nextPosition });
    return { field: 'checklist', after: text };
  });
}

export function updateChecklistItem(
  context: ActorContext,
  { taskKey, itemId }: ItemPath,
  changes: UpdateChecklistItem,
) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const item = await findItem(transaction, task.id, itemId);
    const values = providedValues(changes);
    if (Object.keys(values).length === 0) return undefined;
    await transaction.update(checklistItems).set(values).where(eq(checklistItems.id, itemId));
    // Ticking an item is progress, not a change of plan, so the history leaves it out.
    return values.text !== undefined && values.text !== item.text
      ? { field: 'checklist', before: item.text, after: values.text }
      : undefined;
  });
}

export function removeChecklistItem(context: ActorContext, { taskKey, itemId }: ItemPath) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const item = await findItem(transaction, task.id, itemId);
    await transaction.delete(checklistItems).where(eq(checklistItems.id, itemId));
    return { field: 'checklist', before: item.text };
  });
}
