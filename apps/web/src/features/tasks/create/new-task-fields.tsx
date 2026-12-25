/** Optional facts about a new task, each one a small choice. */
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { taskPriorities, taskTypes, type ProjectDetail } from '@zensuite/contracts';
import { Button, iconSize, Picker, TextInput, type PickerOption } from '@zensuite/ui';
import { oneOf } from '../../../one-of.ts';
import { NONE, useTaskOptions } from '../components/use-task-options.tsx';
import type { NewTaskDraft } from './new-task-draft.ts';

type NewTaskFieldsProps = {
  project: ProjectDetail;
  values: NewTaskDraft & { statusId?: string | undefined };
  onChange: (changes: Partial<NewTaskDraft>) => void;
  onStatusChange: (statusId: string) => void;
};

type ChoiceButtonProps = {
  label: string;
  options: PickerOption<string>[];
  value: string;
  onChange: (value: string) => void;
};

function ChoiceButton({ label, options, value, onChange }: ChoiceButtonProps) {
  const { t } = useTranslation();
  const chosen = options.find((option) => option.value === value);
  return (
    <Picker
      label={label}
      options={options}
      selected={[value]}
      searchLabel={t('common.find')}
      emptyText={t('common.nothingFound')}
      onChange={onChange}
      trigger={
        <Button aria-label={t('tasks.fieldValue', { field: label, value: chosen?.label ?? '' })}>
          {chosen?.icon}
          {chosen?.value === NONE ? label : chosen?.label}
          <ChevronDown aria-hidden size={iconSize.small} className="text-ink-muted" />
        </Button>
      }
    />
  );
}

export function NewTaskFields({ project, values, onChange, onStatusChange }: NewTaskFieldsProps) {
  const { t } = useTranslation();
  const options = useTaskOptions(project);
  const labelNames = project.labels
    .filter(({ id }) => values.labelIds.includes(id))
    .map(({ name }) => name)
    .join(', ');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ChoiceButton
        label={t('tasks.fields.type')}
        options={options.type}
        value={values.type}
        onChange={(value) => onChange({ type: oneOf(taskTypes, value) ?? values.type })}
      />
      <ChoiceButton
        label={t('tasks.fields.status')}
        options={options.status}
        value={values.statusId ?? ''}
        onChange={onStatusChange}
      />
      <ChoiceButton
        label={t('tasks.fields.priority')}
        options={options.priority}
        value={values.priority}
        onChange={(value) =>
          onChange({ priority: oneOf(taskPriorities, value) ?? values.priority })
        }
      />
      <ChoiceButton
        label={t('tasks.fields.assignee')}
        options={[options.nobody, ...options.person]}
        value={values.assigneeId ?? NONE}
        onChange={(value) => onChange({ assigneeId: value === NONE ? undefined : value })}
      />
      {options.label.length > 0 && (
        <Picker
          isMultiple
          label={t('tasks.fields.labels')}
          options={options.label}
          selected={values.labelIds}
          searchLabel={t('common.find')}
          emptyText={t('common.nothingFound')}
          onChange={(labelIds) => onChange({ labelIds })}
          trigger={
            <Button
              aria-label={t('tasks.fieldValue', {
                field: t('tasks.fields.labels'),
                value: labelNames || t('tasks.noValue'),
              })}
            >
              <span className="max-w-40 truncate">{labelNames || t('tasks.fields.labels')}</span>
              <ChevronDown aria-hidden size={iconSize.small} className="text-ink-muted" />
            </Button>
          }
        />
      )}
      <label className="flex items-center gap-2">
        <span className="whitespace-nowrap text-ink-muted">{t('tasks.fields.dueDate')}</span>
        <TextInput
          type="date"
          value={values.dueDate ?? ''}
          onChange={(event) => onChange({ dueDate: event.target.value || undefined })}
          className="max-w-40"
        />
      </label>
    </div>
  );
}
