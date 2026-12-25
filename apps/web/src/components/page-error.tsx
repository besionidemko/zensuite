/** Shown when a page or list could not load, with the reason and a way to retry. */
import { useTranslation } from 'react-i18next';
import { Button, MessageState } from '@zensuite/ui';
import { apiErrorCodeOf } from '../api/api-error.ts';

type PageErrorProps = { error: unknown; reset: () => void };

export function PageError({ error, reset }: PageErrorProps) {
  const { t } = useTranslation();
  return (
    <MessageState
      role="alert"
      title={t('states.errorTitle')}
      description={t(`errors.${apiErrorCodeOf(error)}`)}
      action={<Button onClick={reset}>{t('common.tryAgain')}</Button>}
    />
  );
}
