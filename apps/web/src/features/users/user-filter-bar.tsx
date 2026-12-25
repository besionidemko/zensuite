/** Search and filters above the account list. */
import { useTranslation } from 'react-i18next';
import { elevatedRoles, userStatuses } from '@zensuite/contracts';
import { Select } from '@zensuite/ui';
import { FilterSearch } from '../../components/filter-search.tsx';
import type { UserFilters } from './users-api.ts';

const ANY = 'any';

type UserFilterBarProps = {
  filters: UserFilters;
  onFiltersChange: (filters: UserFilters) => void;
};

export function UserFilterBar({ filters, onFiltersChange }: UserFilterBarProps) {
  const { t } = useTranslation();
  const roleOptions = [
    { value: ANY, label: t('users.allRoles') },
    ...elevatedRoles.map((role) => ({ value: role, label: t(`roles.${role}`) })),
  ] as const;
  const statusOptions = [
    { value: ANY, label: t('users.allStatuses') },
    ...userStatuses.map((status) => ({ value: status, label: t(`users.${status}`) })),
  ] as const;

  return (
    <div className="flex flex-col gap-2 pb-4 md:flex-row">
      <FilterSearch
        label={t('users.search')}
        initialValue={filters.search ?? ''}
        onSearch={(search) => onFiltersChange({ ...filters, search })}
        className="md:max-w-sm"
      />
      <div className="flex gap-2">
        <Select
          aria-label={t('users.filterByRole')}
          value={filters.role ?? ANY}
          options={roleOptions}
          onValueChange={(role) =>
            onFiltersChange({ ...filters, role: role === ANY ? undefined : role })
          }
          className="md:w-40"
        />
        <Select
          aria-label={t('users.filterByStatus')}
          value={filters.status ?? ANY}
          options={statusOptions}
          onValueChange={(status) =>
            onFiltersChange({ ...filters, status: status === ANY ? undefined : status })
          }
          className="md:w-40"
        />
      </div>
    </div>
  );
}
