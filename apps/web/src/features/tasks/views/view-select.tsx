/** Small choice about how a view is arranged, such as grouping, with its name inside the button. */
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize, Picker } from '@zensuite/ui';

type ViewSelectProps<Value extends string> = {
  label: string;
  icon: LucideIcon;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

export function ViewSelect<Value extends string>({
  label,
  icon: Icon,
  value,
  options,
  onChange,
}: ViewSelectProps<Value>) {
  const { t } = useTranslation();
  const chosen = options.find((option) => option.value === value);
  return (
    <Picker
      label={label}
      options={options}
      selected={[value]}
      searchLabel={t('common.find')}
      emptyText={t('common.nothingFound')}
      align="end"
      onChange={onChange}
      trigger={
        <Button aria-label={t('tasks.fieldValue', { field: label, value: chosen?.label ?? '' })}>
          <Icon aria-hidden size={iconSize.small} className="text-ink-muted" />
          <span className="hidden sm:inline">{chosen?.label}</span>
          <ChevronDown aria-hidden size={iconSize.small} className="text-ink-muted" />
        </Button>
      }
    />
  );
}
