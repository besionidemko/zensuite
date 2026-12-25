/** Company directory: find a colleague, their job and their manager. */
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

  return (
    <>
      <PageHeader title={t('people.title')} />
      <FilterSearch
        label={t('people.search')}
        value={filters.search ?? ''}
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
            action={<Button onClick={() => onFiltersChange({})}>{t('common.clearFilters')}</Button>}
          />
        }
      />
    </>
  );
}
