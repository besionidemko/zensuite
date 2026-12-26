/** One sprint: where to go before it starts, its charts while it runs, its report afterwards. */
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { SprintReference } from '@zensuite/contracts';
import { Badge, buttonClasses, MessageState } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { PageNotFound } from '../../../components/page-not-found.tsx';
import { useProjectView } from '../../tasks/views/use-project-view.ts';
import { MeasureSelect } from '../measure-select.tsx';
import { SprintDates } from '../sprint-dates.tsx';
import { SprintNavigation } from '../sprint-navigation.tsx';
import { ActiveSprintCharts } from './active-sprint-charts.tsx';
import { SprintReportView } from './sprint-report-view.tsx';

type SprintContentProps = { projectKey: string; sprint: SprintReference };

function SprintContent({ projectKey, sprint }: SprintContentProps) {
  const { t } = useTranslation();
  if (sprint.status === 'completed') {
    return <SprintReportView projectKey={projectKey} sprintId={sprint.id} />;
  }
  if (sprint.status === 'active') {
    return <ActiveSprintCharts projectKey={projectKey} sprintId={sprint.id} />;
  }
  return (
    <MessageState
      title={t('sprints.notStartedTitle')}
      description={t('sprints.notStartedDescription')}
      action={
        <Link
          to="/projects/$projectKey/sprints"
          params={{ projectKey }}
          className={buttonClasses('primary')}
        >
          {t('sprints.goToPlanning')}
        </Link>
      }
    />
  );
}

export function SprintPage({ sprintId }: { sprintId: string }) {
  const { t } = useTranslation();
  const { projectKey } = useProjectView();
  const sprint = useProject(projectKey).sprints.find(({ id }) => id === sprintId);
  if (!sprint) return <PageNotFound />;
  const isActive = sprint.status === 'active';

  return (
    <>
      <SprintNavigation projectKey={projectKey}>
        {sprint.status !== 'planned' && <MeasureSelect />}
      </SprintNavigation>
      <header className="flex flex-wrap items-center gap-x-2 pb-4">
        <h2 className="text-lg font-semibold break-words">{sprint.name}</h2>
        <Badge tone={isActive ? 'accent' : 'neutral'}>
          {t(`sprints.statuses.${sprint.status}`)}
        </Badge>
        <span className="text-sm text-ink-muted">
          <SprintDates sprint={sprint} isRunning={isActive} />
        </span>
      </header>
      <SprintContent projectKey={projectKey} sprint={sprint} />
    </>
  );
}
