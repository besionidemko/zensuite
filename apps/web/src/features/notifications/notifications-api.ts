/** Reads the person's notifications and marks them as read. */
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { NotificationsPage } from '@zensuite/contracts';
import { fetchData, sendCommand } from '../../api/api-client.ts';

export const notificationsKey = ['notifications'] as const;

/** The newest ones. Older notifications have done their work and are not shown. */
export const latestNotificationsQuery = queryOptions({
  queryKey: [...notificationsKey, 'latest'],
  queryFn: ({ signal }) => fetchData<NotificationsPage>('/notifications', { signal }),
});

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[] | undefined) =>
      sendCommand('/notifications/read', { method: 'POST', body: { ids } }),
    onMutate: (ids) => {
      queryClient.setQueryData(latestNotificationsQuery.queryKey, (page) => {
        if (!page) return page;
        const items = page.items.map((item) =>
          !ids || ids.includes(item.id) ? { ...item, isRead: true } : item,
        );
        const newlyRead = page.items.filter(
          (item) => !item.isRead && (!ids || ids.includes(item.id)),
        );
        const unreadCount = ids ? page.unreadCount - newlyRead.length : 0;
        return { ...page, items, unreadCount };
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}
