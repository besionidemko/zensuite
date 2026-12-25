/** Moves tasks to the trash at once, with a way to bring them back. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MAXIMUM_BULK_TASKS, type TaskSummary } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../../api/api-client.ts';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { inGroupsOf } from './in-groups-of.ts';
import { removeCachedTasks } from './task-cache.ts';
import { TASK_LISTS_KEY } from './task-queries.ts';

/** First part of the cache key for the trash of every project. */
export const PROJECT_TRASH_KEY = 'project-trash';

type DeletedTask = Pick<TaskSummary, 'key' | 'version'>;

function useRefreshLists() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: TASK_LISTS_KEY });
}

export function useRestoreTasks() {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const refreshLists = useRefreshLists();

  return useMutation({
    mutationFn: async (taskKeys: string[]) => {
      for (const group of inGroupsOf(MAXIMUM_BULK_TASKS, taskKeys)) {
        await sendCommand('/tasks/bulk-restore', { method: 'POST', body: { taskKeys: group } });
      }
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['task'] });
      void queryClient.invalidateQueries({ queryKey: [PROJECT_TRASH_KEY] });
      return refreshLists();
    },
  });
}

export function useDeleteTasks() {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const refreshLists = useRefreshLists();
  const { mutate: restore } = useRestoreTasks();

  return useMutation({
    mutationFn: async (tasks: DeletedTask[]) => {
      const failedKeys: string[] = [];
      for (const group of inGroupsOf(MAXIMUM_BULK_TASKS, tasks)) {
        const versions = group.map(({ key, version }) => ({ key, version }));
        const result = await fetchData<{ failedKeys: string[] }>('/tasks/bulk-delete', {
          method: 'POST',
          body: { tasks: versions },
        });
        failedKeys.push(...result.failedKeys);
      }
      return failedKeys;
    },
    onSuccess: (failedKeys, tasks) => {
      const deletedKeys = tasks.map(({ key }) => key).filter((key) => !failedKeys.includes(key));
      removeCachedTasks(queryClient, deletedKeys);
      if (failedKeys.length > 0) {
        const text = t('tasks.notAllChanged', { keys: failedKeys.join(', ') });
        showToast({ tone: 'danger', text });
      }
      if (deletedKeys.length === 0) return;
      const key = deletedKeys[0] ?? '';
      showToast({
        text: t('tasks.deleted', { count: deletedKeys.length, key }),
        action: { label: t('common.undo'), onSelect: () => restore(deletedKeys) },
      });
    },
    onError: (error) => {
      showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });
      void refreshLists();
    },
  });
}
