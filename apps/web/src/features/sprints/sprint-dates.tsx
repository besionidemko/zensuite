/** When a sprint runs and how much time is left. */
import { useTranslation } from 'react-i18next';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { daysBetween } from '../../plan-dates.ts';

type SprintDatesProps = {
  sprint: { startDate: string; endDate: string };
  /** Only a running sprint has time left. */
  isRunning?: boolean;
};

export function SprintDates({ sprint, isRunning = false }: SprintDatesProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const daysLeft = daysBetween(format.today(), sprint.endDate);
  return (
    <span className="tabular-nums">
      {t('sprints.dates', {
        start: format.shortDay(sprint.startDate),
        end: format.shortDay(sprint.endDate),
      })}
      {isRunning && daysLeft > 0 && ` · ${t('sprints.daysLeft', { count: daysLeft })}`}
      {isRunning && daysLeft === 0 && ` · ${t('sprints.endsToday')}`}
      {isRunning && daysLeft < 0 && ` · ${t('sprints.daysOver', { count: -daysLeft })}`}
    </span>
  );
}
