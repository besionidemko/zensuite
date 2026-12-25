/** List view of a project, sorted and grouped as people like. */
import { ArrowDownUp, Group } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { taskGroupings, taskSorts } from '@zensuite/contracts';
import { Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { usePagedTasks } from '../data/task-queries.ts';
import { useProjectView } from '../views/use-project-view.ts';
import { ViewFrame } from '../views/view-frame.tsx';
import { ViewSelect } from '../views/view-select.tsx';
import { TaskList } from './task-list.tsx';

const SKELETON_ROWS = 10;

function ListSkeleton() {
  return (
    <div aria-busy className="flex flex-col pt-9">
      {Array.from({ length: SKELETON_ROWS }, (_, row) => (
        <div key={row} className="flex h-row items-center gap-6 border-b border-line px-2">
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="hidden h-3.5 w-24 md:block" />
        </div>
      ))}
    </div>
  );
}

export function ListPage() {
  const { t } = useTranslation();
  const { projectKey, filters, sort, group, change } = useProjectView();
  const project = useProject(projectKey);
  const list = usePagedTasks({ projectKey, filters, sort, groupBy: group });

  return (
    <ViewFrame
      project={project}
      loaded={{
        data: list.items,
        error: list.error,
        retry: list.retry,
        isEmpty: list.items?.length === 0,
      }}
      skeleton={<ListSkeleton />}
      controls={
        <>
          <ViewSelect
            label={t('list.group')}
            icon={Group}
            value={group}
            options={taskGroupings.map((value) => ({ value, label: t(`list.groupBy.${value}`) }))}
            onChange={(value) => change({ group: value })}
          />
          <ViewSelect
            label={t('list.sort')}
            icon={ArrowDownUp}
            value={sort}
            options={taskSorts.map((value) => ({ value, label: t(`list.sortBy.${value}`) }))}
            onChange={(value) => change({ sort: value })}
          />
        </>
      }
    >
      {(tasks) => <TaskList project={project} tasks={tasks} list={list} grouping={group} />}
    </ViewFrame>
  );
}
