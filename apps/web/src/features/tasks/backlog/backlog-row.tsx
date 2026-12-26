/** One task of the backlog as a line that can be dragged. */
import { GripVertical } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { Avatar, Badge, iconSize } from '@zensuite/ui';
import { PriorityIcon, StatusIcon, TypeIcon } from '../components/task-icons.tsx';
import { TaskLink } from '../components/task-link.tsx';
import { TaskMenu } from '../ordering/task-menu.tsx';

type BacklogRowProps = {
  task: TaskSummary;
  listId: string;
  canMove: boolean;
  /** For lists that mix tasks of every status. */
  showsStatus?: boolean;
};

export const BacklogRow = memo(function BacklogRow({
  task,
  listId,
  canMove,
  showsStatus = false,
}: BacklogRowProps) {
  const { t } = useTranslation();
  return (
    <div className="flex h-10 items-center gap-2 rounded-md border border-line bg-surface-raised pr-1 pl-2 transition-colors hover:border-line-control pointer-coarse:h-12">
      {canMove && (
        <GripVertical
          aria-hidden
          size={iconSize.small}
          className="shrink-0 cursor-grab text-ink-muted"
        />
      )}
      {showsStatus && <StatusIcon category={task.status.category} label={task.status.name} />}
      <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
      <span className="hidden shrink-0 text-sm text-ink-muted tabular-nums sm:inline">
        {task.key}
      </span>
      <TaskLink
        taskKey={task.key}
        draggable={false}
        title={task.title}
        className="min-w-0 flex-1 truncate hover:underline"
      >
        {task.title}
      </TaskLink>
      {task.wasAddedToSprint && <Badge tone="warning">{t('sprints.addedLater')}</Badge>}
      <PriorityIcon priority={task.priority} label={t(`tasks.priorityOf.${task.priority}`)} />
      {task.points !== null && (
        <span className="text-sm text-ink-muted tabular-nums" title={t('tasks.fields.points')}>
          {task.points}
        </span>
      )}
      {task.assignee && (
        <span title={task.assignee.fullName} className="inline-flex">
          <Avatar fullName={task.assignee.fullName} size="small" />
          <span className="sr-only">{t('tasks.assignedTo', { name: task.assignee.fullName })}</span>
        </span>
      )}
      <TaskMenu task={task} listId={listId} />
    </div>
  );
});
