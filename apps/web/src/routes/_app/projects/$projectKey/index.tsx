/** Opens the board when a link names only the project. */
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/projects/$projectKey/')({
  beforeLoad: ({ params }) => {
    redirect({ to: '/projects/$projectKey/board', params, replace: true, throw: true });
  },
});
