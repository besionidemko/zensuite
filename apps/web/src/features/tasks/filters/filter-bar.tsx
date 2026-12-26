/** Search and filters above a list of tasks. Everything chosen here is kept in the address. */
import { ListFilter } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize } from '@zensuite/ui';
import { FilterSearch } from '../../../components/filter-search.tsx';
import type { ProjectChoices } from '../components/use-task-options.tsx';
import { AllFiltersDialog } from './all-filters-dialog.tsx';
import { FilterPicker } from './filter-picker.tsx';
import {
  countFilters,
  noFilters,
  type ChoiceFilter,
  type TaskFilterValues,
} from './task-filter-values.ts';
import { useFilterFields } from './use-filter-fields.ts';

/** The filters used most stay visible; the rest are one click away. */
const QUICK_FILTERS = 4;

type FilterBarProps = {
  project: ProjectChoices;
  filters: TaskFilterValues;
  onFiltersChange: (filters: TaskFilterValues) => void;
  /** A filter that the current view decides itself. */
  fixedFilter?: ChoiceFilter;
  /** Controls of the current view, such as grouping. */
  children?: ReactNode;
};

export function FilterBar({
  project,
  filters,
  onFiltersChange,
  fixedFilter,
  children,
}: FilterBarProps) {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const fields = useFilterFields(project).filter(({ name }) => name !== fixedFilter);
  const activeCount = countFilters(filters);

  const clear = () => onFiltersChange(noFilters);

  return (
    <div className="flex flex-wrap items-center gap-2 pb-3">
      <FilterSearch
        label={t('filters.search')}
        value={filters.search ?? ''}
        onSearch={(search) => onFiltersChange({ search })}
        className="min-w-40 flex-1 md:max-w-56"
      />
      {fields.slice(0, QUICK_FILTERS).map((field) => (
        <FilterPicker
          key={field.name}
          field={field}
          value={filters[field.name]}
          onChange={(value) => onFiltersChange({ [field.name]: value })}
          className="max-w-44 max-lg:hidden"
        />
      ))}
      <Button
        icon={<ListFilter aria-hidden size={iconSize.small} />}
        onClick={() => setIsDialogOpen(true)}
      >
        {t('filters.all')}
        {activeCount > 0 && ` (${String(activeCount)})`}
      </Button>
      {(activeCount > 0 || filters.search) && (
        <Button variant="quiet" onClick={clear}>
          {t('common.clear')}
        </Button>
      )}
      {children && <div className="flex items-center gap-2 md:ml-auto">{children}</div>}
      {isDialogOpen && (
        <AllFiltersDialog
          fields={fields}
          filters={filters}
          onChange={onFiltersChange}
          onClear={clear}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </div>
  );
}
