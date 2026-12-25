/** Two ordered lists: everything that could be done, and what is ready to start. */
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskSummary } from '@zensuite/contracts';
import { useAnnounce } from '@zensuite/ui';
import { compareRanks } from '../data/compare-ranks.ts';
import { useChangeTask } from '../data/task-mutations.ts';
import { TaskDragArea } from '../ordering/task-drag-area.tsx';
import { TaskDropList } from '../ordering/task-drop-list.tsx';
import type { TaskMove } from '../ordering/task-places.ts';
import { BacklogRow } from './backlog-row.tsx';

export const backlogCategories = ['backlog', 'to_do'] as const;
const ROW_HEIGHT = 40;

const sumOfPoints = (tasks: readonly TaskSummary[]) =>
  tasks.reduce((total, { points }) => total + (points ?? 0), 0);

type BacklogListsProps = { project: ProjectDetail; tasks: readonly TaskSummary[] };

export function BacklogLists({ project, tasks }: BacklogListsProps) {
  const { t } = useTranslation();
  const announce = useAnnounce();
  const { mutate: changeTask } = useChangeTask();
  const { statuses, permissions } = project;
  const lists = useMemo(() => {
    const ordered = tasks.toSorted(compareRanks);
    return new Map<string, TaskSummary[]>(
      backlogCategories.map((category) => [
        category,
        ordered.filter((task) => task.status.category === category),
      ]),
    );
  }, [tasks]);

  const targetsFrom = useCallback(
    () =>
      backlogCategories
        .filter((category) => statuses.some((status) => status.category === category))
        .map((category) => ({ listId: category, label: t(`tasks.categories.${category}`) })),
    [statuses, t],
  );

  const move = useCallback(
    ({ task, fromListId, toListId, position }: TaskMove) => {
      const status = statuses.find(({ category }) => category === toListId);
      const isNewList = fromListId !== toListId;
      if (isNewList && !status) return;
      changeTask({
        task,
        ...(isNewList && status && { changes: { statusId: status.id } }),
        ...(position && { position }),
      });
      announce(t('board.moved', { key: task.key, status: status?.name ?? task.status.name }));
    },
    [changeTask, announce, t, statuses],
  );

  return (
    <TaskDragArea
      lists={lists}
      canMove={permissions.editTasks}
      targetsFrom={targetsFrom}
      onMove={move}
      renderDragged={(task) => <BacklogRow canMove task={task} listId="" />}
    >
      <div className="grid min-h-0 flex-1 grid-rows-2 gap-4 pb-4 lg:grid-cols-2 lg:grid-rows-1">
        {backlogCategories.map((category) => {
          const inList = lists.get(category) ?? [];
          return (
            <section key={category} className="flex min-h-0 flex-col">
              <header className="flex h-10 shrink-0 items-center gap-2">
                <h2 className="font-medium">{t(`tasks.categories.${category}`)}</h2>
                <span className="text-sm text-ink-muted tabular-nums">
                  {t('backlog.summary', { count: inList.length, points: sumOfPoints(inList) })}
                </span>
              </header>
              <TaskDropList
                id={category}
                label={t(`tasks.categories.${category}`)}
                tasks={inList}
                estimatedHeight={ROW_HEIGHT}
                renderTask={(task) => (
                  <BacklogRow task={task} listId={category} canMove={permissions.editTasks} />
                )}
                className="min-h-0 flex-1 rounded-lg bg-surface-hover p-2"
              />
            </section>
          );
        })}
      </div>
    </TaskDragArea>
  );
}
