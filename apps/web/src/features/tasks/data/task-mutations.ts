/** Changes tasks: shown at once, saved in order, and undone when the server refuses. */
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { MoveTask, TaskDetail, TaskPlace, TaskSummary } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData } from '../../../api/api-client.ts';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { projectQuery } from '../../../api/projects.ts';
import { overlapsWithOthers } from './overlaps-with-others.ts';
import { previewChanges, type TaskChanges } from './preview-changes.ts';
import {
  applySavedTask,
  findCachedTask,
  patchCachedTask,
  refreshFilteredLists,
} from './task-cache.ts';
import { TASK_LISTS_KEY, taskKeyOf, taskQuery } from './task-queries.ts';

const TASK_CHANGE_KEY = ['change-task'];

type TaskChange = {
  /** As it was on screen when the person changed it. */
  task: TaskSummary;
  changes?: TaskChanges;
  /** The new place in the project's order, and the rank that shows it meanwhile. */
  position?: { place: TaskPlace; rank: string };
};

/** How many changes to this task are still on their way to the server. */
export function countPendingChanges(queryClient: QueryClient, taskKey: string) {
  return queryClient.getMutationCache().findAll({
    mutationKey: TASK_CHANGE_KEY,
    status: 'pending',
    predicate: ({ state }) =>
      // Only the mutation below uses this key.
      (state.variables as TaskChange | undefined)?.task.key === taskKey,
  }).length;
}

/** Tries once more when a colleague was faster, unless both changed the same fields. */
async function saveBesideOthers(
  { task, changes = {} }: TaskChange,
  version: number,
  save: (version: number) => Promise<TaskSummary>,
) {
  try {
    return await save(version);
  } catch (error) {
    if (apiErrorCodeOf(error) !== 'stale_version') throw error;
    const latest = await fetchData<TaskDetail>(`/tasks/${task.key}`);
    if (overlapsWithOthers(changes, task, latest)) throw error;
    return save(latest.version);
  }
}

async function saveChange(queryClient: QueryClient, change: TaskChange) {
  const { task, changes, position } = change;
  // An earlier change to the same task may have been saved while this one waited.
  const versionNow = () => findCachedTask(queryClient, task.key)?.version ?? task.version;
  const path = `/tasks/${task.key}`;
  let saved: TaskSummary | undefined;
  if (changes) {
    saved = await saveBesideOthers(change, versionNow(), (version) =>
      fetchData<TaskSummary>(path, { method: 'PATCH', body: { ...changes, version } }),
    );
  }
  if (position) {
    // A new place overwrites nothing, so no colleague's change stands in its way.
    saved = await saveBesideOthers({ task }, saved?.version ?? versionNow(), (version) => {
      const body: MoveTask = { version, place: position.place };
      return fetchData<TaskSummary>(`${path}/move`, { method: 'POST', body });
    });
  }
  if (!saved) throw new Error('A task change must change something.');
  return saved;
}

export function useChangeTask() {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: TASK_CHANGE_KEY,
    mutationFn: (change: TaskChange) => saveChange(queryClient, change),
    // Saved one after another, so quick changes cannot overtake each other.
    scope: { id: 'task-changes' },
    onMutate: async ({ task, changes, position }) => {
      await queryClient.cancelQueries({ queryKey: TASK_LISTS_KEY });
      await queryClient.cancelQueries({ queryKey: taskKeyOf(task.key) });
      const before = findCachedTask(queryClient, task.key);
      const project = queryClient.getQueryData(projectQuery(task.projectKey).queryKey);
      patchCachedTask(queryClient, task.key, {
        ...(changes && project && previewChanges(changes, project)),
        ...(position && { rank: position.rank }),
      });
      return { before };
    },
    onSuccess: async (saved, { task }, { before }) => {
      // A newer change is already on screen; its own answer will bring the rest.
      if (countPendingChanges(queryClient, task.key) > 1) {
        patchCachedTask(queryClient, task.key, { version: saved.version });
        return;
      }
      if (applySavedTask(queryClient, saved, before)) {
        void refreshFilteredLists(queryClient, saved.projectKey);
      }
      void queryClient.invalidateQueries({ queryKey: [...taskKeyOf(saved.key), 'activity'] });
      // The answer leaves out what only the open task shows: its description and watchers.
      await queryClient.invalidateQueries({ queryKey: taskQuery(saved.key).queryKey });
    },
    onError: (error, { task }, context) => {
      if (context?.before) patchCachedTask(queryClient, task.key, context.before);
      void queryClient.invalidateQueries({ queryKey: TASK_LISTS_KEY });
      void queryClient.invalidateQueries({ queryKey: taskKeyOf(task.key) });
      const reason = t(`errors.${apiErrorCodeOf(error)}`);
      showToast({ tone: 'danger', text: t('tasks.notSaved', { key: task.key, reason }) });
    },
  });
}
