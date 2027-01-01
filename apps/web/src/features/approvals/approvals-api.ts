/** Decides about weeks and corrections. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ApprovedTimesheets, ApproveTimesheets } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { approvalsQuery, WEEKS_KEY } from '../../api/time.ts';

function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: approvalsQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: WEEKS_KEY }),
    ]);
}

export function useApproveWeeks() {
  const { t } = useTranslation();
  const showToast = useToast();
  return useMutation({
    mutationFn: (timesheets: ApproveTimesheets['timesheets']) =>
      fetchData<ApprovedTimesheets>('/approvals/timesheets/approve', {
        method: 'POST',
        body: { timesheets },
      }),
    onSuccess: ({ approvedIds, skippedIds }) => {
      if (approvedIds.length > 0) {
        showToast({ text: t('approvals.approved', { count: approvedIds.length }) });
      }
      if (skippedIds.length > 0) {
        showToast({ tone: 'danger', text: t('approvals.skipped', { count: skippedIds.length }) });
      }
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: useRefresh(),
  });
}

type Rejection = { id: string; version: number; comment: string };

export function useRejectWeek() {
  return useMutation({
    mutationFn: ({ id, ...body }: Rejection) =>
      sendCommand(`/approvals/timesheets/${id}/reject`, { method: 'POST', body }),
    onSuccess: useRefresh(),
  });
}

type CorrectionDecision = { id: string; comment?: string };

/** With a comment the correction is rejected, without one it is approved. */
export function useDecideCorrection() {
  return useMutation({
    mutationFn: ({ id, comment }: CorrectionDecision) =>
      sendCommand(`/approvals/corrections/${id}/decide`, {
        method: 'POST',
        body: comment === undefined ? { decision: 'approve' } : { decision: 'reject', comment },
      }),
    onSuccess: useRefresh(),
  });
}
