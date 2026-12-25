/** Loads tasks for each view. All lists share the first part of their cache key. */
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type {
  Page,
  TaskCollection,
  TaskDetail,
  TaskGrouping,
  TaskSort,
  TaskSummary,
} from '@zensuite/contracts';
import { fetchData } from '../../../api/api-client.ts';
import { usePagedList } from '../../../api/use-paged-list.ts';
import type { TaskFilterValues } from '../filters/task-filter-values.ts';

const LIST_PAGE_SIZE = 100;

export const TASK_LISTS_KEY = ['tasks'] as const;

/** What a cached list holds, so that live changes can tell where a task belongs. */
export type TaskListScope = {
  view: 'board' | 'list' | 'schedule';
  /** Left out for lists across all projects. */
  projectKey?: string;
  filters: TaskFilterValues;
  sort?: TaskSort;
  groupBy?: TaskGrouping;
  from?: string;
  to?: string;
};

const taskListKey = (scope: TaskListScope) => [...TASK_LISTS_KEY, scope] as const;

export function boardQuery(projectKey: string, filters: TaskFilterValues) {
  return queryOptions({
    queryKey: taskListKey({ view: 'board', projectKey, filters }),
    queryFn: ({ signal }) =>
      fetchData<TaskCollection>(`/projects/${projectKey}/board`, { query: filters, signal }),
    placeholderData: keepPreviousData,
  });
}

export function scheduleQuery(
  projectKey: string,
  filters: TaskFilterValues,
  range: { from: string; to: string },
) {
  return queryOptions({
    queryKey: taskListKey({ view: 'schedule', projectKey, filters, ...range }),
    queryFn: ({ signal }) =>
      fetchData<TaskCollection>(`/projects/${projectKey}/schedule`, {
        query: { ...filters, ...range },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

type PagedTasksOptions = Pick<TaskListScope, 'projectKey' | 'filters' | 'sort' | 'groupBy'>;

export function usePagedTasks({ projectKey, filters, ...order }: PagedTasksOptions) {
  const path = projectKey ? `/projects/${projectKey}/tasks` : '/tasks';
  return usePagedList({
    queryKey: taskListKey({ view: 'list', ...(projectKey && { projectKey }), filters, ...order }),
    loadPage: (cursor, signal) =>
      fetchData<Page<TaskSummary>>(path, {
        query: { ...filters, ...order, cursor, limit: LIST_PAGE_SIZE },
        signal,
      }),
  });
}

export const taskKeyOf = (taskKey: string) => ['task', taskKey] as const;

export function taskQuery(taskKey: string) {
  return queryOptions({
    queryKey: [...taskKeyOf(taskKey), 'detail'],
    queryFn: ({ signal }) => fetchData<TaskDetail>(`/tasks/${taskKey}`, { signal }),
  });
}
