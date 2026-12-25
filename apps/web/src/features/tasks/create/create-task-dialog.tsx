/** Dialog for a new task. Only the title is required. */
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, MessageState, Skeleton, useToast } from '@zensuite/ui';
import type { NewTaskDefaults } from './create-task-context.ts';
import { CreateTaskForm } from './create-task-form.tsx';
import { useTargetProject } from './use-target-project.ts';

type CreateTaskDialogProps = { defaults: NewTaskDefaults; onClose: () => void };

export function CreateTaskDialog({ defaults, onClose }: CreateTaskDialogProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const navigate = useNavigate();
  const { projects, project, choose, remember } = useTargetProject(defaults.projectKey);

  function finish(taskKey: string) {
    remember();
    onClose();
    showToast({
      text: t('tasks.created', { key: taskKey }),
      action: {
        label: t('tasks.open'),
        onSelect: () =>
          void navigate({ to: '.', search: (search) => ({ ...search, task: taskKey }) }),
      },
    });
  }

  function renderContent() {
    if (projects?.length === 0) {
      return (
        <MessageState
          title={t('projects.emptyTitle')}
          description={t('tasks.needsProject')}
          action={<Button onClick={onClose}>{t('common.close')}</Button>}
        />
      );
    }
    if (!projects || !project) return <Skeleton className="h-60" />;
    return (
      <CreateTaskForm
        projects={projects}
        project={project}
        defaults={defaults}
        onProjectChange={choose}
        onCreated={finish}
        onClose={onClose}
      />
    );
  }

  return (
    <Dialog size="wide" title={t('tasks.create')} closeLabel={t('common.close')} onClose={onClose}>
      {renderContent()}
    </Dialog>
  );
}
