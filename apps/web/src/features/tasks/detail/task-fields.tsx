/** The facts about an open task: who, when, how much, and where it belongs. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskDetail } from '@zensuite/contracts';
import { ChoiceField } from '../components/choice-field.tsx';
import { choiceFieldOf, type ChoiceFieldName } from '../components/choice-fields.ts';
import { DateField } from '../components/date-field.tsx';
import { isOverdue } from '../components/is-overdue.ts';
import { LabelsField } from '../components/labels-field.tsx';
import { PointsField } from '../components/points-field.tsx';
import { useTaskOptions } from '../components/use-task-options.tsx';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import type { TaskChanges } from '../data/preview-changes.ts';
import { formatDuration } from './duration.ts';
import { DurationField } from './duration-field.tsx';
import { ParentField } from './parent-field.tsx';

type TaskFieldsProps = {
  task: TaskDetail;
  project: ProjectDetail;
  onChange: (changes: TaskChanges) => void;
};

function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-2">
      <span aria-hidden className="w-28 shrink-0 text-ink-muted">
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

type EstimateRowProps = Pick<TaskFieldsProps, 'task' | 'onChange'> & { canEdit: boolean };

function EstimateRow({ task, canEdit, onChange }: EstimateRowProps) {
  const { t } = useTranslation();
  const label = t('tasks.fields.estimate');
  return (
    <FieldRow label={label}>
      {canEdit ? (
        <DurationField
          label={label}
          minutes={task.estimateMinutes}
          onSave={(estimateMinutes) => onChange({ estimateMinutes })}
        />
      ) : (
        <span className="px-2">
          {task.estimateMinutes ? formatDuration(task.estimateMinutes) : t('tasks.noValue')}
        </span>
      )}
    </FieldRow>
  );
}

export function TaskFields({ task, project, onChange }: TaskFieldsProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const options = useTaskOptions(project);
  const canEdit = project.permissions.editTasks;

  function renderChoice(name: ChoiceFieldName) {
    const { toChanges, ...field } = choiceFieldOf(task, name, options);
    const label = t(`tasks.fields.${name}`);
    return (
      <FieldRow label={label}>
        <ChoiceField
          {...field}
          label={label}
          canEdit={canEdit}
          onChange={(value) => onChange(toChanges(value))}
        />
      </FieldRow>
    );
  }

  function renderDate(name: 'startDate' | 'dueDate') {
    const label = t(`tasks.fields.${name}`);
    return (
      <FieldRow label={label}>
        <DateField
          label={label}
          date={task[name]}
          text={task[name] ? format.day(task[name]) : t('tasks.noValue')}
          isOverdue={name === 'dueDate' && isOverdue(task, format.today())}
          canEdit={canEdit}
          onChange={(date) => onChange({ [name]: date })}
        />
      </FieldRow>
    );
  }

  return (
    <section aria-label={t('tasks.details')} className="flex flex-col">
      {renderChoice('status')}
      {renderChoice('assignee')}
      {renderChoice('priority')}
      {renderDate('dueDate')}
      <FieldRow label={t('tasks.fields.labels')}>
        <LabelsField
          labels={task.labels}
          options={options.label}
          canEdit={canEdit}
          onChange={(labelIds) => onChange({ labelIds })}
        />
      </FieldRow>
      {renderChoice('type')}
      <FieldRow label={t('tasks.fields.parent')}>
        <ParentField task={task} canEdit={canEdit} onChange={onChange} />
      </FieldRow>
      {renderDate('startDate')}
      <FieldRow label={t('tasks.fields.points')}>
        <PointsField
          points={task.points}
          canEdit={canEdit}
          onChange={(points) => onChange({ points })}
          className="max-w-24"
        />
      </FieldRow>
      <EstimateRow task={task} canEdit={canEdit} onChange={onChange} />
      {project.components.length > 0 && renderChoice('component')}
      {project.sprints.length > 0 && renderChoice('sprint')}
      {project.milestones.length > 0 && renderChoice('milestone')}
      {renderChoice('reporter')}
    </section>
  );
}
