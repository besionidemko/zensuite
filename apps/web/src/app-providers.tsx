/** Wraps the app with the design system services that need translated labels. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnnouncerProvider, ToastProvider, TooltipProvider } from '@zensuite/ui';

export function AppProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <TooltipProvider>
      <ToastProvider regionLabel={t('common.notifications')} closeLabel={t('common.close')}>
        <AnnouncerProvider>{children}</AnnouncerProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}
