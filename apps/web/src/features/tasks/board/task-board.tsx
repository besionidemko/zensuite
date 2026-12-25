/** Board of a project: one column per status, optionally divided into lanes. */
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskSummary } from '@zensuite/contracts';
import { useAnnounce } from '@zensuite/ui';
import { useChangeTask } from '../data/task-mutations.ts';
import { TaskDragArea } from '../ordering/task-drag-area.tsx';
import type { TaskMove } from '../ordering/task-places.ts';
import { arrangeBoard, changesBetween, columnsBeside, listIdOf } from './board-lanes.ts';
import type { LaneGrouping } from '../views/view-search.ts';
import { ColumnHeader } from './column-header.tsx';
import { LaneTitle } from './lane-title.tsx';
import { TaskCard } from './task-card.tsx';
import { TaskDropList } from '../ordering/task-drop-list.tsx';

const CARD_HEIGHT = 124;

type TaskBoardProps = {
  project: ProjectDetail;
  tasks: readonly TaskSummary[];
  laneGrouping: LaneGrouping;
};

export function TaskBoard({ project, tasks, laneGrouping }: TaskBoardProps) {
  const { t } = useTranslation();
  const announce = useAnnounce();
  const { mutate: changeTask } = useChangeTask();
  const { statuses, permissions } = project;
  const { lists, lanes } = useMemo(
    () => arrangeBoard(tasks, statuses, laneGrouping),
    [tasks, statuses, laneGrouping],
  );
  const targetsFrom = useCallback((listId: string) => columnsBeside(listId, statuses), [statuses]);

  const move = useCallback(
    ({ task, fromListId, toListId, position }: TaskMove) => {
      const changes = changesBetween(fromListId, toListId, laneGrouping);
      changeTask({ task, ...(changes && { changes }), ...(position && { position }) });
      const status = statuses.find(({ id }) => id === (changes?.statusId ?? task.status.id));
      announce(t('board.moved', { key: task.key, status: status?.name ?? '' }));
    },
    [changeTask, announce, t, statuses, laneGrouping],
  );

  const isDivided = laneGrouping !== 'none';
  return (
    <TaskDragArea
      lists={lists}
      canMove={permissions.editTasks}
      targetsFrom={targetsFrom}
      onMove={move}
      renderDragged={(task) => <TaskCard task={task} listId="" />}
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-auto px-4 pb-4 md:-mx-8 md:px-8">
        <div className={isDivided ? 'w-fit min-w-full' : 'flex h-full w-fit min-w-full flex-col'}>
          <div className="sticky top-0 z-10 flex gap-4 bg-surface-page">
            {statuses.map((status) => (
              <div key={status.id} className="w-72 shrink-0">
                <ColumnHeader
                  projectKey={project.key}
                  status={status}
                  count={tasks.filter((task) => task.status.id === status.id).length}
                  canCreate={permissions.editTasks}
                />
              </div>
            ))}
          </div>
          {lanes.map((lane) => (
            <section key={lane.value} className={isDivided ? 'pb-4' : 'min-h-0 flex-1'}>
              {isDivided && <LaneTitle lane={lane} />}
              <div className={isDivided ? 'flex gap-4' : 'flex h-full gap-4'}>
                {statuses.map((status) => {
                  const listId = listIdOf(lane.value, status.id);
                  return (
                    <TaskDropList
                      key={listId}
                      id={listId}
                      label={status.name}
                      tasks={lists.get(listId) ?? []}
                      estimatedHeight={CARD_HEIGHT}
                      renderTask={(task) => <TaskCard task={task} listId={listId} />}
                      className={
                        isDivided
                          ? 'max-h-96 min-h-16 w-72 shrink-0 rounded-lg bg-surface-hover p-2'
                          : 'w-72 shrink-0 rounded-lg bg-surface-hover p-2'
                      }
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </TaskDragArea>
  );
}
