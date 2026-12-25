/** Says that an open task is in the trash and brings it back. */
import { useTranslation } from 'react-i18next';
import { TRASH_DAYS, type TaskDetail } from '@zensuite/contracts';
import { Button, Notice } from '@zensuite/ui';
import { useRestoreTasks } from '../data/delete-tasks.ts';

type TrashedNoticeProps = { task: TaskDetail; canRestore: boolean };

export function TrashedNotice({ task, canRestore }: TrashedNoticeProps) {
  const { t } = useTranslation();
  const restoreTasks = useRestoreTasks();
  return (
    <div className="pb-4">
      <Notice tone="warning">
        <p>{t('tasks.inTrash', { days: TRASH_DAYS })}</p>
        {canRestore && (
          <Button
            className="mt-2"
            isBusy={restoreTasks.isPending}
            onClick={() => restoreTasks.mutate([task.key])}
          >
            {t('common.restore')}
          </Button>
        )}
      </Notice>
    </div>
  );
}
