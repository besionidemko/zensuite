/** A due date in plain words, marked when the day has passed and the work is not finished. */
import clsx from 'clsx';
import { CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { iconSize } from '@zensuite/ui';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { isOverdue } from './is-overdue.ts';

type DueDateProps = { task: Pick<TaskSummary, 'dueDate' | 'status'> };

export function DueDate({ task }: DueDateProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { dueDate } = task;
  if (!dueDate) return null;
  const isLate = isOverdue(task, format.today());

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 whitespace-nowrap',
        isLate ? 'font-medium text-danger-ink' : 'text-ink-muted',
      )}
    >
      {isLate && <CalendarClock aria-hidden size={iconSize.small} />}
      <span className="sr-only">{t(isLate ? 'tasks.overdueSince' : 'tasks.dueOn')} </span>
      <time dateTime={dueDate}>{format.shortDay(dueDate)}</time>
    </span>
  );
}
