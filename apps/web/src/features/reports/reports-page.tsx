/** Reports about recorded time, on screen and as files. */
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { MessageState, Notice } from '@zensuite/ui';
import { reportQuery } from '../../api/reports.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { ExportList } from './export-list.tsx';
import { ExportMenu } from './export-menu.tsx';
import { ReportFilters } from './report-filters.tsx';
import { isPossiblePeriod, toReportQuery, type ReportSearch } from './report-search.ts';
import { ReportTableView } from './report-table-view.tsx';

type ReportsPageProps = { search: ReportSearch; onChange: (changes: ReportSearch) => void };

export function ReportsPage({ search, onChange }: ReportsPageProps) {
  const { t } = useTranslation();
  const query = toReportQuery(search, useFormatters().today());
  const isPossible = isPossiblePeriod(query);
  const { data, error, refetch, isPlaceholderData } = useQuery({
    ...reportQuery(query),
    enabled: isPossible,
  });

  function renderReport() {
    if (!isPossible) return <Notice tone="warning">{t('reports.wrongPeriod')}</Notice>;
    if (error) return <PageError error={error} reset={() => void refetch()} />;
    if (!data) return <LinesSkeleton />;
    if (data.rowCount === 0) {
      return (
        <MessageState title={t('reports.emptyTitle')} description={t('reports.emptyDescription')} />
      );
    }
    return (
      // The report before stays readable while the next one loads.
      <div aria-busy={isPlaceholderData} className={clsx(isPlaceholderData && 'opacity-60')}>
        <ReportTableView label={t(`reports.kinds.${query.kind}`)} report={data} />
      </div>
    );
  }
  return (
    <>
      <PageHeader
        title={t('reports.title')}
        action={
          <ExportMenu query={query} isDisabled={!isPossible || !data || data.rowCount === 0} />
        }
      />
      <ReportFilters query={query} personName={search.personName} onChange={onChange} />
      {renderReport()}
      <ExportList />
    </>
  );
}
