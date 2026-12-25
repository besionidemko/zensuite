/** Frame around every signed-in page: sidebar, header and content. */
import { Outlet } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../api/current-user.ts';
import { useApplyPreferences } from '../preferences/use-apply-preferences.ts';
import { MobileNavigation } from './mobile-navigation.tsx';
import { OfflineNotice } from './offline-notice.tsx';
import { Sidebar } from './sidebar.tsx';
import { useFocusOnNavigation } from './use-focus-on-navigation.ts';
import { UserMenu } from './user-menu.tsx';

const CONTENT_ID = 'content';

export function AppShell() {
  const { t } = useTranslation();
  const contentRef = useFocusOnNavigation();
  useApplyPreferences(useCurrentUser().preferences);

  return (
    <div className="flex min-h-dvh">
      <a
        href={`#${CONTENT_ID}`}
        className="sr-only z-50 rounded-md bg-surface-raised px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('shell.skipToContent')}
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-surface-page px-2 md:justify-end md:px-8">
          <MobileNavigation />
          <UserMenu />
        </header>
        <OfflineNotice />
        <main
          ref={contentRef}
          id={CONTENT_ID}
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
