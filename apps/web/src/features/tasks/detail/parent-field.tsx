/** The larger piece of work a task belongs to. */
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TaskDetail } from '@zensuite/contracts';
import { IconButton, iconSize } from '@zensuite/ui';
import { TaskLink } from '../components/task-link.tsx';
import type { TaskChanges } from '../data/preview-changes.ts';
import { TaskSearchField } from './task-search-field.tsx';

type ParentFieldProps = {
  task: TaskDetail;
  canEdit: boolean;
  onChange: (changes: TaskChanges) => void;
};

export function ParentField({ task, canEdit, onChange }: ParentFieldProps) {
  const { t } = useTranslation();
  const { parent } = task;
  if (parent) {
    return (
      <span className="flex items-center">
        <TaskLink taskKey={parent.key} className="min-w-0 truncate px-2 hover:underline">
          <span className="text-sm text-ink-muted">{parent.key}</span> {parent.title}
        </TaskLink>
        {canEdit && (
          <IconButton
            label={t('tasks.removeParent')}
            icon={<X aria-hidden size={iconSize.small} />}
            onClick={() => onChange({ parentKey: null })}
            className="size-8"
          />
        )}
      </span>
    );
  }
  // An epic is the largest kind of work, so nothing can hold it.
  if (!canEdit || task.type === 'epic') return <span className="px-2">{t('tasks.noValue')}</span>;
  return (
    <TaskSearchField
      label={t('tasks.fields.parent')}
      excludedKeys={[task.key]}
      onChoose={(parentKey) => onChange({ parentKey })}
      trigger={
        <button
          type="button"
          aria-label={t('tasks.fieldValue', {
            field: t('tasks.fields.parent'),
            value: t('tasks.noValue'),
          })}
          className="flex h-8 items-center rounded-md px-2 transition-colors hover:bg-surface-hover pointer-coarse:h-control"
        >
          {t('tasks.noValue')}
        </button>
      }
    />
  );
}
