/** Notifications as lines that open what they are about. */
import { Link } from '@tanstack/react-router';
import clsx from 'clsx';
import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Notification } from '@zensuite/contracts';
import { Avatar, iconSize } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { TaskLink } from '../tasks/components/task-link.tsx';
import { describeNotification, pageOfNotification } from './describe-notification.ts';
import { useMarkNotificationsRead } from './notifications-api.ts';

type NotificationListProps = { notifications: Notification[]; onOpen?: () => void };

function NotificationLink({
  notification,
  onOpen,
}: {
  notification: Notification;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { shortDay } = useFormatters();
  const { task, isRead } = notification;
  const linkProps = {
    onClick: onOpen,
    className: clsx('line-clamp-2 after:absolute after:inset-0', !isRead && 'font-medium'),
  };
  const text = describeNotification(notification, t, shortDay);
  return task ? (
    <TaskLink taskKey={task.key} {...linkProps}>
      {text}
    </TaskLink>
  ) : (
    <Link {...pageOfNotification(notification)} {...linkProps}>
      {text}
    </Link>
  );
}

export function NotificationList({ notifications, onOpen }: NotificationListProps) {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const markRead = useMarkNotificationsRead();
  return (
    <ul>
      {notifications.map((notification) => {
        const { id, actor, createdAt, isRead } = notification;
        return (
          <li
            key={id}
            className="relative flex gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-b-0 hover:bg-surface-hover"
          >
            {actor ? (
              <Avatar fullName={actor.fullName} />
            ) : (
              <span className="flex size-7 shrink-0 items-center justify-center text-ink-muted">
                <Clock aria-hidden size={iconSize.medium} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <NotificationLink
                notification={notification}
                onOpen={() => {
                  if (!isRead) markRead.mutate([id]);
                  onOpen?.();
                }}
              />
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
        );
      })}
    </ul>
  );
}
