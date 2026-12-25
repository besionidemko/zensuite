/** Backlog view of a project: put work in order and decide what is ready to start. */
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { boardQuery } from '../data/task-queries.ts';
import { useProjectView } from '../views/use-project-view.ts';
import { ViewFrame } from '../views/view-frame.tsx';
import { backlogCategories, BacklogLists } from './backlog-lists.tsx';

function BacklogSkeleton() {
  return (
    <div aria-busy className="grid flex-1 grid-rows-2 gap-4 pb-4 lg:grid-cols-2 lg:grid-rows-1">
      <Skeleton className="h-full" />
      <Skeleton className="h-full" />
    </div>
  );
}

export function BacklogPage() {
  const { projectKey, filters } = useProjectView();
  const project = useProject(projectKey);
  const backlog = useQuery(
    boardQuery(projectKey, { ...filters, category: backlogCategories.join(',') }),
  );
  return (
    <ViewFrame
      project={project}
      loaded={{
        data: backlog.data,
        error: backlog.error,
        retry: () => void backlog.refetch(),
        isEmpty: backlog.data?.tasks.length === 0,
        isTruncated: backlog.data?.isTruncated,
      }}
      skeleton={<BacklogSkeleton />}
    >
      {({ tasks }) => <BacklogLists project={project} tasks={tasks} />}
    </ViewFrame>
  );
}
