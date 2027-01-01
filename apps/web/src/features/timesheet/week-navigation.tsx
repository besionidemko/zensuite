/** Moves between weeks. */
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { addDays, DAYS_PER_WEEK, weekEndOf } from '@zensuite/contracts';
import { buttonClasses, iconButtonClasses, iconSize } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';

export function WeekNavigation({ weekStart }: { weekStart: string }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const today = format.today();
  const next = addDays(weekStart, DAYS_PER_WEEK);
  return (
    <div className="flex items-center gap-1">
      <Link
        to="/timesheet"
        search={{ day: addDays(weekStart, -DAYS_PER_WEEK) }}
        aria-label={t('timesheet.previous')}
        className={iconButtonClasses()}
      >
        <ChevronLeft aria-hidden size={iconSize.medium} />
      </Link>
      <span className="min-w-44 text-center font-medium">
        {t('timesheet.week', {
          first: format.shortDay(weekStart),
          last: format.day(weekEndOf(weekStart)),
        })}
      </span>
      {/* Time cannot be recorded ahead, so there is nothing to do in later weeks. */}
      {next <= today && (
        <>
          <Link
            to="/timesheet"
            search={{ day: next }}
            aria-label={t('timesheet.next')}
            className={iconButtonClasses()}
          >
            <ChevronRight aria-hidden size={iconSize.medium} />
          </Link>
          <Link to="/timesheet" search={{}} className={buttonClasses('quiet')}>
            {t('timesheet.thisWeek')}
          </Link>
        </>
      )}
    </div>
  );
}
