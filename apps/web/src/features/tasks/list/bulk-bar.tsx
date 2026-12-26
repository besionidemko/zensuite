/** Appears when tasks are selected and changes all of them at once. */
import { ChevronDown, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { taskPriorities, type TaskSummary } from '@zensuite/contracts';
import { Button, IconButton, iconSize, Picker, type PickerOption } from '@zensuite/ui';
import { oneOf } from '../../../one-of.ts';
import { NONE, type TaskOptions } from '../components/use-task-options.tsx';
import { useBulkChange } from '../data/bulk-change-tasks.ts';
import { useDeleteTasks } from '../data/delete-tasks.ts';
import type { BulkChanges } from '../data/undo-bulk-change.ts';

type BulkBarProps = { tasks: TaskSummary[]; options: TaskOptions; onClear: () => void };

type BulkField = {
  key: 'status' | 'priority' | 'assignee' | 'labels' | 'sprint' | 'milestone' | 'component';
  options: PickerOption<string>[];
  toChanges: (value: string) => BulkChanges;
};

const orNull = (value: string) => (value === NONE ? null : value);

function toPriority(value: string): BulkChanges {
  const priority = oneOf(taskPriorities, value);
  return priority ? { priority } : {};
}

export function BulkBar({ tasks, options, onClear }: BulkBarProps) {
  const { t } = useTranslation();
  const bulkChange = useBulkChange();
  const deleteTasks = useDeleteTasks();

  /** A label that every selected task already has is taken away; any other one is added. */
  function toggleLabel(labelId: string): BulkChanges {
    const isOnAll = tasks.every(({ labels }) => labels.some(({ id }) => id === labelId));
    return isOnAll ? { removeLabelId: labelId } : { addLabelId: labelId };
  }

  const fields: BulkField[] = [
    { key: 'status', options: options.status, toChanges: (statusId) => ({ statusId }) },
    { key: 'priority', options: options.priority, toChanges: toPriority },
    {
      key: 'assignee',
      options: [options.nobody, ...options.person],
      toChanges: (value) => ({ assigneeId: orNull(value) }),
    },
    { key: 'labels', options: options.label, toChanges: toggleLabel },
    {
      key: 'sprint',
      options: [options.nothing, ...options.openSprint],
      toChanges: (value) => ({ sprintId: orNull(value) }),
    },
    {
      key: 'milestone',
      options: [options.nothing, ...options.milestone],
      toChanges: (value) => ({ milestoneId: orNull(value) }),
    },
    {
      key: 'component',
      options: [options.nothing, ...options.component],
      toChanges: (value) => ({ componentId: orNull(value) }),
    },
  ];

  return (
    <div
      role="region"
      aria-label={t('list.bulkActions')}
      className="mb-3 flex animate-appear flex-wrap items-center gap-2 rounded-md border border-line bg-surface-raised p-2"
    >
      <span className="px-2 font-medium tabular-nums" aria-live="polite">
        {t('list.selected', { count: tasks.length })}
      </span>
      {fields
        .filter((field) => field.options.some(({ value }) => value !== NONE))
        .map(({ key, options: choices, toChanges }) => (
          <Picker
            key={key}
            label={t(`tasks.fields.${key}`)}
            options={choices}
            selected={[]}
            searchLabel={t('common.find')}
            emptyText={t('common.nothingFound')}
            onChange={(value) => bulkChange.mutate({ tasks, changes: toChanges(value) })}
            trigger={
              <Button isBusy={bulkChange.isPending}>
                {t(`tasks.fields.${key}`)}
                <ChevronDown aria-hidden size={iconSize.small} className="text-ink-muted" />
              </Button>
            }
          />
        ))}
      <Button
        icon={<Trash2 aria-hidden size={iconSize.small} />}
        isBusy={deleteTasks.isPending}
        onClick={() => deleteTasks.mutate(tasks)}
      >
        {t('common.delete')}
      </Button>
      <IconButton
        label={t('list.clearSelection')}
        icon={<X aria-hidden size={iconSize.medium} />}
        onClick={onClear}
        className="ml-auto"
      />
    </div>
  );
}
