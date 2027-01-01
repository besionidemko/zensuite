/** The person's own time, one week at a time. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ownWeekQuery } from '../../api/time.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { OwnWeek } from './own-week.tsx';
import { WeekNavigation } from './week-navigation.tsx';

export function TimesheetPage({ day }: { day: string | undefined }) {
  const { t } = useTranslation();
  const query = ownWeekQuery(day);
  const { data: week, error, refetch } = useQuery(query);

  function renderWeek() {
    if (week) return <OwnWeek key={week.weekStart} week={week} weekKey={query.queryKey} />;
    if (error) return <PageError error={error} reset={() => void refetch()} />;
    return <LinesSkeleton />;
  }
  return (
    <>
      <PageHeader
        title={t('timesheet.title')}
        action={week && <WeekNavigation weekStart={week.weekStart} />}
      />
      {renderWeek()}
    </>
  );
}
