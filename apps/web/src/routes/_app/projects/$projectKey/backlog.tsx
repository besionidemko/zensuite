/** Backlog view of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { BacklogPage } from '../../../../features/tasks/backlog/backlog-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/backlog')({
  component: BacklogPage,
});
