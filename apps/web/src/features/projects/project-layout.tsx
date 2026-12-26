/** Frame of all pages of a project: its name and the way to each view. */
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router';
import {
  CalendarDays,
  ChartGantt,
  Columns3,
  IterationCcw,
  Layers2,
  List,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskView } from '@zensuite/contracts';
import { ColorDot, iconSize, Skeleton } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { projectQuery } from '../../api/projects.ts';
import { PageError } from '../../components/page-error.tsx';
import { usePageTitle } from '../../components/page-header.tsx';
import { PageNotFound } from '../../components/page-not-found.tsx';
import { noFilters } from '../tasks/filters/task-filter-values.ts';

const viewIcons: Record<TaskView, LucideIcon> = {
  board: Columns3,
  list: List,
  backlog: Layers2,
  timeline: ChartGantt,
  calendar: CalendarDays,
};

const tabClasses =
  'flex h-control shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-ink-muted transition-colors hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink';

function ProjectHeader({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  usePageTitle(project.name);
  const navigationRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On a phone not every view fits, and the current one must be visible.
  useEffect(() => {
    const current = navigationRef.current?.querySelector('[aria-current="page"]');
    current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  const params = { projectKey: project.key };
  // Only the pages below share the address of a project, so the views are listed here one by one.
  const views = Object.entries(viewIcons) as [TaskView, LucideIcon][];

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-1 pb-3">
      <h1 className="flex min-w-0 items-center gap-2 text-xl font-semibold">
        <ColorDot color={project.color} />
        <span className="truncate" title={project.name}>
          {project.name}
        </span>
      </h1>
      <nav
        ref={navigationRef}
        aria-label={t('views.navigation')}
        className="-mx-4 flex max-w-[100vw] overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        {views.map(([view, Icon]) => (
          <Link
            key={view}
            to={`/projects/$projectKey/${view}`}
            params={params}
            // Filters stay when people look at the same tasks in another way.
            search={(search) => ({ ...search, task: undefined })}
            className={tabClasses}
          >
            <Icon aria-hidden size={iconSize.small} />
            {t(`views.${view}`)}
          </Link>
        ))}
        <Link
          to="/projects/$projectKey/sprints"
          params={params}
          search={{ ...noFilters }}
          className={tabClasses}
        >
          <IterationCcw aria-hidden size={iconSize.small} />
          {t('views.sprints')}
        </Link>
        <Link
          to="/projects/$projectKey/settings"
          params={params}
          search={{ ...noFilters }}
          className={tabClasses}
        >
          <Settings2 aria-hidden size={iconSize.small} />
          {t('navigation.settings')}
        </Link>
      </nav>
    </header>
  );
}

export function ProjectLayout() {
  const { projectKey } = useParams({ from: '/_app/projects/$projectKey' });
  const { data: project, error, refetch } = useQuery(projectQuery(projectKey));

  if (error && !project) {
    if (apiErrorCodeOf(error) === 'not_found') return <PageNotFound />;
    return <PageError error={error} reset={() => void refetch()} />;
  }
  if (!project) {
    return (
      <div aria-busy className="flex flex-col gap-4">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-9 w-full max-w-xl" />
      </div>
    );
  }
  return (
    <>
      <ProjectHeader project={project} />
      <Outlet />
    </>
  );
}
