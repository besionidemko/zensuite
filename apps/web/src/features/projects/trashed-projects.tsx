/** Projects in the trash, which can be brought back until they are removed for good. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { TRASH_DAYS, type TrashedProject } from '@zensuite/contracts';
import { Button, useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { trashedProjectsKey, useProjectTrash } from './projects-api.ts';

export function TrashedProjects() {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const showToast = useToast();
  const { restoreProject } = useProjectTrash();
  const { data } = useQuery({
    queryKey: trashedProjectsKey,
    queryFn: ({ signal }) =>
      fetchData<{ items: TrashedProject[] }>('/trashed-projects', { signal }),
  });
  if (!data || data.items.length === 0) return null;

  return (
    <section className="pt-10">
      <h2 className="text-lg font-semibold">{t('common.trash')}</h2>
      <p className="pb-2 text-ink-muted">{t('projects.trashDescription', { days: TRASH_DAYS })}</p>
      <ul className="border-t border-line">
        {data.items.map((project) => (
          <li
            key={project.key}
            className="flex min-h-row items-center gap-3 border-b border-line px-3 py-2"
          >
            <span className="min-w-0 flex-1 truncate">
              {project.name} <span className="text-sm text-ink-muted">{project.key}</span>
            </span>
            <span className="text-sm text-ink-muted">{timeAgo(project.deletedAt)}</span>
            <Button
              isBusy={restoreProject.isPending && restoreProject.variables === project.key}
              onClick={() =>
                restoreProject.mutate(project.key, {
                  onError: (error) =>
                    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
                })
              }
            >
              {t('common.restore')}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
