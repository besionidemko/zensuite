/** Shown for addresses that do not exist. */
import { useTranslation } from 'react-i18next';
import { MessageState } from '@zensuite/ui';
import { HomeLink } from './home-link.tsx';

export function PageNotFound() {
  const { t } = useTranslation();
  return (
    <MessageState
      isWholePage
      title={t('states.notFoundTitle')}
      description={t('states.notFoundDescription')}
      action={<HomeLink />}
    />
  );
}
