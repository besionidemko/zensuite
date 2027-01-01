/** The person's hours of this week, and the weeks that wait for their decision. */
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { WaitingTimesheet } from '@zensuite/contracts';
import { Avatar, buttonClasses } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { approvalsQuery, ownWeekQuery } from '../../api/time.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { BalanceMeter } from '../timesheet/week-status.tsx';
import { HomeSection } from './home-section.tsx';

const SHOWN_WEEKS = 5;

export function WeekHours() {
  const { t } = useTranslation();
  const { data: week, error, refetch } = useQuery(ownWeekQuery());
  return (
    <HomeSection
      title={t('home.thisWeek')}
      link={
        <Link to="/timesheet" className={buttonClasses('quiet')}>
          {t('home.openTimesheet')}
        </Link>
      }
      items={week && [week]}
      error={error}
      onRetry={() => void refetch()}
      empty={null}
    >
      {(weeks) =>
        weeks.map(({ weekStart, balance }) => (
          <div key={weekStart} className="px-2 py-3">
            <BalanceMeter balance={balance} />
          </div>
        ))
      }
    </HomeSection>
  );
}

function WeekLinks({ weeks }: { weeks: readonly WaitingTimesheet[] }) {
  const { t } = useTranslation();
  const format = useFormatters();
  return (
    <ul className="pt-1">
      {weeks.map(({ id, person, weekStart }) => (
        <li key={id}>
          <Link
            to="/approvals/$personId/$day"
            params={{ personId: person.id, day: weekStart }}
            className="flex h-control items-center gap-2.5 rounded-md px-2 transition-colors hover:bg-surface-hover"
          >
            <Avatar fullName={person.fullName} size="small" />
            <span className="min-w-0 flex-1 truncate">{person.fullName}</span>
            <span className="text-sm text-ink-muted">
              {t('approvals.weekOf', { week: format.shortDay(weekStart) })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ApprovalLinks() {
  const { t } = useTranslation();
  const { data, error, refetch } = useQuery(approvalsQuery);
  return (
    <HomeSection
      title={t('home.approvals')}
      link={
        <Link to="/approvals" className={buttonClasses('quiet')}>
          {t('home.openApprovals')}
        </Link>
      }
      items={data?.timesheets}
      error={error}
      onRetry={() => void refetch()}
      empty={<p>{t('home.noApprovals')}</p>}
    >
      {(weeks) => <WeekLinks weeks={weeks.slice(0, SHOWN_WEEKS)} />}
    </HomeSection>
  );
}

/** Only for people who have someone's time to approve. */
export function WaitingApprovals() {
  return useCurrentUser().capabilities.approveTimesheets ? <ApprovalLinks /> : null;
}
