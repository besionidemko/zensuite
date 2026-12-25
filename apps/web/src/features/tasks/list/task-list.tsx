/** All tasks of a project as a table that draws only the visible rows. */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskGrouping, TaskSummary } from '@zensuite/contracts';
import { Skeleton } from '@zensuite/ui';
import type { PagedList } from '../../../api/use-paged-list.ts';
import { useTaskOptions } from '../components/use-task-options.tsx';
import { BulkBar } from './bulk-bar.tsx';
import { GroupTitle } from './group-title.tsx';
import { cellClasses, rowClasses } from './list-columns.ts';
import { toListRows } from './list-rows.ts';
import { TaskListRow } from './task-list-row.tsx';
import { useListRows } from './use-list-rows.ts';
import { useRowActions } from './use-row-actions.ts';
import { useSelection } from './use-selection.ts';

type TaskListProps = {
  project: ProjectDetail;
  tasks: TaskSummary[];
  list: PagedList<TaskSummary>;
  grouping: TaskGrouping;
};

function ListHeader({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation();
  const columns = ['status', 'priority', 'assignee', 'dueDate', 'points'] as const;
  return (
    <div
      role="row"
      className={`${rowClasses(canEdit)} sticky top-0 z-10 h-9 border-b border-line bg-surface-page text-sm font-medium text-ink-muted`}
    >
      {canEdit && (
        <span role="columnheader">
          <span className="sr-only">{t('list.selection')}</span>
        </span>
      )}
      <span role="columnheader" className="px-2">
        {t('tasks.fields.title')}
      </span>
      {columns.map((column) => (
        <span key={column} role="columnheader" className={`${cellClasses} px-2`}>
          {t(`tasks.fields.${column}`)}
        </span>
      ))}
    </div>
  );
}

export function TaskList({ project, tasks, list, grouping }: TaskListProps) {
  const { t } = useTranslation();
  const options = useTaskOptions(project);
  const rows = useMemo(() => toListRows(tasks, grouping), [tasks, grouping]);
  const selection = useSelection(rows);
  const actions = useRowActions(selection.toggle);
  const { scrollRef, virtualizer, visibleRows, moveFocus } = useListRows(rows, list);
  const { hasMore, isLoadingMore } = list;
  const canEdit = project.permissions.editTasks;

  return (
    <>
      <div ref={scrollRef} onKeyDown={moveFocus} className="min-h-0 flex-1 overflow-y-auto">
        <div role="table" aria-label={t('views.list')} aria-rowcount={hasMore ? -1 : rows.length}>
          <ListHeader canEdit={canEdit} />
          <div role="rowgroup" className="relative" style={{ height: virtualizer.getTotalSize() }}>
            {visibleRows.map(({ index, key, start }) => {
              const row = rows[index];
              if (!row) return null;
              return (
                <div
                  key={key}
                  ref={virtualizer.measureElement}
                  role="row"
                  aria-rowindex={index + 1}
                  data-index={index}
                  className="absolute inset-x-0 top-0"
                  style={{ transform: `translateY(${String(start)}px)` }}
                >
                  {row.kind === 'task' ? (
                    <TaskListRow
                      task={row.task}
                      options={options}
                      canEdit={canEdit}
                      isSelected={selection.chosenKeys.has(row.key)}
                      actions={actions}
                    />
                  ) : (
                    grouping !== 'none' && (
                      <GroupTitle
                        group={row}
                        grouping={grouping}
                        options={options}
                        isComplete={!hasMore}
                      />
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {isLoadingMore && <Skeleton className="m-3 h-4 w-1/2" />}
      </div>
      {selection.selected.length > 0 && (
        <BulkBar tasks={selection.selected} options={options} onClear={selection.clear} />
      )}
    </>
  );
}
