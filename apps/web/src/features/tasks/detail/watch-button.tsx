/** Follows or stops following a task, and shows who else does. */
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TaskDetail } from '@zensuite/contracts';
import { iconSize, Tooltip, buttonClasses } from '@zensuite/ui';
import { useCurrentUser } from '../../../api/current-user.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { useWatching } from './task-parts-api.ts';

export function WatchButton({ task }: { task: TaskDetail }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { id, fullName } = useCurrentUser();
  const watching = useWatching(task.key, { id, fullName });
  const { watchers } = task;
  const isWatching = watchers.some((person) => person.id === id);
  const Icon = isWatching ? EyeOff : Eye;
  const names = format.list(watchers.map((person) => person.fullName));

  return (
    <Tooltip label={watchers.length > 0 ? t('watching.by', { names }) : t('watching.nobody')}>
      <button
        type="button"
        onClick={() => watching.mutate(!isWatching)}
        className={buttonClasses('quiet', 'px-2')}
      >
        <Icon aria-hidden size={iconSize.small} />
        <span className="sr-only sm:not-sr-only">
          {t(isWatching ? 'watching.stop' : 'watching.start')}
        </span>
        <span className="text-ink-muted tabular-nums">{watchers.length}</span>
      </button>
    </Tooltip>
  );
}
