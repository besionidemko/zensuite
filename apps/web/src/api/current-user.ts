/** Loads and caches the signed-in person. */
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import type { CurrentUser } from '@zensuite/contracts';
import { fetchData } from './api-client.ts';

const FIVE_MINUTES = 5 * 60 * 1000;

export const currentUserQuery = queryOptions({
  queryKey: ['current-user'],
  queryFn: ({ signal }) => fetchData<CurrentUser>('/me', { signal }),
  staleTime: FIVE_MINUTES,
});

/** Use only inside signed-in pages, where the person is already loaded. */
export function useCurrentUser() {
  return useSuspenseQuery(currentUserQuery).data;
}
