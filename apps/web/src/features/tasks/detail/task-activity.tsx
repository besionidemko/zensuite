/** Everything that happened to a task, newest first. */
import { useTranslation } from 'react-i18next';
import type { ActivityEntry, Page } from '@zensuite/contracts';
import { Button, Skeleton } from '@zensuite/ui';
import { fetchData } from '../../../api/api-client.ts';
import { usePagedList } from '../../../api/use-paged-list.ts';
import { PageError } from '../../../components/page-error.tsx';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { taskKeyOf } from '../data/task-queries.ts';
import { describeActivity } from './describe-activity.ts';

export function TaskActivity({ taskKey }: { taskKey: string }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const activity = usePagedList({
    queryKey: [...taskKeyOf(taskKey), 'activity'],
    loadPage: (cursor, signal) =>
      fetchData<Page<ActivityEntry>>(`/tasks/${taskKey}/activity`, { query: { cursor }, signal }),
  });
  if (activity.error && !activity.items) {
    return <PageError error={activity.error} reset={activity.retry} />;
  }
  if (!activity.items) return <Skeleton className="h-16" />;

  return (
    <div className="flex flex-col items-start gap-4">
      <ol aria-label={t('activity.title')} className="flex w-full flex-col gap-3">
        {activity.items.map((entry) => (
          <li key={entry.id} className="flex flex-col">
            <span className="break-words">
              <span className="font-medium">{entry.actor.fullName}</span>{' '}
              {describeActivity(entry, t, format)}
            </span>
            <time
              dateTime={entry.createdAt}
              title={format.dateTime(entry.createdAt)}
              className="text-sm text-ink-muted"
            >
              {format.timeAgo(entry.createdAt)}
            </time>
          </li>
        ))}
      </ol>
      {activity.hasMore && (
        <Button isBusy={activity.isLoadingMore} onClick={activity.loadMore}>
          {t('common.showMore')}
        </Button>
      )}
    </div>
  );
}
