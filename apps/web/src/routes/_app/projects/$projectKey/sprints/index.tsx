/** Planning of a project's sprints. */
import { createFileRoute } from '@tanstack/react-router';
import { PlanningPage } from '../../../../../features/sprints/planning/planning-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/sprints/')({
  component: PlanningPage,
});
