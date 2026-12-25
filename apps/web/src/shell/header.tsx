/** Bar at the top of every page: search, create, notifications and the person's own menu. */
import { Plus, Search } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize, Skeleton } from '@zensuite/ui';
import { shortcutModifier } from '../features/shortcuts/shortcut-modifier.ts';
import { useCreateTask } from '../features/tasks/create/create-task-context.ts';

const HeaderMenus = lazy(async () => ({
  default: (await import('./header-menus.tsx')).HeaderMenus,
}));
const MobileNavigation = lazy(async () => ({
  default: (await import('./mobile-navigation.tsx')).MobileNavigation,
}));

export function Header({ onSearch }: { onSearch: () => void }) {
  const { t } = useTranslation();
  const openCreateTask = useCreateTask();
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface-page px-2 md:gap-2 md:px-8">
      <Suspense fallback={<span className="size-control md:hidden" />}>
        <MobileNavigation />
      </Suspense>
      <button
        type="button"
        onClick={onSearch}
        className="ml-auto flex h-control w-control items-center justify-center gap-2 rounded-md text-ink-muted transition-colors hover:bg-surface-hover md:mr-auto md:ml-0 md:w-80 md:justify-start md:border md:border-line-control md:bg-surface-raised md:px-3"
      >
        <Search aria-hidden size={iconSize.small} className="shrink-0" />
        <span className="sr-only md:not-sr-only">{t('palette.open')}</span>
        <kbd aria-hidden className="ml-auto hidden font-sans text-sm md:inline">
          {shortcutModifier} K
        </kbd>
      </button>
      <Button
        aria-label={t('tasks.create')}
        icon={<Plus aria-hidden size={iconSize.small} />}
        onClick={() => openCreateTask()}
        className="max-sm:w-control max-sm:px-0"
      >
        <span className="hidden sm:inline">{t('tasks.create')}</span>
      </Button>
      <Suspense
        fallback={
          <span className="flex w-20 justify-end">
            <Skeleton className="size-7 rounded-full" />
          </span>
        }
      >
        <HeaderMenus />
      </Suspense>
    </header>
  );
}
