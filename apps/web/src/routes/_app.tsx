/** Layout of all signed-in pages. Loads the person first, or sends them to sign-in. */
import { createFileRoute, redirect } from '@tanstack/react-router';
import { ApiError } from '../api/api-error.ts';
import { currentUserQuery } from '../api/current-user.ts';
import { textOrNothing } from '../one-of.ts';
import { AppShell } from '../shell/app-shell.tsx';

export const Route = createFileRoute('/_app')({
  /** An open task is part of the address of every page, so it can be shared and reloaded. */
  validateSearch: (search): { task?: string | undefined } => ({ task: textOrNothing(search.task) }),
  beforeLoad: async ({ context, location }) => {
    try {
      await context.queryClient.query({ ...currentUserQuery, staleTime: 'static' });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- TanStack Router redirects by throwing
        throw redirect({ to: '/sign-in', search: { returnTo: location.href } });
      }
      throw error;
    }
  },
  component: AppShell,
});
