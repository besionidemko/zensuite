/** The open sprints next to the backlog. Tasks are planned by moving them between the lists. */
import { useCallback, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint, ProjectDetail, TaskSummary } from '@zensuite/contracts';
import { useAnnounce } from '@zensuite/ui';
import { BacklogRow } from '../../tasks/backlog/backlog-row.tsx';
import { compareRanks } from '../../tasks/data/compare-ranks.ts';
import { useChangeTask } from '../../tasks/data/task-mutations.ts';
import { TaskDragArea } from '../../tasks/ordering/task-drag-area.tsx';
import { TaskDropList } from '../../tasks/ordering/task-drop-list.tsx';
import type { TaskMove } from '../../tasks/ordering/task-places.ts';
import { describeWork } from '../measures.ts';
import { listsForPlanning, UNPLANNED } from './planning-tasks.ts';
import { SprintSection } from './sprint-section.tsx';

const ROW_HEIGHT = 40;

type PlanningListsProps = {
  project: ProjectDetail;
  sprints: readonly OpenSprint[];
  tasks: readonly TaskSummary[];
};

function Unplanned({ tasks, children }: { tasks: readonly TaskSummary[]; children: ReactNode }) {
  const { t } = useTranslation();
  const work = {
    tasks: tasks.length,
    points: tasks.reduce((sum, { points }) => sum + (points ?? 0), 0),
    minutes: 0,
  };
  return (
    <section className="flex flex-col pb-4 lg:min-h-0">
      <header className="flex h-10 shrink-0 items-center gap-2">
        <h2 className="font-semibold">{t('sprints.backlog')}</h2>
        <span className="text-sm text-ink-muted tabular-nums">
          {describeWork(work, 'tasks', t)} · {describeWork(work, 'points', t)}
        </span>
      </header>
      {children}
    </section>
  );
}

export function PlanningLists({ project, sprints, tasks }: PlanningListsProps) {
  const { t } = useTranslation();
  const announce = useAnnounce();
  const { mutate: changeTask } = useChangeTask();
  const canMove = project.permissions.editTasks;
  const lists = useMemo(
    () => listsForPlanning(tasks.toSorted(compareRanks), sprints),
    [tasks, sprints],
  );
  const targets = useMemo(
    () => [
      ...sprints.map(({ id, name }) => ({ listId: id, label: name })),
      { listId: UNPLANNED, label: t('sprints.backlog') },
    ],
    [sprints, t],
  );
  const targetsFrom = useCallback(() => targets, [targets]);

  const move = useCallback(
    ({ task, fromListId, toListId, position }: TaskMove) => {
      const sprintId = toListId === UNPLANNED ? null : toListId;
      changeTask({
        task,
        ...(fromListId !== toListId && { changes: { sprintId } }),
        ...(position && { position }),
      });
      const name = targets.find(({ listId }) => listId === toListId)?.label ?? '';
      announce(t('board.moved', { key: task.key, status: name }));
    },
    [changeTask, announce, t, targets],
  );

  const renderList = (id: string, label: string, className: string) => (
    <TaskDropList
      id={id}
      label={label}
      tasks={lists.get(id) ?? []}
      estimatedHeight={ROW_HEIGHT}
      renderTask={(task) => <BacklogRow showsStatus task={task} listId={id} canMove={canMove} />}
      className={`rounded-lg bg-surface-hover p-2 ${className}`}
    />
  );
  const firstPlanned = sprints.find(({ status }) => status === 'planned') ?? sprints[0];

  return (
    <TaskDragArea
      lists={lists}
      canMove={canMove}
      targetsFrom={targetsFrom}
      onMove={move}
      renderDragged={(task) => <BacklogRow canMove showsStatus task={task} listId="" />}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-6 max-lg:overflow-y-auto lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-5 lg:min-h-0 lg:overflow-y-auto lg:pr-2">
          {sprints.map((sprint) => (
            <SprintSection
              key={sprint.id}
              project={project}
              sprint={sprint}
              showsCapacity={sprint === firstPlanned}
            >
              {lists.get(sprint.id)?.length === 0 && (
                <p className="text-sm text-ink-muted">
                  {t(canMove ? 'sprints.emptySprint' : 'sprints.noTasks')}
                </p>
              )}
              {renderList(sprint.id, sprint.name, 'max-h-96 min-h-14 shrink-0')}
            </SprintSection>
          ))}
        </div>
        <Unplanned tasks={lists.get(UNPLANNED) ?? []}>
          {renderList(UNPLANNED, t('sprints.backlog'), 'max-lg:h-96 lg:min-h-0 lg:flex-1')}
        </Unplanned>
      </div>
    </TaskDragArea>
  );
}
