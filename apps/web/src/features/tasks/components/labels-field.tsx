/** Shows a task's labels and lets people add and remove them in place. */
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Label } from '@zensuite/contracts';
import { iconSize, Picker, type PickerOption } from '@zensuite/ui';
import { TaskLabels } from './task-labels.tsx';

type LabelsFieldProps = {
  labels: Label[];
  options: PickerOption<string>[];
  canEdit: boolean;
  onChange: (labelIds: string[]) => void;
};

export function LabelsField({ labels, options, canEdit, onChange }: LabelsFieldProps) {
  const { t } = useTranslation();
  const isEmpty = labels.length === 0;
  if (!canEdit || options.length === 0) {
    return (
      <span className="flex min-h-8 flex-wrap items-center gap-1 px-2">
        {isEmpty ? t('tasks.noValue') : <TaskLabels labels={labels} />}
      </span>
    );
  }
  return (
    <Picker
      isMultiple
      label={t('tasks.fields.labels')}
      options={options}
      selected={labels.map(({ id }) => id)}
      searchLabel={t('common.find')}
      emptyText={t('common.nothingFound')}
      onChange={onChange}
      trigger={
        <button
          type="button"
          aria-label={t('tasks.fieldValue', {
            field: t('tasks.fields.labels'),
            value: labels.map(({ name }) => name).join(', ') || t('tasks.addLabels'),
          })}
          className="flex min-h-8 flex-wrap items-center gap-1 rounded-md px-2 py-1 text-left transition-colors hover:bg-surface-hover pointer-coarse:min-h-control"
        >
          {isEmpty ? (
            <>
              <Plus aria-hidden size={iconSize.small} className="text-ink-muted" />
              {t('tasks.addLabels')}
            </>
          ) : (
            <TaskLabels labels={labels} />
          )}
        </button>
      }
    />
  );
}
