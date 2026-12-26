/** Velocity and the reports of a project's completed sprints. */
import { createFileRoute } from '@tanstack/react-router';
import { CompletedSprintsPage } from '../../../../../features/sprints/report/completed-sprints-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/sprints/completed')({
  component: CompletedSprintsPage,
});
