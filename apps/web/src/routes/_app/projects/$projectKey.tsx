/** Shared part of all pages of a project. Filters live here, so they stay when the view changes. */
import { createFileRoute } from '@tanstack/react-router';
import { projectQuery } from '../../../api/projects.ts';
import { ProjectLayout } from '../../../features/projects/project-layout.tsx';
import { readViewSearch } from '../../../features/tasks/views/view-search.ts';

export const Route = createFileRoute('/_app/projects/$projectKey')({
  validateSearch: readViewSearch,
  loader: ({ context, params }) => {
    // Started early, not awaited: the page shows its own skeleton or error.
    context.queryClient.query(projectQuery(params.projectKey)).catch(() => undefined);
  },
  staticData: { isWide: true },
  component: ProjectLayout,
});
