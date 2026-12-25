/** Title of an open task, edited in place. */
import { useTranslation } from 'react-i18next';
import type { TaskChanges } from '../data/preview-changes.ts';
import { InlineText } from './inline-text.tsx';

const MAXIMUM_LENGTH = 250;

type TaskTitleProps = {
  title: string;
  canEdit: boolean;
  onChange: (changes: TaskChanges) => void;
};

export function TaskTitle({ title, canEdit, onChange }: TaskTitleProps) {
  const { t } = useTranslation();
  if (!canEdit) return <h1 className="text-xl font-semibold break-words">{title}</h1>;
  return (
    <h1 className="flex text-xl font-semibold">
      <InlineText
        label={t('tasks.fields.title')}
        text={title}
        maxLength={MAXIMUM_LENGTH}
        onSave={(next) => onChange({ title: next })}
        className="-mx-2 flex-1 py-1"
      />
    </h1>
  );
}
