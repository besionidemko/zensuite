/** Creates the router and the query cache it preloads data into. */
import { createRouter } from '@tanstack/react-router';
import { currentUserQuery } from './api/current-user.ts';
import { PageError } from './components/page-error.tsx';
import { PageNotFound } from './components/page-not-found.tsx';
import { createQueryClient } from './query-client.ts';
import { routeTree } from './routeTree.gen.ts';

export const queryClient = createQueryClient(() => {
  // Someone who was not signed in yet has no session that could end; the page redirects them.
  if (!queryClient.getQueryData(currentUserQuery.queryKey)) return;
  queryClient.clear();
  void router.navigate({
    to: '/sign-in',
    search: { returnTo: router.state.location.href, error: 'unauthenticated' },
  });
});

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // The query cache decides what is fresh, not the router.
  defaultPreloadStaleTime: 0,
  defaultErrorComponent: PageError,
  defaultNotFoundComponent: PageNotFound,
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
