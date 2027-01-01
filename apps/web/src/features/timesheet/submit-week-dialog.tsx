/** Hands in a week, after showing what is missing from it. */
import type { QueryKey } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { formatDuration, type Timesheet } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Notice, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { useSubmitWeek } from './week-changes.ts';

type SubmitWeekDialogProps = { week: Timesheet; weekKey: QueryKey; onClose: () => void };

export function SubmitWeekDialog({ week, weekKey, onClose }: SubmitWeekDialogProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const showToast = useToast();
  const submit = useSubmitWeek(weekKey);
  const { weekStart, version, balance, approver } = week;

  function send() {
    submit.mutate(
      { weekStart, version },
      {
        onSuccess: () => {
          showToast({ text: t('timesheet.submitted') });
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      title={t('timesheet.submitTitle', { week: format.shortDay(weekStart) })}
      {...(approver && {
        description: t('timesheet.submitDescription', { name: approver.fullName }),
      })}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {balance.missing > 0 && (
        <Notice tone="warning">
          {t('timesheet.submitMissing', {
            time: formatDuration(balance.missing),
            expected: formatDuration(balance.expected),
          })}
        </Notice>
      )}
      {!approver && <Notice tone="danger">{t('errors.no_approver')}</Notice>}
      {submit.error && <Notice tone="danger">{t(`errors.${apiErrorCodeOf(submit.error)}`)}</Notice>}
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" disabled={!approver} isBusy={submit.isPending} onClick={send}>
          {t('timesheet.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
