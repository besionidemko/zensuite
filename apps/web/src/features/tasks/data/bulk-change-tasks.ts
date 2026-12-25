/** Changes many tasks at once and offers to undo it. */
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MAXIMUM_BULK_TASKS, type BulkResult, type TaskSummary } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData } from '../../../api/api-client.ts';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { inGroupsOf } from './in-groups-of.ts';
import { applySavedTask, refreshFilteredLists } from './task-cache.ts';
import { undoGroupsOf, type BulkChanges } from './undo-bulk-change.ts';

type BulkChange = { tasks: readonly TaskSummary[]; changes: BulkChanges };

async function saveBulkChange(queryClient: QueryClient, { tasks, changes }: BulkChange) {
  const total: BulkResult = { updated: [], failedKeys: [] };
  for (const group of inGroupsOf(MAXIMUM_BULK_TASKS, tasks)) {
    const versions = group.map(({ key, version }) => ({ key, version }));
    const result = await fetchData<BulkResult>('/tasks/bulk-update', {
      method: 'POST',
      body: { tasks: versions, changes },
    });
    for (const task of result.updated) applySavedTask(queryClient, task);
    total.updated.push(...result.updated);
    total.failedKeys.push(...result.failedKeys);
  }
  return total;
}

export function useBulkChange() {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const showFailure = (error: Error) =>
    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });
  const refreshLists = () => refreshFilteredLists(queryClient);

  const undo = useMutation({
    mutationFn: async (groups: ReturnType<typeof undoGroupsOf>) => {
      for (const group of groups) await saveBulkChange(queryClient, group);
    },
    onError: showFailure,
    onSettled: refreshLists,
  });

  return useMutation({
    mutationFn: (change: BulkChange) => saveBulkChange(queryClient, change),
    onSuccess: ({ updated, failedKeys }, { tasks, changes }) => {
      if (failedKeys.length > 0) {
        const text = t('tasks.notAllChanged', { keys: failedKeys.join(', ') });
        showToast({ tone: 'danger', text });
      }
      if (updated.length === 0) return;
      const undoGroups = undoGroupsOf(tasks, updated, changes);
      showToast({
        text: t('tasks.changed', { count: updated.length }),
        ...(undoGroups.length > 0 && {
          action: { label: t('common.undo'), onSelect: () => undo.mutate(undoGroups) },
        }),
      });
    },
    onError: showFailure,
    onSettled: refreshLists,
  });
}
