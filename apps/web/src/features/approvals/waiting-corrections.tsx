/** Corrections of approved weeks that wait for a decision, with the hours before and after. */
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WaitingCorrection } from '@zensuite/contracts';
import { Button, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { ReasonDialog } from '../time/reason-dialog.tsx';
import { CorrectedCells } from '../timesheet/correction-list.tsx';
import { useDecideCorrection } from './approvals-api.ts';

function CorrectionCard({ correction }: { correction: WaitingCorrection }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const showToast = useToast();
  const decide = useDecideCorrection();
  const [isRejecting, setIsRejecting] = useState(false);
  const { id, person, weekStart, reason, cells } = correction;

  function approve() {
    decide.mutate(
      { id },
      {
        onSuccess: () => showToast({ text: t('approvals.correctionApproved') }),
        onError: (error) =>
          showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
      },
    );
  }

  return (
    <li className="flex flex-col gap-3 border-b border-line px-3 py-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            to="/approvals/$personId/$day"
            params={{ personId: person.id, day: weekStart }}
            className="font-medium hover:underline"
          >
            {person.fullName}
          </Link>
          <span className="text-sm text-ink-muted">
            {t('approvals.weekOf', { week: format.shortDay(weekStart) })}
          </span>
        </div>
        <Button onClick={() => setIsRejecting(true)}>{t('approvals.rejectCorrection')}</Button>
        <Button
          isBusy={decide.isPending && !isRejecting}
          onClick={approve}
          aria-label={`${t('approvals.approve')}: ${person.fullName}`}
        >
          {t('approvals.approve')}
        </Button>
      </div>
      <p className="max-w-prose break-words">{reason}</p>
      <CorrectedCells cells={cells} />
      {isRejecting && (
        <ReasonDialog
          title={t('approvals.rejectCorrectionTitle', { name: person.fullName })}
          question={t('approvals.rejectCorrectionReason')}
          actionLabel={t('approvals.rejectCorrection')}
          isPending={decide.isPending}
          error={decide.error}
          onClose={() => setIsRejecting(false)}
          onSend={(comment) =>
            decide.mutate(
              { id, comment },
              {
                onSuccess: () => {
                  showToast({ text: t('approvals.correctionRejected') });
                  setIsRejecting(false);
                },
              },
            )
          }
        />
      )}
    </li>
  );
}

export function WaitingCorrections({ corrections }: { corrections: readonly WaitingCorrection[] }) {
  const { t } = useTranslation();
  return (
    <section>
      <h2 className="border-b border-line px-3 py-2 text-lg font-semibold">
        {t('approvals.corrections')}
      </h2>
      <ul aria-label={t('approvals.corrections')}>
        {corrections.map((correction) => (
          <CorrectionCard key={correction.id} correction={correction} />
        ))}
      </ul>
    </section>
  );
}
