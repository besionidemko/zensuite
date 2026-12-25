/** Timeline view of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { TimelinePage } from '../../../../features/tasks/timeline/timeline-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/timeline')({
  component: TimelinePage,
});
