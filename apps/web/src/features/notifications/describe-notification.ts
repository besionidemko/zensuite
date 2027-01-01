/** Puts a notification into words, and says which page it is about when it is not about a task. */
import type { TFunction } from 'i18next';
import type { Notification } from '@zensuite/contracts';

export function describeNotification(
  { kind, actor, task, weekStart }: Notification,
  t: TFunction,
  shortDay: (day: string) => string,
) {
  return t(`notifications.kinds.${kind}`, {
    name: actor?.fullName ?? '',
    key: task?.key ?? '',
    title: task?.title ?? '',
    week: weekStart ? shortDay(weekStart) : '',
  });
}

export function pageOfNotification({ kind, weekStart }: Pick<Notification, 'kind' | 'weekStart'>) {
  if (kind === 'approvals_waiting') return { to: '/approvals' } as const;
  if (kind === 'export_ready' || kind === 'export_failed') return { to: '/reports' } as const;
  return { to: '/timesheet', search: { day: weekStart ?? undefined } } as const;
}
