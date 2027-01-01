/** Everyone's working hours and holidays, with those that differ from the company's. */
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatDuration,
  type HolidayCalendar,
  type Page,
  type PersonSchedule,
  type TimeSettings,
} from '@zensuite/contracts';
import { IconButton, iconSize, MessageState } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { usePagedList } from '../../api/use-paged-list.ts';
import { FilterSearch } from '../../components/filter-search.tsx';
import { PagedTable, type TableColumn } from '../../components/paged-table.tsx';
import { PersonLabel } from '../../components/person-label.tsx';
import { sumOf } from './day-hours.ts';
import { ScheduleDialog } from './schedule-dialog.tsx';
import { SCHEDULES_KEY } from './time-settings-api.ts';

type ScheduleTableProps = {
  settings: TimeSettings;
  calendars: readonly HolidayCalendar[];
  search: string | undefined;
  onSearch: (search: string | undefined) => void;
};

export function ScheduleTable({ settings, calendars, search, onSearch }: ScheduleTableProps) {
  const { t } = useTranslation();
  const [edited, setEdited] = useState<PersonSchedule>();
  const people = usePagedList({
    queryKey: [...SCHEDULES_KEY, search],
    loadPage: (cursor, signal) =>
      fetchData<Page<PersonSchedule>>('/time-settings/schedules', {
        query: { search, cursor },
        signal,
      }),
  });
  const hoursOf = ({ minutesByWeekday }: PersonSchedule) =>
    minutesByWeekday
      ? t('timeSettings.perWeek', { time: formatDuration(sumOf(minutesByWeekday)) })
      : t('timeSettings.asCompany');

  const columns: TableColumn<PersonSchedule>[] = [
    {
      key: 'person',
      header: t('people.person'),
      render: (person) => <PersonLabel {...person} phoneDetails={hoursOf(person)} />,
    },
    {
      key: 'hours',
      header: t('timeSettings.workingHours'),
      hiddenOnPhone: true,
      render: hoursOf,
    },
    {
      key: 'calendar',
      header: t('timeSettings.calendar'),
      hiddenOnPhone: true,
      render: ({ holidayCalendarId }) =>
        calendars.find(({ id }) => id === holidayCalendarId)?.name ?? t('timeSettings.asCompany'),
    },
    {
      key: 'actions',
      header: t('users.actions'),
      isHeaderHidden: true,
      className: 'w-14 text-right',
      render: (person) => (
        <IconButton
          label={t('timeSettings.editSchedule', { name: person.fullName })}
          icon={<Pencil aria-hidden size={iconSize.small} />}
          onClick={() => setEdited(person)}
        />
      ),
    },
  ];

  return (
    <>
      <FilterSearch
        label={t('people.search')}
        value={search ?? ''}
        onSearch={onSearch}
        className="mb-4 max-w-sm"
      />
      <PagedTable
        label={t('timeSettings.schedules')}
        list={people}
        columns={columns}
        empty={
          <MessageState title={t('people.emptyTitle')} description={t('people.emptyDescription')} />
        }
      />
      {edited && (
        <ScheduleDialog
          person={edited}
          {...{ settings, calendars }}
          onClose={() => setEdited(undefined)}
        />
      )}
    </>
  );
}
