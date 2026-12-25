/** Company directory: find a colleague, their job and their manager. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Page, Person } from '@zensuite/contracts';
import { Button, MessageState } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { usePagedList } from '../../api/use-paged-list.ts';
import { FilterSearch } from '../../components/filter-search.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { PagedTable, type TableColumn } from '../../components/paged-table.tsx';
import { PersonLabel } from '../../components/person-label.tsx';

export type PeopleFilters = { search?: string | undefined };

type PeoplePageProps = {
  filters: PeopleFilters;
  onFiltersChange: (filters: PeopleFilters) => void;
};

export function PeoplePage({ filters, onFiltersChange }: PeoplePageProps) {
  const { t } = useTranslation();
  // A new key gives the search box a fresh start when the filters are cleared.
  const [searchKey, setSearchKey] = useState(0);
  const people = usePagedList({
    queryKey: ['people', filters],
    loadPage: (cursor, signal) =>
      fetchData<Page<Person>>('/people', { query: { ...filters, cursor }, signal }),
  });

  const columns: TableColumn<Person>[] = [
    {
      key: 'person',
      header: t('people.person'),
      render: (person) => <PersonLabel {...person} phoneDetails={person.jobTitle} />,
    },
    {
      key: 'jobTitle',
      header: t('people.jobTitle'),
      hiddenOnPhone: true,
      render: (person) => person.jobTitle,
    },
    {
      key: 'manager',
      header: t('people.manager'),
      hiddenOnPhone: true,
      render: (person) => person.manager?.fullName,
    },
  ];

  function clearFilters() {
    setSearchKey((key) => key + 1);
    onFiltersChange({});
  }

  return (
    <>
      <PageHeader title={t('people.title')} />
      <FilterSearch
        key={searchKey}
        label={t('people.search')}
        initialValue={filters.search ?? ''}
        onSearch={(search) => onFiltersChange({ search })}
        className="mb-4 max-w-sm"
      />
      <PagedTable
        label={t('people.title')}
        list={people}
        columns={columns}
        empty={
          <MessageState
            title={t('people.emptyTitle')}
            description={t('people.emptyDescription')}
            action={<Button onClick={clearFilters}>{t('common.clearFilters')}</Button>}
          />
        }
      />
    </>
  );
}
