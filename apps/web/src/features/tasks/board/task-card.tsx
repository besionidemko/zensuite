/** A task on the board. The whole card opens it; the menu holds every other action. */
import { MessageSquare, Paperclip, SquareCheckBig, type LucideIcon } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { Avatar, Badge, iconSize } from '@zensuite/ui';
import { DueDate } from '../components/due-date.tsx';
import { PriorityIcon, TypeIcon } from '../components/task-icons.tsx';
import { TaskLabels } from '../components/task-labels.tsx';
import { TaskLink } from '../components/task-link.tsx';
import { TaskMenu } from '../ordering/task-menu.tsx';

const MAXIMUM_LABELS = 2;

function Count({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums" title={label}>
      <Icon aria-hidden size={iconSize.small} />
      <span className="sr-only">{label}</span>
      {value}
    </span>
  );
}

type TaskCardProps = { task: TaskSummary; listId: string };

export const TaskCard = memo(function TaskCard({ task, listId }: TaskCardProps) {
  const { t } = useTranslation();
  const { checklist, commentCount, attachmentCount, assignee } = task;

  return (
    <article className="relative flex flex-col gap-2 rounded-md border border-line bg-surface-raised p-3 transition-colors hover:border-line-control has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      <div className="flex h-5 items-center gap-1.5 text-sm text-ink-muted">
        <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
        <span className="flex-1 tabular-nums">{task.key}</span>
        <PriorityIcon priority={task.priority} label={t(`tasks.priorityOf.${task.priority}`)} />
        <TaskMenu task={task} listId={listId} />
      </div>
      <TaskLink
        taskKey={task.key}
        draggable={false}
        className="line-clamp-3 font-medium break-words outline-none after:absolute after:inset-0"
      >
        {task.title}
      </TaskLink>
      <div className="flex min-h-6 flex-wrap items-center gap-2 text-xs text-ink-muted">
        <TaskLabels labels={task.labels} maximum={MAXIMUM_LABELS} />
        <DueDate task={task} />
        {task.wasAddedToSprint && <Badge tone="warning">{t('sprints.addedLater')}</Badge>}
        {checklist.total > 0 && (
          <Count
            icon={SquareCheckBig}
            label={t('tasks.fields.checklist')}
            value={`${String(checklist.done)}/${String(checklist.total)}`}
          />
        )}
        {commentCount > 0 && (
          <Count icon={MessageSquare} label={t('tasks.comments')} value={String(commentCount)} />
        )}
        {attachmentCount > 0 && (
          <Count icon={Paperclip} label={t('tasks.files')} value={String(attachmentCount)} />
        )}
        <span className="ml-auto flex items-center gap-2">
          {task.points !== null && (
            <span
              className="rounded-sm bg-surface-hover px-1.5 py-0.5 tabular-nums"
              title={t('tasks.fields.points')}
            >
              <span className="sr-only">{t('tasks.fields.points')} </span>
              {task.points}
            </span>
          )}
          {assignee && (
            <span title={assignee.fullName} className="inline-flex">
              <Avatar fullName={assignee.fullName} size="small" />
              <span className="sr-only">{t('tasks.assignedTo', { name: assignee.fullName })}</span>
            </span>
          )}
        </span>
      </div>
    </article>
  );
});
