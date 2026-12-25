/** One filter as a button that says what is chosen and opens the choices. */
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize, Picker } from '@zensuite/ui';
import { choicesOf, toFilterText } from './task-filter-values.ts';
import type { FilterField } from './use-filter-fields.ts';

type FilterPickerProps = {
  field: FilterField;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  className?: string;
};

export function FilterPicker({ field, value, onChange, className }: FilterPickerProps) {
  const { t } = useTranslation();
  const chosen = choicesOf(value);
  const [first, ...others] = field.options.filter((option) => chosen.includes(option.value));

  return (
    <Picker
      isMultiple
      label={field.label}
      options={field.options}
      selected={chosen}
      searchLabel={t('common.find')}
      emptyText={t('common.nothingFound')}
      onChange={(choices) => onChange(toFilterText(choices))}
      trigger={
        <Button className={clsx('min-w-0 shrink', first && 'border-accent', className)}>
          <span className="min-w-0 flex-1 truncate text-left">
            {field.label}
            {first && `: ${first.label}`}
            {others.length > 0 && ` +${String(others.length)}`}
          </span>
          <ChevronDown aria-hidden size={iconSize.small} className="shrink-0 text-ink-muted" />
        </Button>
      }
    />
  );
}
