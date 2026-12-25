/** Files on tasks. The browser sends them straight to storage; only their details live here. */
import { randomUUID } from 'node:crypto';
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { AttachmentUpload, CreateAttachment, FileStorage } from '@zensuite/contracts';
import { attachments, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { openTask } from '../tasks/task-access.ts';
import { changeAroundTask } from './change-around-task.ts';

type AttachmentPath = { taskKey: string; attachmentId: string };

/** Images are safe to show in the browser. Everything else is always downloaded. */
const isShownInline = (contentType: string) => contentType.startsWith('image/');

const attachmentNotFound = () => new DomainError('not_found', 'This file no longer exists.');

export async function createAttachment(
  context: ActorContext,
  storage: FileStorage,
  taskKey: string,
  { fileName, contentType, size }: CreateAttachment,
): Promise<AttachmentUpload> {
  const { task } = await openTask(context, taskKey, 'edit_tasks');
  const storageKey = randomUUID();
  const [attachment] = await context.database
    .insert(attachments)
    .values({
      taskId: task.id,
      uploadedBy: context.actor.userId,
      fileName,
      contentType,
      size,
      storageKey,
    })
    .returning({ id: attachments.id });
  if (!attachment) throw new Error('The file details were not saved.');
  return { id: attachment.id, ...(await storage.createUpload(storageKey, { contentType, size })) };
}

/** Trusts the storage, not the browser, about what arrived. */
export function completeAttachment(
  context: ActorContext,
  storage: FileStorage,
  { taskKey, attachmentId }: AttachmentPath,
) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const isPending = and(
      eq(attachments.id, attachmentId),
      eq(attachments.taskId, task.id),
      eq(attachments.uploadedBy, context.actor.userId),
      isNull(attachments.uploadedAt),
    );
    const [pending] = await transaction.select().from(attachments).where(isPending).for('update');
    if (!pending) throw attachmentNotFound();

    const stored = await storage.describe(pending.storageKey);
    if (stored?.size !== pending.size || stored.contentType !== pending.contentType) {
      throw new DomainError('upload_incomplete', 'The file did not arrive completely. Try again.');
    }
    await transaction.update(attachments).set({ uploadedAt: new Date() }).where(isPending);
    return { field: 'attachment', after: pending.fileName };
  });
}

async function findStoredFile(database: Database, taskId: string, attachmentId: string) {
  const [attachment] = await database
    .select()
    .from(attachments)
    .where(
      and(
        eq(attachments.id, attachmentId),
        eq(attachments.taskId, taskId),
        isNotNull(attachments.uploadedAt),
      ),
    );
  if (!attachment) throw attachmentNotFound();
  return attachment;
}

export async function createAttachmentDownload(
  context: ActorContext,
  storage: FileStorage,
  { taskKey, attachmentId }: AttachmentPath,
) {
  const { task } = await openTask(context, taskKey);
  const { storageKey, fileName, contentType } = await findStoredFile(
    context.database,
    task.id,
    attachmentId,
  );
  return storage.createDownload(storageKey, { fileName, isInline: isShownInline(contentType) });
}

export function removeAttachment(
  context: ActorContext,
  storage: FileStorage,
  { taskKey, attachmentId }: AttachmentPath,
) {
  return changeAroundTask(context, taskKey, async ({ transaction, access: { task } }) => {
    const { storageKey, fileName } = await findStoredFile(transaction, task.id, attachmentId);
    await transaction.delete(attachments).where(eq(attachments.id, attachmentId));
    // Last, so the details come back when the storage refuses.
    await storage.remove(storageKey);
    return { field: 'attachment', before: fileName };
  });
}
