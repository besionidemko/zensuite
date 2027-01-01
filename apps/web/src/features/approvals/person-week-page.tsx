/** One person's week in full, for whoever approves it. */
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Timesheet } from '@zensuite/contracts';
import { Button, buttonClasses, useToast } from '@zensuite/ui';
import { personWeekQuery } from '../../api/time.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { ReasonDialog } from '../time/reason-dialog.tsx';
import { CorrectionList } from '../timesheet/correction-list.tsx';
import { EntryList } from '../timesheet/entry-list.tsx';
import { WeekGrid } from '../timesheet/week-grid.tsx';
import { buildRows } from '../timesheet/week-rows.ts';
import { BalanceBadges, BalanceMeter, WeekStatusBadge } from '../timesheet/week-status.tsx';
import { useApproveWeeks, useRejectWeek } from './approvals-api.ts';

function Decision({ week }: { week: Timesheet }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const showToast = useToast();
  const approve = useApproveWeeks();
  const reject = useRejectWeek();
  const [isRejecting, setIsRejecting] = useState(false);
  const { id, version, person } = week;
  const goBack = () => void navigate({ to: '/approvals' });
  if (!id || week.status !== 'submitted') return null;

  return (
    <div className="flex gap-2">
      <Button onClick={() => setIsRejecting(true)}>{t('approvals.reject')}</Button>
      <Button
        variant="primary"
        isBusy={approve.isPending}
        onClick={() =>
          approve.mutate([{ id, version }], {
            onSuccess: ({ approvedIds }) => {
              if (approvedIds.length > 0) goBack();
            },
          })
        }
      >
        {t('approvals.approve')}
      </Button>
      {isRejecting && (
        <ReasonDialog
          title={t('approvals.rejectTitle', { name: person.fullName })}
          question={t('approvals.rejectReason')}
          actionLabel={t('approvals.reject')}
          isPending={reject.isPending}
          error={reject.error}
          onClose={() => setIsRejecting(false)}
          onSend={(comment) =>
            reject.mutate(
              { id, version, comment },
              {
                onSuccess: () => {
                  showToast({ text: t('approvals.rejected') });
                  goBack();
                },
              },
            )
          }
        />
      )}
    </div>
  );
}

function PersonWeek({ week }: { week: Timesheet }) {
  const { t } = useTranslation();
  const { days, entries, corrections, status, balance } = week;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <WeekStatusBadge status={status} />
        <BalanceMeter balance={balance} />
        <BalanceBadges balance={balance} />
      </div>
      <WeekGrid days={days} rows={buildRows(entries)} />
      {entries.length === 0 ? (
        <p className="text-ink-muted">{t('timesheet.noTime')}</p>
      ) : (
        <section>
          <h2 className="text-lg font-semibold">{t('timesheet.entries')}</h2>
          <EntryList entries={entries} />
        </section>
      )}
      <CorrectionList corrections={corrections} />
    </div>
  );
}

export function PersonWeekPage({ personId, day }: { personId: string; day: string }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { data: week, error, refetch } = useQuery(personWeekQuery(personId, day));

  function renderWeek() {
    if (week) return <PersonWeek week={week} />;
    if (error) return <PageError error={error} reset={() => void refetch()} />;
    return <LinesSkeleton />;
  }
  return (
    <>
      <Link to="/approvals" className={buttonClasses('quiet', '-ml-3')}>
        {t('approvals.back')}
      </Link>
      <PageHeader
        title={week?.person.fullName ?? t('approvals.title')}
        description={t('approvals.weekOf', { week: format.day(week?.weekStart ?? day) })}
        action={week && <Decision week={week} />}
      />
      {renderWeek()}
    </>
  );
}
