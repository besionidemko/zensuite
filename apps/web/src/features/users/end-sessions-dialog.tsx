/** Confirms signing someone out everywhere, which cannot be undone. */
import { useTranslation } from 'react-i18next';
import type { ManagedUser } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Notice, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useEndSessions } from './users-api.ts';

type EndSessionsDialogProps = { user: ManagedUser; onClose: () => void };

export function EndSessionsDialog({ user, onClose }: EndSessionsDialogProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const endSessions = useEndSessions();
  const names = { name: user.fullName };

  function confirm() {
    endSessions.mutate(user.id, {
      onSuccess: () => {
        onClose();
        showToast({ text: t('users.sessionsEnded', names) });
      },
    });
  }

  return (
    <Dialog
      title={t('users.endSessionsTitle', names)}
      description={t('users.endSessionsDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {endSessions.error && (
        <Notice tone="danger">{t(`errors.${apiErrorCodeOf(endSessions.error)}`)}</Notice>
      )}
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" isBusy={endSessions.isPending} onClick={confirm}>
          {t('users.endSessions')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
