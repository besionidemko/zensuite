/** Messages about tasks, weeks and exports that concern a person. */
import * as z from 'zod';
import { pageOf } from './pagination.ts';
import { personReferenceSchema, planDateSchema } from './shared-fields.ts';
import { notificationKinds } from './work-values.ts';

export const notificationSchema = z.object({
  id: z.uuid(),
  kind: z.enum(notificationKinds),
  /** Nobody when ZenSuite itself sends it, as with reminders. */
  actor: personReferenceSchema.nullable(),
  task: z.object({ key: z.string(), title: z.string() }).nullable(),
  /** The first day of the week it is about. */
  weekStart: planDateSchema.nullable(),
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
