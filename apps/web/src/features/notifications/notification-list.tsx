/** Notifications as lines that open their task. */
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { Notification } from '@zensuite/contracts';
import { Avatar } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { TaskLink } from '../tasks/components/task-link.tsx';
import { useMarkNotificationsRead } from './notifications-api.ts';

type NotificationListProps = { notifications: Notification[]; onOpen?: () => void };

export function NotificationList({ notifications, onOpen }: NotificationListProps) {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const markRead = useMarkNotificationsRead();
  return (
    <ul>
      {notifications.map(({ id, kind, actor, task, createdAt, isRead }) => (
        <li
          key={id}
          className="relative flex gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-b-0 hover:bg-surface-hover"
        >
          <Avatar fullName={actor.fullName} />
          <div className="min-w-0 flex-1">
            <TaskLink
              taskKey={task.key}
              onClick={() => {
                if (!isRead) markRead.mutate([id]);
                onOpen?.();
              }}
              className={clsx(
                'line-clamp-2 after:absolute after:inset-0',
                !isRead && 'font-medium',
              )}
            >
              {t(`notifications.kinds.${kind}`, {
                name: actor.fullName,
                key: task.key,
                title: task.title,
              })}
            </TaskLink>
            <span className="text-sm text-ink-muted">{timeAgo(createdAt)}</span>
          </div>
          {!isRead && (
            <span
              role="img"
              aria-label={t('notifications.unread')}
              className="mt-2 size-2 shrink-0 rounded-full bg-accent"
            />
          )}
        </li>
      ))}
    </ul>
  );
}
