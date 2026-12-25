/** Account administration: who has access, with which roles. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ManagedUser } from '@zensuite/contracts';
import { Badge, Button, MessageState } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { PagedTable, type TableColumn } from '../../components/paged-table.tsx';
import { PersonLabel } from '../../components/person-label.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { UserActions } from './user-actions.tsx';
import { RoleBadges, StatusBadge } from './user-badges.tsx';
import { UserFilterBar } from './user-filter-bar.tsx';
import { useUsers, type UserFilters } from './users-api.ts';

type UsersPageProps = {
  filters: UserFilters;
  onFiltersChange: (filters: UserFilters) => void;
};

function useUserColumns(): TableColumn<ManagedUser>[] {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const { id: currentUserId } = useCurrentUser();

  return [
    {
      key: 'person',
      header: t('users.person'),
      className: 'md:w-2/5',
      render: (user) => (
        <PersonLabel
          {...user}
          badge={user.id === currentUserId && <Badge>{t('users.you')}</Badge>}
          phoneDetails={
            <span className="flex flex-wrap gap-1">
              <RoleBadges roles={user.roles} />
              <StatusBadge status={user.status} />
            </span>
          }
        />
      ),
    },
    {
      key: 'roles',
      header: t('users.roles'),
      hiddenOnPhone: true,
      render: (user) => <RoleBadges roles={user.roles} />,
    },
    {
      key: 'status',
      header: t('users.status'),
      hiddenOnPhone: true,
      className: 'w-32',
      render: (user) => <StatusBadge status={user.status} />,
    },
    {
      key: 'lastSeen',
      header: t('users.lastSeen'),
      hiddenOnPhone: true,
      className: 'w-40 text-ink-muted tabular-nums first-letter:uppercase',
      render: (user) => (user.lastSeenAt ? timeAgo(user.lastSeenAt) : t('users.never')),
    },
    {
      key: 'actions',
      header: t('users.actions'),
      isHeaderHidden: true,
      className: 'w-16 text-right',
      // Administrators cannot change their own account, so no menu is offered there.
      render: (user) => user.id !== currentUserId && <UserActions user={user} />,
    },
  ];
}

export function UsersPage({ filters, onFiltersChange }: UsersPageProps) {
  const { t } = useTranslation();
  // A new key gives the search box a fresh start when the filters are cleared.
  const [filterKey, setFilterKey] = useState(0);
  const users = useUsers(filters);
  const columns = useUserColumns();

  function clearFilters() {
    setFilterKey((key) => key + 1);
    onFiltersChange({});
  }

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.description')} />
      <UserFilterBar key={filterKey} filters={filters} onFiltersChange={onFiltersChange} />
      <PagedTable
        label={t('users.title')}
        list={users}
        columns={columns}
        empty={
          <MessageState
            title={t('users.emptyTitle')}
            description={t('users.emptyDescription')}
            action={<Button onClick={clearFilters}>{t('common.clearFilters')}</Button>}
          />
        }
      />
    </>
  );
}
