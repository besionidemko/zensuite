/** A task on its own page. */
import { createFileRoute } from '@tanstack/react-router';
import { TaskPage } from '../../../features/tasks/detail/task-page.tsx';

export const Route = createFileRoute('/_app/tasks/$taskKey')({
  staticData: { isWide: true },
  component: TaskRoute,
});

function TaskRoute() {
  return <TaskPage taskKey={Route.useParams().taskKey} />;
}
