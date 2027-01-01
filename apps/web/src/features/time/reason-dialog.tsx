/** Asks for the reason of a decision or request, without which it cannot be sent. */
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, DialogActions, Field, Notice, TextArea } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';

const MAXIMUM_REASON_LENGTH = 1000;

type ReasonDialogProps = {
  title: string;
  question: string;
  actionLabel: string;
  isPending: boolean;
  error: Error | null;
  children?: ReactNode;
  onSend: (reason: string) => void;
  onClose: () => void;
};

export function ReasonDialog({
  title,
  question,
  actionLabel,
  isPending,
  error,
  children,
  onSend,
  onClose,
}: ReasonDialogProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  return (
    <Dialog title={title} closeLabel={t('common.close')} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (reason.trim()) onSend(reason.trim());
        }}
      >
        {children}
        <Field label={question}>
          {(control) => (
            <TextArea
              {...control}
              required
              autoFocus
              maxLength={MAXIMUM_REASON_LENGTH}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          )}
        </Field>
        {error && <Notice tone="danger">{t(`errors.${apiErrorCodeOf(error)}`)}</Notice>}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            type="submit"
            variant="primary"
            disabled={reason.trim() === ''}
            isBusy={isPending}
          >
            {actionLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
