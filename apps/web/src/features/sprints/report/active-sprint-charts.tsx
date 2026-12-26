/** How the running sprint is going, up to this moment. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { sprintProgressQuery } from '../../../api/sprints.ts';
import { PageError } from '../../../components/page-error.tsx';
import { useProjectView } from '../../tasks/views/use-project-view.ts';
import { BurnCharts } from '../charts/burn-charts.tsx';
import { describeWork, percentOf } from '../measures.ts';
import { StatList } from '../stat-list.tsx';
import { ChartsSkeleton } from './charts-skeleton.tsx';

type ActiveSprintChartsProps = { projectKey: string; sprintId: string };

export function ActiveSprintCharts({ projectKey, sprintId }: ActiveSprintChartsProps) {
  const { t } = useTranslation();
  const { measure } = useProjectView();
  const { data, error, refetch } = useQuery(sprintProgressQuery(projectKey, sprintId));
  if (error && !data) return <PageError error={error} reset={() => void refetch()} />;
  if (!data) return <ChartsSkeleton />;

  const now = data.days.at(-1);
  const scope = now?.scope ?? data.committed;
  const done = now?.done ?? { points: 0, minutes: 0, tasks: 0 };
  const remaining = {
    points: scope.points - done.points,
    minutes: scope.minutes - done.minutes,
    tasks: scope.tasks - done.tasks,
  };
  return (
    <div className="flex flex-col gap-8 pb-8">
      <StatList
        stats={[
          {
            label: t('sprints.series.done'),
            value: describeWork(done, measure, t),
            note: `${String(percentOf(done[measure], scope[measure]))}%`,
          },
          {
            label: t('sprints.series.remaining'),
            value: describeWork(remaining, measure, t),
          },
          { label: t('sprints.series.scope'), value: describeWork(scope, measure, t) },
          {
            label: t('sprints.series.committed'),
            value: describeWork(data.committed, measure, t),
          },
        ]}
      />
      <BurnCharts progress={data} measure={measure} />
    </div>
  );
}
