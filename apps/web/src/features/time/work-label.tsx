/** Shows a task with its type, or a project with its color. */
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { RecordedWork } from '@zensuite/contracts';
import { ColorDot } from '@zensuite/ui';
import { TypeIcon } from '../tasks/components/task-icons.tsx';
import { nameOfWork } from './work.ts';

type WorkLabelProps = { work: RecordedWork; isTwoLines?: boolean };

export function WorkLabel({ work, isTwoLines = false }: WorkLabelProps) {
  const { t } = useTranslation();
  const { task, project } = work;
  return (
    <span className="flex min-w-0 items-start gap-2">
      <span className="flex h-5 shrink-0 items-center">
        {task ? (
          <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
        ) : (
          <ColorDot color={project.color} />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={clsx(isTwoLines ? 'line-clamp-2' : 'truncate')} title={nameOfWork(work)}>
          {nameOfWork(work)}
        </span>
        <span className="truncate text-sm text-ink-muted">
          {task ? project.name : t('time.wholeProject')}
        </span>
      </span>
    </span>
  );
}
