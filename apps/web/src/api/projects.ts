/** Loads and caches projects, which most pages about tasks build on. */
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import type { ProjectDetail, ProjectSummary } from '@zensuite/contracts';
import { fetchData } from './api-client.ts';

export const projectsQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: ({ signal }) =>
    fetchData<{ items: ProjectSummary[] }>('/projects', { signal }).then(({ items }) => items),
});

export function projectQuery(projectKey: string) {
  return queryOptions({
    queryKey: ['project', projectKey],
    queryFn: ({ signal }) => fetchData<ProjectDetail>(`/projects/${projectKey}`, { signal }),
  });
}

/** Use only where the project is already loaded, as inside the pages of a project. */
export function useProject(projectKey: string) {
  return useSuspenseQuery(projectQuery(projectKey)).data;
}
