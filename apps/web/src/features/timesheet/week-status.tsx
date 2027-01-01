/** What state a week is in, and how its hours compare with what was expected. */
import { useTranslation } from 'react-i18next';
import {
  formatDuration,
  type HoursBalance,
  type Timesheet,
  type TimesheetStatus,
} from '@zensuite/contracts';
import { Badge, Meter, Notice } from '@zensuite/ui';

const tones = {
  draft: 'neutral',
  submitted: 'accent',
  approved: 'success',
  rejected: 'warning',
} as const satisfies Record<TimesheetStatus, string>;

export function WeekStatusBadge({ status }: { status: TimesheetStatus }) {
  const { t } = useTranslation();
  return <Badge tone={tones[status]}>{t(`time.statuses.${status}`)}</Badge>;
}

/** Missing hours and overtime. Nothing when the week is as expected. */
export function BalanceBadges({ balance }: { balance: HoursBalance }) {
  const { t } = useTranslation();
  const { missing, overtime } = balance;
  return (
    <>
      {missing > 0 && (
        <Badge tone="warning">{t('time.missing', { time: formatDuration(missing) })}</Badge>
      )}
      {overtime > 0 && (
        <Badge tone="danger">{t('time.overtime', { time: formatDuration(overtime) })}</Badge>
      )}
    </>
  );
}

/** Holidays count as worked, so they fill the bar without any entry. */
export function BalanceMeter({ balance }: { balance: HoursBalance }) {
  const { t } = useTranslation();
  const { expected, recorded, holidays } = balance;
  const filled = recorded + holidays;
  const text = t('time.recordedOf', {
    recorded: formatDuration(filled),
    expected: formatDuration(expected),
  });
  return (
    <div className="flex w-full max-w-xs items-center gap-3">
      <Meter
        label={t('time.recorded')}
        value={Math.min(filled, expected)}
        maximum={expected}
        valueText={text}
        className="flex-1"
      />
      <span className="text-sm whitespace-nowrap text-ink-muted tabular-nums">{text}</span>
    </div>
  );
}

export function WeekNotice({ week }: { week: Timesheet }) {
  const { t } = useTranslation();
  const { status, comment, approver } = week;
  const decider = week.decidedBy?.fullName ?? '';
  if (status === 'submitted') {
    return <Notice>{t('timesheet.waitsFor', { name: approver?.fullName ?? '' })}</Notice>;
  }
  if (status === 'approved') {
    return <Notice>{t('timesheet.approvedBy', { name: decider })}</Notice>;
  }
  if (status === 'rejected') {
    return <Notice tone="warning">{t('timesheet.rejectedBy', { name: decider, comment })}</Notice>;
  }
  return null;
}
