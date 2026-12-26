/** Velocity over the completed sprints and the way to each report. */
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { CompletedSprint } from '@zensuite/contracts';
import { MessageState } from '@zensuite/ui';
import { completedSprintsQuery } from '../../../api/sprints.ts';
import { PageError } from '../../../components/page-error.tsx';
import { useProjectView } from '../../tasks/views/use-project-view.ts';
import { averageVelocity, VELOCITY_SPRINTS } from '../charts/chart-rows.ts';
import { VelocityChart } from '../charts/velocity-chart.tsx';
import { MeasureSelect } from '../measure-select.tsx';
import { describeShare, describeWork } from '../measures.ts';
import { SprintDates } from '../sprint-dates.tsx';
import { SprintNavigation } from '../sprint-navigation.tsx';
import { StatList } from '../stat-list.tsx';
import { ChartsSkeleton } from './charts-skeleton.tsx';

type SprintsProps = { projectKey: string; sprints: readonly CompletedSprint[] };

function ReportLinks({ projectKey, sprints }: SprintsProps) {
  const { t } = useTranslation();
  const { measure } = useProjectView();
  return (
    <ul>
      {sprints.map((sprint) => (
        <li key={sprint.id} className="border-b border-line">
          <Link
            to="/projects/$projectKey/sprints/$sprintId"
            params={{ projectKey, sprintId: sprint.id }}
            search={{ measure }}
            className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-0.5 rounded-md px-2 py-2 transition-colors hover:bg-surface-hover"
          >
            <span className="font-medium">{sprint.name}</span>
            <span className="text-sm text-ink-muted">
              <SprintDates sprint={sprint} />
            </span>
            <span className="ml-auto text-sm tabular-nums">
              {describeShare(sprint.completed, sprint.committed, measure, t)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Velocity({ projectKey, sprints }: SprintsProps) {
  const { t } = useTranslation();
  const { measure } = useProjectView();
  const average = averageVelocity(sprints.map(({ completed }) => completed[measure])) ?? 0;
  const amount = { points: average, minutes: average, tasks: average };
  return (
    <div className="flex flex-col gap-8 pb-8">
      <h2 className="sr-only">{t('sprints.completed')}</h2>
      <StatList
        stats={[
          {
            label: t('sprints.averageOf', { count: Math.min(sprints.length, VELOCITY_SPRINTS) }),
            value: describeWork(amount, measure, t),
          },
        ]}
      />
      <VelocityChart sprints={sprints} measure={measure} />
      <ReportLinks projectKey={projectKey} sprints={sprints} />
    </div>
  );
}

export function CompletedSprintsPage() {
  const { t } = useTranslation();
  const { projectKey } = useProjectView();
  const { data: sprints, error, refetch } = useQuery(completedSprintsQuery(projectKey));

  function renderContent() {
    if (error && !sprints) return <PageError error={error} reset={() => void refetch()} />;
    if (!sprints) return <ChartsSkeleton />;
    if (sprints.length > 0) return <Velocity projectKey={projectKey} sprints={sprints} />;
    return (
      <MessageState
        title={t('sprints.noCompletedTitle')}
        description={t('sprints.noCompletedDescription')}
      />
    );
  }

  return (
    <>
      <SprintNavigation projectKey={projectKey}>
        {sprints && sprints.length > 0 && <MeasureSelect />}
      </SprintNavigation>
      {renderContent()}
    </>
  );
}
