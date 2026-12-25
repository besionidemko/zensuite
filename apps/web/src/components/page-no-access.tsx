/** Shown when someone opens a page their role does not include. */
import { useTranslation } from 'react-i18next';
import { MessageState } from '@zensuite/ui';
import { PeopleLink } from './people-link.tsx';

export function PageNoAccess() {
  const { t } = useTranslation();
  return (
    <MessageState
      isWholePage
      title={t('states.noAccessTitle')}
      description={t('states.noAccessDescription')}
      action={<PeopleLink />}
    />
  );
}
