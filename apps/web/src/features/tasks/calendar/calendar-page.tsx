/** Calendar view of a project: one month of due dates. */
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { addDays, endOfMonth, startOfMonth, startOfWeek } from '../../../plan-dates.ts';
import { scheduleQuery } from '../data/task-queries.ts';
import { MonthNavigation } from '../views/month-navigation.tsx';
import { useProjectView } from '../views/use-project-view.ts';
import { ViewFrame } from '../views/view-frame.tsx';
import { MonthCalendar } from './month-calendar.tsx';

const DAYS_TO_SUNDAY = 6;

export function CalendarPage() {
  const { projectKey, filters, month, change } = useProjectView();
  const project = useProject(projectKey);
  const format = useFormatters();
  const shownMonth = startOfMonth(month ?? format.today());
  // The first and last week also show days of the months around this one.
  const from = startOfWeek(shownMonth);
  const to = addDays(startOfWeek(endOfMonth(shownMonth)), DAYS_TO_SUNDAY);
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
      controls={<MonthNavigation month={shownMonth} onChange={(next) => change({ month: next })} />}
      skeleton={<Skeleton className="mb-4 flex-1" />}
    >
      {({ tasks }) => <MonthCalendar month={shownMonth} from={from} to={to} tasks={tasks} />}
    </ViewFrame>
  );
}
