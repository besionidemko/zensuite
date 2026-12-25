/** Bell in the header: how many notifications are new, and the latest ones. */
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, iconButtonClasses, iconSize, Popover } from '@zensuite/ui';
import { PageError } from '../../components/page-error.tsx';
import { NotificationList } from './notification-list.tsx';
import { latestNotificationsQuery, useMarkNotificationsRead } from './notifications-api.ts';

const MAXIMUM_SHOWN = 99;

export function NotificationBell() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { data, error, refetch } = useQuery(latestNotificationsQuery);
  const markRead = useMarkNotificationsRead();
  const unreadCount = data?.unreadCount ?? 0;

  function renderList() {
    if (error && !data) return <PageError error={error} reset={() => void refetch()} />;
    if (data?.items.length === 0) {
      return <p className="px-3 py-6 text-center text-ink-muted">{t('notifications.empty')}</p>;
    }
    return <NotificationList notifications={data?.items ?? []} onOpen={() => setIsOpen(false)} />;
  }

  return (
    <Popover
      label={t('common.notifications')}
      align="end"
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <button
          type="button"
          aria-label={t('notifications.open', { count: unreadCount })}
          className={iconButtonClasses('relative')}
        >
          <Bell aria-hidden size={iconSize.medium} />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute top-0.5 right-0 min-w-4 rounded-full bg-accent px-1 text-center text-xs text-ink-on-accent tabular-nums"
            >
              {Math.min(unreadCount, MAXIMUM_SHOWN)}
            </span>
          )}
        </button>
      }
    >
      <div className="flex w-96 max-w-[calc(100vw-1rem)] flex-col">
        <header className="flex h-12 items-center justify-between border-b border-line pr-1 pl-3">
          <h2 className="font-semibold">{t('common.notifications')}</h2>
          {unreadCount > 0 && (
            <Button variant="quiet" onClick={() => markRead.mutate(undefined)}>
              {t('notifications.markAllRead')}
            </Button>
          )}
        </header>
        <div className="max-h-96 overflow-y-auto">{renderList()}</div>
      </div>
    </Popover>
  );
}
