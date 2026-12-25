/** Messages about tasks that concern a person. */
import * as z from 'zod';
import { pageOf } from './pagination.ts';
import { personReferenceSchema } from './shared-fields.ts';
import { notificationKinds } from './work-values.ts';

export const notificationSchema = z.object({
  id: z.uuid(),
  kind: z.enum(notificationKinds),
  actor: personReferenceSchema,
  task: z.object({ key: z.string(), title: z.string() }),
  createdAt: z.iso.datetime(),
  isRead: z.boolean(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationsPageSchema = pageOf(notificationSchema).extend({
  unreadCount: z.number().int(),
});
export type NotificationsPage = z.infer<typeof notificationsPageSchema>;

export const markReadSchema = z.object({
  /** Leave out to mark everything as read. */
  ids: z.array(z.uuid()).min(1).max(100).optional(),
});
