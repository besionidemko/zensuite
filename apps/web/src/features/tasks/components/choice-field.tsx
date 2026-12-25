/** Shows a chosen value and changes it in place, or only shows it to people who may not edit. */
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { Picker, type PickerOption } from '@zensuite/ui';
import { inlineTriggerClasses } from './inline-classes.ts';

type ChoiceFieldProps = {
  label: string;
  options: readonly PickerOption<string>[];
  value: string;
  fallbackLabel?: string | undefined;
  canEdit: boolean;
  /** Where space is tight only the icon shows; the label still names the control. */
  isIconOnly?: boolean;
  onChange: (value: string) => void;
};

export function ChoiceField({
  label,
  options,
  value,
  fallbackLabel,
  canEdit,
  isIconOnly = false,
  onChange,
}: ChoiceFieldProps) {
  const { t } = useTranslation();
  const chosen = options.find((option) => option.value === value);
  const text = chosen?.label ?? fallbackLabel ?? t('tasks.noValue');
  const content = (
    <>
      {chosen?.icon}
      <span className={clsx('truncate', isIconOnly && 'sr-only')}>{text}</span>
    </>
  );
  if (!canEdit) {
    return (
      <span className="flex h-8 min-w-0 items-center gap-2 px-2" title={text}>
        {content}
      </span>
    );
  }

  return (
    <Picker
      label={label}
      options={options}
      selected={[value]}
      searchLabel={t('common.find')}
      emptyText={t('common.nothingFound')}
      onChange={onChange}
      trigger={
        <button
          type="button"
          aria-label={t('tasks.fieldValue', { field: label, value: text })}
          title={text}
          className={inlineTriggerClasses}
        >
          {content}
        </button>
      }
    />
  );
}
