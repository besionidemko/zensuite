/** Deleted tasks that can still be brought back, and deleting the project itself. */
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TRASH_DAYS, type ProjectDetail, type TrashedTask } from '@zensuite/contracts';
import { Button, iconSize, Skeleton, useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { PageError } from '../../components/page-error.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { useProjectTrash } from '../projects/projects-api.ts';
import { PROJECT_TRASH_KEY, useRestoreTasks } from '../tasks/data/delete-tasks.ts';

export function TrashSettings({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const restoreTasks = useRestoreTasks();
  const { data, error, refetch } = useQuery({
    queryKey: [PROJECT_TRASH_KEY, project.key],
    queryFn: ({ signal }) =>
      fetchData<{ items: TrashedTask[] }>(`/projects/${project.key}/trash`, { signal }),
  });

  function renderTasks() {
    if (error && !data) return <PageError error={error} reset={() => void refetch()} />;
    if (!data) return <Skeleton className="h-row" />;
    if (data.items.length === 0) return <p className="text-ink-muted">{t('trash.empty')}</p>;
    return (
      <ul className="max-w-2xl">
        {data.items.map((task) => (
          <li
            key={task.key}
            className="flex min-h-row items-center gap-3 border-b border-line py-1"
          >
            <span className="shrink-0 text-sm text-ink-muted tabular-nums">{task.key}</span>
            <span className="min-w-0 flex-1 truncate" title={task.title}>
              {task.title}
            </span>
            <span className="shrink-0 text-sm text-ink-muted">{timeAgo(task.deletedAt)}</span>
            {project.permissions.editTasks && (
              <Button
                isBusy={restoreTasks.isPending && restoreTasks.variables.includes(task.key)}
                onClick={() => restoreTasks.mutate([task.key])}
              >
                {t('common.restore')}
              </Button>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="flex flex-col gap-3 border-t border-line py-6">
      <div>
        <h2 className="text-lg font-semibold">{t('common.trash')}</h2>
        <p className="text-ink-muted">{t('trash.description', { days: TRASH_DAYS })}</p>
      </div>
      {renderTasks()}
    </section>
  );
}

export function DeleteProject({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const showToast = useToast();
  const navigate = useNavigate();
  const { deleteProject, restoreProject } = useProjectTrash();
  const showFailure = (error: Error) =>
    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });

  function deleteAndLeave() {
    deleteProject.mutate(project.key, {
      onSuccess: () => {
        void navigate({ to: '/projects' });
        showToast({
          text: t('projects.deleted', { name: project.name }),
          action: {
            label: t('common.undo'),
            onSelect: () => restoreProject.mutate(project.key, { onError: showFailure }),
          },
        });
      },
      onError: showFailure,
    });
  }

  return (
    <section className="flex flex-col items-start gap-3 border-t border-line py-6">
      <div>
        <h2 className="text-lg font-semibold">{t('projects.delete')}</h2>
        <p className="text-ink-muted">{t('projects.deleteDescription', { days: TRASH_DAYS })}</p>
      </div>
      <Button
        icon={<Trash2 aria-hidden size={iconSize.small} />}
        isBusy={deleteProject.isPending}
        onClick={deleteAndLeave}
      >
        {t('projects.delete')}
      </Button>
    </section>
  );
}
