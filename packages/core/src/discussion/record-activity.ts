/** Adds entries to a task's history. Call it inside the transaction that makes the change. */
import type { ActivityField } from '@zensuite/contracts';
import { taskActivity, type Database } from '@zensuite/db';

export type ActivityChange = {
  field: ActivityField;
  before?: string | null;
  after?: string | null;
};

export async function recordActivity(
  transaction: Database,
  { taskId, actorId }: { taskId: string; actorId: string },
  changes: ActivityChange[],
) {
  if (changes.length === 0) return;
  await transaction.insert(taskActivity).values(
    changes.map(({ field, before = null, after = null }) => ({
      taskId,
      actorId,
      field,
      before,
      after,
    })),
  );
}
