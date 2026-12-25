/** A task on a page of its own, for a longer look or to share. */
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { usePageTitle } from '../../../components/page-header.tsx';
import { taskQuery } from '../data/task-queries.ts';
import { TaskView } from './task-view.tsx';

export function TaskPage({ taskKey }: { taskKey: string }) {
  const navigate = useNavigate();
  const { data: task } = useQuery(taskQuery(taskKey));
  usePageTitle(task ? `${task.key} ${task.title}` : taskKey);

  return (
    <TaskView
      key={taskKey}
      isFullPage
      taskKey={taskKey}
      onDeleted={() => {
        if (!task) return;
        void navigate({
          to: '/projects/$projectKey/board',
          params: { projectKey: task.projectKey },
        });
      }}
    />
  );
}
