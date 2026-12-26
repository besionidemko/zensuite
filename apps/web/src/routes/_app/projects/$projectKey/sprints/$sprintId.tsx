/** One sprint: its charts while it runs, its report afterwards. */
import { createFileRoute } from '@tanstack/react-router';
import { SprintPage } from '../../../../../features/sprints/report/sprint-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/sprints/$sprintId')({
  component: SprintRoute,
});

function SprintRoute() {
  return <SprintPage sprintId={Route.useParams().sprintId} />;
}
