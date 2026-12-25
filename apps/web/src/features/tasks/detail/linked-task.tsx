/** A related task as a line: its status, key and title, and a way to remove the link. */
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { finishedCategories, type TaskLink as TaskLinkData } from '@zensuite/contracts';
import { IconButton, iconSize } from '@zensuite/ui';
import { StatusIcon, TypeIcon } from '../components/task-icons.tsx';
import { TaskLink } from '../components/task-link.tsx';

type LinkedTaskProps = { task: TaskLinkData; onRemove?: (() => void) | undefined };

export function LinkedTask({ task, onRemove }: LinkedTaskProps) {
  const { t } = useTranslation();
  const isFinished = finishedCategories.includes(task.status.category);
  return (
    <li className="flex min-h-9 items-center gap-2">
      <StatusIcon category={task.status.category} label={task.status.name} />
      <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
      <TaskLink
        taskKey={task.key}
        className="flex min-w-0 flex-1 items-center gap-2 hover:underline"
      >
        <span className="shrink-0 text-sm text-ink-muted tabular-nums">{task.key}</span>
        <span className={isFinished ? 'truncate text-ink-muted line-through' : 'truncate'}>
          {task.title}
        </span>
      </TaskLink>
      {onRemove && (
        <IconButton
          label={t('relations.remove', { key: task.key })}
          icon={<X aria-hidden size={iconSize.small} />}
          onClick={onRemove}
          className="size-8"
        />
      )}
    </li>
  );
}
