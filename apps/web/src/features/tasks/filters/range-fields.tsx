/** Filters with a start and an end: dates, points and estimates. */
import { useTranslation } from 'react-i18next';
import { TextInput } from '@zensuite/ui';
import type { RangeFilter, TaskFilterValues } from './task-filter-values.ts';

const MINUTES_PER_HOUR = 60;

type Range = {
  key: 'due' | 'start' | 'points' | 'estimate';
  from: RangeFilter;
  to: RangeFilter;
  type: 'date' | 'number';
  /** People think in hours; tasks store minutes. */
  factor?: number;
};

const ranges: Range[] = [
  { key: 'due', from: 'dueFrom', to: 'dueTo', type: 'date' },
  { key: 'start', from: 'startFrom', to: 'startTo', type: 'date' },
  { key: 'points', from: 'pointsMin', to: 'pointsMax', type: 'number' },
  {
    key: 'estimate',
    from: 'estimateMin',
    to: 'estimateMax',
    type: 'number',
    factor: MINUTES_PER_HOUR,
  },
];

type RangeFieldsProps = {
  filters: TaskFilterValues;
  onChange: (filters: TaskFilterValues) => void;
};

export function RangeFields({ filters, onChange }: RangeFieldsProps) {
  const { t } = useTranslation();

  function renderEnd({ type, factor }: Range, name: RangeFilter, label: string) {
    const value = filters[name];
    const shown = factor && value ? String(Number(value) / factor) : (value ?? '');
    return (
      <TextInput
        type={type}
        min={type === 'number' ? 0 : undefined}
        step={factor ? 'any' : undefined}
        aria-label={label}
        placeholder={label}
        value={shown}
        onChange={({ target }) => {
          const text =
            factor && target.value ? String(Number(target.value) * factor) : target.value;
          onChange({ [name]: text || undefined });
        }}
      />
    );
  }

  return ranges.map((range) => (
    <fieldset key={range.key} className="flex flex-col">
      <legend className="mb-1.5 font-medium">{t(`filters.${range.key}`)}</legend>
      <div className="grid grid-cols-2 gap-2">
        {renderEnd(range, range.from, t('filters.from'))}
        {renderEnd(range, range.to, t('filters.to'))}
      </div>
    </fieldset>
  ));
}
