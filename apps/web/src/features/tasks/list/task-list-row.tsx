/** One task as a row whose values can be changed in place. */
import clsx from 'clsx';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { ChoiceField } from '../components/choice-field.tsx';
import { choiceFieldOf, type ChoiceFieldName } from '../components/choice-fields.ts';
import { DateField } from '../components/date-field.tsx';
import { isOverdue } from '../components/is-overdue.ts';
import { PointsField } from '../components/points-field.tsx';
import { TypeIcon } from '../components/task-icons.tsx';
import { TaskLabels } from '../components/task-labels.tsx';
import { TaskLink } from '../components/task-link.tsx';
import type { TaskOptions } from '../components/use-task-options.tsx';
import type { TaskChanges } from '../data/preview-changes.ts';
import { cellClasses, rowClasses } from './list-columns.ts';

const MAXIMUM_LABELS = 2;

export type RowActions = {
  change: (task: TaskSummary, changes: TaskChanges) => void;
  toggle: (taskKey: string, isRange: boolean) => void;
};

type TaskListRowProps = {
  task: TaskSummary;
  options: TaskOptions;
  canEdit: boolean;
  isSelected: boolean;
  actions: RowActions;
};

function TitleCell({ task }: { task: TaskSummary }) {
  const { t } = useTranslation();
  return (
    <div role="cell" className="flex min-w-0 items-center gap-2 px-2">
      <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
      <span className="hidden w-20 shrink-0 text-sm text-ink-muted tabular-nums md:inline">
        {task.key}
      </span>
      <TaskLink
        taskKey={task.key}
        title={task.title}
        className="truncate font-medium hover:underline"
      >
        {task.title}
      </TaskLink>
      <span className="hidden shrink-0 items-center gap-1 xl:flex">
        <TaskLabels labels={task.labels} maximum={MAXIMUM_LABELS} />
      </span>
    </div>
  );
}

export const TaskListRow = memo(function TaskListRow({
  task,
  options,
  canEdit,
  isSelected,
  actions,
}: TaskListRowProps) {
  const { t } = useTranslation();
  const format = useFormatters();

  function renderChoice(name: ChoiceFieldName, isIconOnly = false) {
    const { toChanges, ...field } = choiceFieldOf(task, name, options);
    return (
      <ChoiceField
        {...field}
        label={t(`tasks.fields.${name}`)}
        canEdit={canEdit}
        isIconOnly={isIconOnly}
        onChange={(value) => actions.change(task, toChanges(value))}
      />
    );
  }

  return (
    <div
      className={clsx(
        rowClasses(canEdit),
        'h-row border-b border-line transition-colors hover:bg-surface-hover',
        isSelected && 'bg-surface-selected',
      )}
    >
      {canEdit && (
        <div role="cell" className="flex justify-center">
          <input
            type="checkbox"
            aria-label={t('list.select', { key: task.key })}
            checked={isSelected}
            onChange={(event) => {
              const isRange = event.nativeEvent instanceof MouseEvent && event.nativeEvent.shiftKey;
              actions.toggle(task.key, isRange);
            }}
            className="size-4 accent-accent"
          />
        </div>
      )}
      <TitleCell task={task} />
      <div role="cell" className="hidden min-w-0 md:block">
        {renderChoice('status')}
      </div>
      <div role="cell" className="min-w-0 md:hidden">
        {renderChoice('status', true)}
      </div>
      <div role="cell" className={cellClasses}>
        {renderChoice('priority')}
      </div>
      <div role="cell" className={cellClasses}>
        {renderChoice('assignee')}
      </div>
      <div role="cell" className={cellClasses}>
        <DateField
          label={t('tasks.fields.dueDate')}
          date={task.dueDate}
          text={task.dueDate ? format.shortDay(task.dueDate) : t('tasks.noValue')}
          isOverdue={isOverdue(task, format.today())}
          canEdit={canEdit}
          onChange={(dueDate) => actions.change(task, { dueDate })}
        />
      </div>
      <div role="cell" className={cellClasses}>
        <PointsField
          points={task.points}
          canEdit={canEdit}
          onChange={(points) => actions.change(task, { points })}
        />
      </div>
    </div>
  );
});
