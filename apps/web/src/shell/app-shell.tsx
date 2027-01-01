/** Frame around every signed-in page: sidebar, header, content, and what opens over them. */
import { getRouteApi, Outlet, useMatches } from '@tanstack/react-router';
import clsx from 'clsx';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../api/current-user.ts';
import { useLiveUpdates } from '../features/live/use-live-updates.ts';
import { useShortcuts } from '../features/shortcuts/use-shortcuts.ts';
import { openTimer } from '../features/timer/open-timer.ts';
import { useCreateTask } from '../features/tasks/create/create-task-context.ts';
import { CreateTaskProvider } from '../features/tasks/create/create-task-provider.tsx';
import { useApplyPreferences } from '../preferences/use-apply-preferences.ts';
import { Header } from './header.tsx';
import { OfflineNotice } from './offline-notice.tsx';
import { Sidebar } from './sidebar.tsx';
import { useFocusOnNavigation } from './use-focus-on-navigation.ts';

const CONTENT_ID = 'content';
const appRoute = getRouteApi('/_app');

// Downloaded when first opened, which keeps the first page small.
const TaskPanel = lazy(async () => ({
  default: (await import('../features/tasks/detail/task-panel.tsx')).TaskPanel,
}));
const CommandPalette = lazy(async () => ({
  default: (await import('../features/command-palette/command-palette.tsx')).CommandPalette,
}));
const ShortcutsDialog = lazy(async () => ({
  default: (await import('../features/shortcuts/shortcuts-dialog.tsx')).ShortcutsDialog,
}));

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Fills the window and scrolls inside itself, as boards and tables need. */
    isWide?: boolean;
  }
}

/** Search, shortcuts and the open task, which work on every page. */
function Overlays({ open, onOpen }: { open: Overlay; onOpen: (overlay: Overlay) => void }) {
  const { task } = appRoute.useSearch();
  const createTask = useCreateTask();
  useShortcuts({
    openPalette: () => onOpen('palette'),
    showShortcuts: () => onOpen('shortcuts'),
    createTask: () => createTask(),
    openTimer,
  });
  return (
    <Suspense>
      {task && <TaskPanel taskKey={task} />}
      {open === 'palette' && (
        <CommandPalette
          onClose={() => onOpen(undefined)}
          onShowShortcuts={() => onOpen('shortcuts')}
        />
      )}
      {open === 'shortcuts' && <ShortcutsDialog onClose={() => onOpen(undefined)} />}
    </Suspense>
  );
}

type Overlay = 'palette' | 'shortcuts' | undefined;

export function AppShell() {
  const { t } = useTranslation();
  const contentRef = useFocusOnNavigation();
  const [overlay, setOverlay] = useState<Overlay>();
  const isWide = useMatches({
    select: (matches) => matches.some((match) => match.staticData.isWide),
  });
  useApplyPreferences(useCurrentUser().preferences);
  useLiveUpdates();

  return (
    <CreateTaskProvider>
      <div className="flex min-h-dvh">
        <a
          href={`#${CONTENT_ID}`}
          className="sr-only z-50 rounded-md bg-surface-raised px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {t('shell.skipToContent')}
        </a>
        <Sidebar />
        <div className={clsx('flex min-w-0 flex-1 flex-col', isWide && 'h-dvh')}>
          <Header onSearch={() => setOverlay('palette')} />
          <OfflineNotice />
          <main
            ref={contentRef}
            id={CONTENT_ID}
            tabIndex={-1}
            className={clsx(
              'w-full flex-1 px-4 md:px-8',
              isWide ? 'flex min-h-0 flex-col pt-4' : 'mx-auto max-w-6xl py-6',
            )}
          >
            <Outlet />
          </main>
        </div>
      </div>
      <Overlays open={overlay} onOpen={setOverlay} />
    </CreateTaskProvider>
  );
}
