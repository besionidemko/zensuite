/** Board view of a project. */
import { useQuery } from '@tanstack/react-query';
import { IterationCcw, Rows3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize, Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { SprintStrip } from '../../sprints/sprint-strip.tsx';
import { boardQuery } from '../data/task-queries.ts';
import { useProjectView } from '../views/use-project-view.ts';
import { ViewFrame } from '../views/view-frame.tsx';
import { ViewSelect } from '../views/view-select.tsx';
import { laneGroupings } from '../views/view-search.ts';
import { TaskBoard } from './task-board.tsx';

const SKELETON_COLUMNS = 5;
const SKELETON_CARDS = 3;

function BoardSkeleton() {
  return (
    <div aria-busy className="flex min-h-0 flex-1 gap-4 overflow-hidden pb-4">
      {Array.from({ length: SKELETON_COLUMNS }, (_, column) => (
        <div key={column} className="flex w-72 shrink-0 flex-col gap-2">
          <Skeleton className="my-3 h-4 w-28" />
          {Array.from({ length: SKELETON_CARDS }, (_item, card) => (
            <Skeleton key={card} className="h-28" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function BoardPage() {
  const { t } = useTranslation();
  const { projectKey, filters, lanes, change } = useProjectView();
  const project = useProject(projectKey);
  const activeSprint = project.sprints.find(({ status }) => status === 'active');
  const showsActiveSprint = activeSprint !== undefined && filters.sprint === activeSprint.id;
  const board = useQuery(boardQuery(projectKey, filters));

  return (
    <ViewFrame
      project={project}
      loaded={{
        data: board.data,
        error: board.error,
        retry: () => void board.refetch(),
        isEmpty: board.data?.tasks.length === 0,
        isTruncated: board.data?.isTruncated,
      }}
      skeleton={<BoardSkeleton />}
      controls={
        <>
          {activeSprint && (
            <Button
              aria-pressed={showsActiveSprint}
              className="aria-pressed:bg-surface-selected aria-pressed:text-accent-ink"
              icon={<IterationCcw aria-hidden size={iconSize.small} />}
              onClick={() => change({ sprint: showsActiveSprint ? undefined : activeSprint.id })}
            >
              {t('sprints.board')}
            </Button>
          )}
          <ViewSelect
            label={t('board.lanes')}
            icon={Rows3}
            value={lanes}
            options={laneGroupings.map((value) => ({ value, label: t(`board.lanesBy.${value}`) }))}
            onChange={(value) => change({ lanes: value })}
          />
        </>
      }
    >
      {({ tasks }) => (
        <>
          {filters.sprint && <SprintStrip projectKey={projectKey} sprintId={filters.sprint} />}
          <TaskBoard project={project} tasks={tasks} laneGrouping={lanes} />
        </>
      )}
    </ViewFrame>
  );
}
