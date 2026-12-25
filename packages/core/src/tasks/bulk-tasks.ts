/** Changes many tasks at once. Tasks a colleague changed meanwhile are skipped and reported. */
import type { BulkResult, BulkUpdate, TaskSummary, TaskVersion } from '@zensuite/contracts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { changeTask } from './task-change.ts';
import { findLabelIds } from './task-labels.ts';
import { trashTask } from './task-trash.ts';
import { applyTaskChanges } from './update-task.ts';

/** Each change needs a database connection, and other requests need some too. */
const CHANGES_AT_ONCE = 5;

/** Anything else, such as a missing permission or an unknown status, fails the whole request. */
const isSkippable = (error: unknown) =>
  error instanceof DomainError && ['stale_version', 'not_found'].includes(error.code);

async function changeEach<Result>(
  tasks: readonly TaskVersion[],
  change: (task: TaskVersion) => Promise<Result>,
) {
  const changed: Result[] = [];
  const failedKeys: string[] = [];
  const changeOrSkip = async (task: TaskVersion) => {
    try {
      changed.push(await change(task));
    } catch (error) {
      if (!isSkippable(error)) throw error;
      failedKeys.push(task.key);
    }
  };
  for (let start = 0; start < tasks.length; start += CHANGES_AT_ONCE) {
    await Promise.all(tasks.slice(start, start + CHANGES_AT_ONCE).map(changeOrSkip));
  }
  return { changed, failedKeys };
}

export async function updateTasks(
  context: ActorContext,
  { tasks, changes: { addLabelId, removeLabelId, ...values } }: BulkUpdate,
): Promise<BulkResult> {
  const changesLabels = addLabelId !== undefined || removeLabelId !== undefined;

  const { changed, failedKeys } = await changeEach<TaskSummary>(tasks, ({ key, version }) =>
    changeTask(context, key, version, async (scope) => {
      if (!changesLabels) {
        await applyTaskChanges(scope, values);
        return;
      }
      const current = await findLabelIds(scope.transaction, scope.task.id);
      const kept = current.filter((id) => id !== removeLabelId);
      const labelIds = addLabelId === undefined ? kept : [...kept, addLabelId];
      await applyTaskChanges(scope, { ...values, labelIds });
    }),
  );
  return { updated: changed, failedKeys };
}

export async function trashTasks(context: ActorContext, tasks: readonly TaskVersion[]) {
  const { failedKeys } = await changeEach(tasks, ({ key, version }) =>
    trashTask(context, key, version),
  );
  return { failedKeys };
}
