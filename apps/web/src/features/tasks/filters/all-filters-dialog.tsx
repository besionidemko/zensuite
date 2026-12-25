/** Every filter in one place. On phones this is where all filters are set. */
import { useTranslation } from 'react-i18next';
import { Button, Dialog, DialogActions, Field, TextInput } from '@zensuite/ui';
import { FilterPicker } from './filter-picker.tsx';
import { RangeFields } from './range-fields.tsx';
import type { TaskFilterValues } from './task-filter-values.ts';
import type { FilterField } from './use-filter-fields.ts';

type AllFiltersDialogProps = {
  fields: FilterField[];
  filters: TaskFilterValues;
  onChange: (filters: TaskFilterValues) => void;
  onClear: () => void;
  onClose: () => void;
};

export function AllFiltersDialog({
  fields,
  filters,
  onChange,
  onClear,
  onClose,
}: AllFiltersDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog size="wide" title={t('filters.title')} closeLabel={t('common.close')} onClose={onClose}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          {fields.map((field) => (
            <FilterPicker
              key={field.name}
              field={field}
              value={filters[field.name]}
              onChange={(value) => onChange({ [field.name]: value })}
            />
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <RangeFields filters={filters} onChange={onChange} />
          <Field label={t('tasks.fields.parent')} help={t('filters.parentHelp')}>
            {(control) => (
              <TextInput
                {...control}
                defaultValue={filters.parent}
                onBlur={({ target }) => {
                  onChange({ parent: target.value.trim().toUpperCase() || undefined });
                }}
              />
            )}
          </Field>
        </div>
      </div>
      <DialogActions>
        <Button onClick={onClear}>{t('common.clearFilters')}</Button>
        <Button variant="primary" onClick={onClose}>
          {t('filters.show')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
