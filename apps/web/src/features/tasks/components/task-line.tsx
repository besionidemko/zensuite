/** A task as one line in lists across projects. */
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { DueDate } from './due-date.tsx';
import { PriorityIcon, StatusIcon } from './task-icons.tsx';
import { TaskLink } from './task-link.tsx';

export function TaskLine({ task }: { task: TaskSummary }) {
  const { t } = useTranslation();
  return (
    <li className="relative flex min-h-row items-center gap-3 border-b border-line px-2 py-2 transition-colors hover:bg-surface-hover">
      <StatusIcon category={task.status.category} label={task.status.name} />
      <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:gap-3">
        <span className="shrink-0 text-sm text-ink-muted tabular-nums md:w-20">{task.key}</span>
        <TaskLink
          taskKey={task.key}
          title={task.title}
          className="truncate font-medium after:absolute after:inset-0"
        >
          {task.title}
        </TaskLink>
      </div>
      <PriorityIcon priority={task.priority} label={t(`tasks.priorityOf.${task.priority}`)} />
      <span className="flex min-w-14 justify-end text-sm">
        <DueDate task={task} />
      </span>
    </li>
  );
}
