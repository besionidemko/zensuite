/** Loads, saves and removes named views of a project. */
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateSavedView, SavedView } from '@zensuite/contracts';
import { fetchData, sendCommand } from '../../../api/api-client.ts';

export function savedViewsQuery(projectKey: string) {
  return queryOptions({
    queryKey: ['saved-views', projectKey],
    queryFn: ({ signal }) =>
      fetchData<{ items: SavedView[] }>(`/projects/${projectKey}/views`, { signal }).then(
        ({ items }) => items,
      ),
  });
}

export function useSaveView(projectKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (view: CreateSavedView) =>
      sendCommand(`/projects/${projectKey}/views`, { method: 'POST', body: view }),
    onSuccess: () => queryClient.invalidateQueries(savedViewsQuery(projectKey)),
  });
}

export function useRemoveView(projectKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (viewId: string) =>
      sendCommand(`/projects/${projectKey}/views/${viewId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries(savedViewsQuery(projectKey)),
  });
}
