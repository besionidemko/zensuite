/** Menu items that make sense for a task wherever it is shown. */
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Link2, Maximize2, Timer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { iconSize, MenuItem, useToast } from '@zensuite/ui';
import { projectQuery } from '../../../api/projects.ts';
import { useTimerCommand } from '../../timer/use-timer.ts';
import { useDeleteTasks } from '../data/delete-tasks.ts';

type TaskActionItemsProps = {
  task: Pick<TaskSummary, 'key' | 'title' | 'type' | 'projectKey' | 'version'>;
  isFullPage?: boolean;
  onDeleted?: () => void;
};

export function TaskActionItems({ task, isFullPage = false, onDeleted }: TaskActionItemsProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const navigate = useNavigate();
  const { data: project } = useQuery(projectQuery(task.projectKey));
  const deleteTasks = useDeleteTasks();
  const timer = useTimerCommand();

  async function copyLink() {
    await navigator.clipboard.writeText(`${window.location.origin}/tasks/${task.key}`);
    showToast({ text: t('tasks.linkCopied', { key: task.key }) });
  }

  return (
    <>
      {!isFullPage && (
        <MenuItem
          icon={<Maximize2 aria-hidden size={iconSize.small} />}
          onSelect={() =>
            void navigate({ to: '/tasks/$taskKey', params: { taskKey: task.key }, search: {} })
          }
        >
          {t('tasks.openPage')}
        </MenuItem>
      )}
      <MenuItem
        icon={<Link2 aria-hidden size={iconSize.small} />}
        onSelect={() => {
          copyLink().catch(() => showToast({ tone: 'danger', text: t('tasks.linkNotCopied') }));
        }}
      >
        {t('tasks.copyLink')}
      </MenuItem>
      {project && (
        <MenuItem
          icon={<Timer aria-hidden size={iconSize.small} />}
          onSelect={() => timer.mutate({ type: 'start', work: { project, task } })}
        >
          {t('tasks.startTimer')}
        </MenuItem>
      )}
      {project?.permissions.editTasks && (
        <MenuItem
          tone="danger"
          icon={<Trash2 aria-hidden size={iconSize.small} />}
          onSelect={() => {
            deleteTasks.mutate([task]);
            onDeleted?.();
          }}
        >
          {t('common.delete')}
        </MenuItem>
      )}
    </>
  );
}
