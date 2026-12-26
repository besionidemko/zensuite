/** Loads sprints. Everything about them shares one cache key, because one change affects it all. */
import { queryOptions } from '@tanstack/react-query';
import type {
  ActiveSprint,
  CompletedSprint,
  OpenSprint,
  SprintProgress,
  SprintReport,
} from '@zensuite/contracts';
import { fetchData } from './api-client.ts';

export const SPRINTS_KEY = ['sprints'] as const;

export const activeSprintsQuery = queryOptions({
  queryKey: [...SPRINTS_KEY, 'active'],
  queryFn: ({ signal }) =>
    fetchData<{ items: ActiveSprint[] }>('/active-sprints', { signal }).then(({ items }) => items),
});

export function openSprintsQuery(projectKey: string) {
  return queryOptions({
    queryKey: [...SPRINTS_KEY, projectKey, 'open'],
    queryFn: ({ signal }) =>
      fetchData<{ items: OpenSprint[] }>(`/projects/${projectKey}/sprints`, { signal }).then(
        ({ items }) => items,
      ),
  });
}

export function completedSprintsQuery(projectKey: string) {
  return queryOptions({
    queryKey: [...SPRINTS_KEY, projectKey, 'completed'],
    queryFn: ({ signal }) =>
      fetchData<{ items: CompletedSprint[] }>(`/projects/${projectKey}/sprints/completed`, {
        signal,
      }).then(({ items }) => items),
  });
}

export function sprintProgressQuery(projectKey: string, sprintId: string) {
  return queryOptions({
    queryKey: [...SPRINTS_KEY, projectKey, sprintId, 'progress'],
    queryFn: ({ signal }) =>
      fetchData<SprintProgress>(`/projects/${projectKey}/sprints/${sprintId}/progress`, { signal }),
  });
}

export function sprintReportQuery(projectKey: string, sprintId: string) {
  return queryOptions({
    queryKey: [...SPRINTS_KEY, projectKey, sprintId, 'report'],
    queryFn: ({ signal }) =>
      fetchData<SprintReport>(`/projects/${projectKey}/sprints/${sprintId}/report`, { signal }),
  });
}
