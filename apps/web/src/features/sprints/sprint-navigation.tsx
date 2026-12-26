/** Switches between planning sprints and looking back at completed ones. */
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const linkClasses =
  'flex h-control items-center rounded-md px-3 text-ink-muted transition-colors hover:text-ink aria-[current=page]:bg-surface-selected aria-[current=page]:font-medium aria-[current=page]:text-accent-ink';

type SprintNavigationProps = { projectKey: string; children?: ReactNode };

export function SprintNavigation({ projectKey, children }: SprintNavigationProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 pb-3">
      <nav aria-label={t('sprints.navigation')} className="flex gap-1">
        <Link
          to="/projects/$projectKey/sprints"
          params={{ projectKey }}
          activeOptions={{ exact: true, includeSearch: false }}
          className={linkClasses}
        >
          {t('sprints.planning')}
        </Link>
        <Link
          to="/projects/$projectKey/sprints/completed"
          params={{ projectKey }}
          className={linkClasses}
        >
          {t('sprints.completed')}
        </Link>
      </nav>
      {children && <div className="flex items-center gap-2 md:ml-auto">{children}</div>}
    </div>
  );
}
