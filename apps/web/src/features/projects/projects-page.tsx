/** Every project the person belongs to, with how far along it is. */
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectSummary } from '@zensuite/contracts';
import { Button, ColorDot, iconSize, MessageState, SearchInput, Skeleton } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { projectsQuery } from '../../api/projects.ts';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { CreateProjectDialog } from './create-project-dialog.tsx';
import { ProjectStatusBadge } from './project-status-badge.tsx';
import { TrashedProjects } from './trashed-projects.tsx';

const SKELETON_ROWS = 4;
/** Short lists are quicker to read than to search. */
const SEARCHABLE_LENGTH = 10;

function ProjectRow({ project }: { project: ProjectSummary }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const total = project.openTaskCount + project.finishedTaskCount;
  return (
    <li className="relative flex min-h-row items-center gap-4 border-b border-line px-3 py-3 transition-colors hover:bg-surface-hover">
      <ColorDot color={project.color} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <Link
            to="/projects/$projectKey/board"
            params={{ projectKey: project.key }}
            className="truncate font-medium after:absolute after:inset-0"
          >
            {project.name}
          </Link>
          <span className="text-sm text-ink-muted">{project.key}</span>
        </span>
        <span className="truncate text-sm text-ink-muted">
          {project.client ?? project.description}
        </span>
      </div>
      <span className="hidden w-40 truncate text-ink-muted md:block">{project.lead.fullName}</span>
      <span className="hidden w-32 text-right text-ink-muted tabular-nums sm:block">
        {t('projects.progress', {
          done: format.number(project.finishedTaskCount),
          total: format.number(total),
        })}
      </span>
      <span className="flex w-24 justify-end">
        <ProjectStatusBadge status={project.status} />
      </span>
    </li>
  );
}

function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLocaleLowerCase();
  const matching = projects.filter(({ name, key, client }) =>
    [name, key, client ?? ''].some((text) => text.toLocaleLowerCase().includes(wanted)),
  );
  return (
    <>
      {projects.length >= SEARCHABLE_LENGTH && (
        <SearchInput
          label={t('projects.search')}
          value={search}
          onValueChange={setSearch}
          className="mb-4 max-w-sm"
        />
      )}
      {matching.length > 0 ? (
        <ul aria-label={t('projects.title')} className="border-t border-line">
          {matching.map((project) => (
            <ProjectRow key={project.id} project={project} />
          ))}
        </ul>
      ) : (
        <MessageState
          title={t('projects.noMatchTitle')}
          description={t('projects.noMatchDescription')}
          action={<Button onClick={() => setSearch('')}>{t('common.clear')}</Button>}
        />
      )}
    </>
  );
}

export function ProjectsPage() {
  const { t } = useTranslation();
  const { createProjects: canCreate } = useCurrentUser().capabilities;
  const [isCreating, setIsCreating] = useState(false);
  const { data: projects, error, refetch } = useQuery(projectsQuery);
  const createButton = canCreate && (
    <Button
      variant="primary"
      icon={<Plus aria-hidden size={iconSize.small} />}
      onClick={() => setIsCreating(true)}
    >
      {t('projects.create')}
    </Button>
  );

  function renderContent() {
    if (error && !projects) return <PageError error={error} reset={() => void refetch()} />;
    if (!projects) {
      return (
        <div aria-busy className="flex flex-col gap-3">
          {Array.from({ length: SKELETON_ROWS }, (_, row) => (
            <Skeleton key={row} className="h-14" />
          ))}
        </div>
      );
    }
    if (projects.length > 0) return <ProjectList projects={projects} />;
    return (
      <MessageState
        title={t('projects.emptyTitle')}
        description={t(canCreate ? 'projects.emptyCanCreate' : 'projects.emptyAskLead')}
        action={createButton}
      />
    );
  }

  return (
    <>
      <PageHeader title={t('projects.title')} action={projects?.length !== 0 && createButton} />
      {renderContent()}
      {canCreate && <TrashedProjects />}
      {isCreating && <CreateProjectDialog onClose={() => setIsCreating(false)} />}
    </>
  );
}
