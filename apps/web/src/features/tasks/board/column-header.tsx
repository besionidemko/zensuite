/** Name of a board column, how many tasks it holds, and whether that is more than agreed. */
import clsx from 'clsx';
import { Plus, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { WorkflowStatus } from '@zensuite/contracts';
import { IconButton, iconSize } from '@zensuite/ui';
import { StatusIcon } from '../components/task-icons.tsx';
import { useCreateTask } from '../create/create-task-context.ts';

type ColumnHeaderProps = {
  projectKey: string;
  status: WorkflowStatus;
  count: number;
  canCreate: boolean;
};

export function ColumnHeader({ projectKey, status, count, canCreate }: ColumnHeaderProps) {
  const { t } = useTranslation();
  const openCreateTask = useCreateTask();
  const { name, category, wipLimit } = status;
  const isOverLimit = wipLimit !== null && count > wipLimit;

  return (
    <header className="flex h-10 items-center gap-2 px-1">
      <StatusIcon category={category} />
      <h2 className="truncate font-medium" title={name}>
        {name}
      </h2>
      <span
        className={clsx(
          'inline-flex shrink-0 items-center gap-1 text-sm tabular-nums',
          isOverLimit ? 'font-medium text-warning-ink' : 'text-ink-muted',
        )}
      >
        {isOverLimit && <TriangleAlert aria-hidden size={iconSize.small} />}
        {wipLimit === null
          ? count
          : t(isOverLimit ? 'board.overLimit' : 'board.ofLimit', { count, limit: wipLimit })}
      </span>
      {canCreate && (
        <IconButton
          label={t('board.createIn', { status: name })}
          icon={<Plus aria-hidden size={iconSize.small} />}
          onClick={() => openCreateTask({ projectKey, statusId: status.id })}
          className="ml-auto"
        />
      )}
    </header>
  );
}
