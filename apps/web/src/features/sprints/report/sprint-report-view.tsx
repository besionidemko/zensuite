/** The report a sprint left when it closed. It never changes, so it also names what is gone since. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { SprintReport } from '@zensuite/contracts';
import { sprintReportQuery } from '../../../api/sprints.ts';
import { PageError } from '../../../components/page-error.tsx';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { useProjectView } from '../../tasks/views/use-project-view.ts';
import type { WorkMeasure } from '../../tasks/views/view-search.ts';
import { BurnCharts } from '../charts/burn-charts.tsx';
import { describeWork, percentOf } from '../measures.ts';
import { StatList } from '../stat-list.tsx';
import { ChartsSkeleton } from './charts-skeleton.tsx';
import { ReportedTasks } from './reported-tasks.tsx';

function ReportStats({ report, measure }: { report: SprintReport; measure: WorkMeasure }) {
  const { t } = useTranslation();
  const { committed, completed, unfinished, added, removed } = report;
  const inWords = (work: typeof committed) => describeWork(work, measure, t);
  const percent = percentOf(completed[measure], committed[measure]);
  return (
    <StatList
      stats={[
        { label: t('sprints.series.committed'), value: inWords(committed) },
        {
          label: t('sprints.series.completed'),
          value: inWords(completed),
          note: committed[measure] > 0 ? t('sprints.report.ofCommitted', { percent }) : undefined,
        },
        { label: t('sprints.report.unfinished'), value: inWords(unfinished) },
        { label: t('sprints.report.added'), value: inWords(added) },
        { label: t('sprints.report.removed'), value: inWords(removed) },
      ]}
    />
  );
}

type SprintReportViewProps = { projectKey: string; sprintId: string };

export function SprintReportView({ projectKey, sprintId }: SprintReportViewProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { measure } = useProjectView();
  const { data: report, error, refetch } = useQuery(sprintReportQuery(projectKey, sprintId));
  if (error && !report) return <PageError error={error} reset={() => void refetch()} />;
  if (!report) return <ChartsSkeleton />;

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex max-w-prose flex-col gap-1">
        {report.goal && <p className="break-words">{report.goal}</p>}
        <p className="text-sm text-ink-muted">
          {t('sprints.report.completedOn', { date: format.day(report.completedOn) })}
          {report.unfinished.tasks > 0 &&
            `. ${t('sprints.report.movedTo', { name: report.movedTo ?? t('sprints.backlog') })}`}
        </p>
      </div>
      <ReportStats report={report} measure={measure} />
      <BurnCharts progress={report} measure={measure} />
      <section>
        <h3 className="pb-2 font-semibold">{t('sprints.report.tasks')}</h3>
        <ReportedTasks tasks={report.tasks} />
      </section>
    </div>
  );
}
