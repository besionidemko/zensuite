/** Timeline view of a project: when work starts and ends over three months. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MessageState, Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { addDays, addMonths, startOfMonth } from '../../../plan-dates.ts';
import { scheduleQuery } from '../data/task-queries.ts';
import { MonthNavigation } from '../views/month-navigation.tsx';
import { useProjectView } from '../views/use-project-view.ts';
import { ViewFrame } from '../views/view-frame.tsx';
import { TaskTimeline } from './task-timeline.tsx';

const SHOWN_MONTHS = 3;

export function TimelinePage() {
  const { t } = useTranslation();
  const { projectKey, filters, month, change } = useProjectView();
  const project = useProject(projectKey);
  const today = useFormatters().today();
  const from = startOfMonth(month ?? today);
  const to = addDays(addMonths(from, SHOWN_MONTHS), -1);
  const schedule = useQuery(scheduleQuery(projectKey, filters, { from, to }));

  return (
    <ViewFrame
      showsEmpty
      project={project}
      loaded={{
        data: schedule.data,
        error: schedule.error,
        retry: () => void schedule.refetch(),
        isEmpty: schedule.data?.tasks.length === 0,
        isTruncated: schedule.data?.isTruncated,
      }}
      controls={<MonthNavigation month={from} onChange={(next) => change({ month: next })} />}
      skeleton={<Skeleton className="mb-4 flex-1" />}
    >
      {({ tasks }) =>
        tasks.length > 0 ? (
          <TaskTimeline from={from} to={to} tasks={tasks} />
        ) : (
          <MessageState
            title={t('timeline.emptyTitle')}
            description={t('timeline.emptyDescription')}
          />
        )
      }
    </ViewFrame>
  );
}
