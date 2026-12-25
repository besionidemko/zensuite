/** Shows the task named in the address over the current page. */
import { Link, useNavigate } from '@tanstack/react-router';
import { Maximize2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton, iconButtonClasses, iconSize, SidePanel, Tooltip } from '@zensuite/ui';
import { TaskView } from './task-view.tsx';

export function TaskPanel({ taskKey }: { taskKey: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const close = () =>
    void navigate({
      to: '.',
      search: (search) => ({ ...search, task: undefined }),
      resetScroll: false,
    });

  return (
    <SidePanel title={t('tasks.panelTitle', { key: taskKey })} onClose={close}>
      <TaskView
        // A fresh start for every task, so nothing half-written moves from one to the next.
        key={taskKey}
        taskKey={taskKey}
        onDeleted={close}
        controls={
          <>
            <Tooltip label={t('tasks.openPage')}>
              <Link
                to="/tasks/$taskKey"
                params={{ taskKey }}
                search={{}}
                aria-label={t('tasks.openPage')}
                className={iconButtonClasses()}
              >
                <Maximize2 aria-hidden size={iconSize.small} />
              </Link>
            </Tooltip>
            <IconButton
              label={t('common.close')}
              icon={<X aria-hidden size={iconSize.medium} />}
              onClick={close}
            />
          </>
        }
      />
    </SidePanel>
  );
}
