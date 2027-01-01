/** Corrections of a week, with the hours before and after each of them. */
import { useTranslation } from 'react-i18next';
import {
  formatDuration,
  type CorrectedCell,
  type Correction,
  type CorrectionStatus,
} from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { nameOfWork } from '../time/work.ts';

const tones = {
  pending: 'accent',
  approved: 'success',
  rejected: 'warning',
} as const satisfies Record<CorrectionStatus, string>;

export function CorrectedCells({ cells }: { cells: readonly CorrectedCell[] }) {
  const { t } = useTranslation();
  const format = useFormatters();
  return (
    <ul className="flex flex-col">
      {cells.map((cell, index) => (
        <li key={index} className="flex flex-wrap gap-x-4 border-b border-line py-1.5">
          <span className="w-28 text-ink-muted">
            {format.weekday(cell.day)}, {format.shortDay(cell.day)}
          </span>
          <span className="min-w-40 flex-1">
            {nameOfWork(cell)}
            {!cell.isBillable && <span className="text-ink-muted"> · {t('time.notBillable')}</span>}
          </span>
          <span className="font-medium tabular-nums">
            {t('timesheet.fromTo', {
              before: formatDuration(cell.minutesBefore),
              after: formatDuration(cell.minutesAfter),
            })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function CorrectionList({ corrections }: { corrections: readonly Correction[] }) {
  const { t } = useTranslation();
  const format = useFormatters();
  if (corrections.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t('timesheet.corrections')}</h2>
      <ul className="flex flex-col gap-5">
        {corrections.map(({ id, status, reason, requestedAt, decidedBy, comment, cells }) => (
          <li key={id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tones[status]}>{t(`time.correctionStatuses.${status}`)}</Badge>
              <span className="text-sm text-ink-muted">{format.dateTime(requestedAt)}</span>
            </div>
            <p className="max-w-prose break-words">{reason}</p>
            {decidedBy && comment && (
              <p className="max-w-prose break-words text-ink-muted">
                {t('timesheet.decidedBy', { name: decidedBy.fullName, comment })}
              </p>
            )}
            <CorrectedCells cells={cells} />
          </li>
        ))}
      </ul>
    </section>
  );
}
