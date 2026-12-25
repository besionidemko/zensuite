/** Everything shown when a task is open: details, checklist, relations, files, comments, history. */
import * as z from 'zod';
import { pageOf } from './pagination.ts';
import { personReferenceSchema } from './shared-fields.ts';
import { taskKeySchema, taskLinkSchema, taskSummarySchema } from './tasks.ts';
import {
  activityFields,
  attachmentTypes,
  MAXIMUM_ATTACHMENT_BYTES,
  reactionNames,
  relationKinds,
} from './work-values.ts';

const MAXIMUM_COMMENT_LENGTH = 20_000;

export const checklistItemSchema = z.object({
  id: z.uuid(),
  text: z.string(),
  isDone: z.boolean(),
});
export type ChecklistItem = z.infer<typeof checklistItemSchema>;

export const createChecklistItemSchema = z.object({ text: z.string().trim().min(1).max(500) });
export const updateChecklistItemSchema = createChecklistItemSchema
  .extend({ isDone: z.boolean() })
  .partial();
export type UpdateChecklistItem = z.infer<typeof updateChecklistItemSchema>;

export const taskRelationSchema = z.object({
  id: z.uuid(),
  kind: z.enum(relationKinds),
  task: taskLinkSchema,
});
export type TaskRelation = z.infer<typeof taskRelationSchema>;

export const createRelationSchema = z.object({
  kind: z.enum(relationKinds),
  taskKey: taskKeySchema,
});
export type CreateRelation = z.infer<typeof createRelationSchema>;

export const attachmentSchema = z.object({
  id: z.uuid(),
  fileName: z.string(),
  contentType: z.string(),
  size: z.number().int(),
  uploadedBy: personReferenceSchema,
  createdAt: z.iso.datetime(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

export const createAttachmentSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(attachmentTypes),
  size: z.number().int().min(1).max(MAXIMUM_ATTACHMENT_BYTES),
});
export type CreateAttachment = z.infer<typeof createAttachmentSchema>;

/** Where the browser sends the file, straight to storage, and with which headers. */
export const attachmentUploadSchema = z.object({
  id: z.uuid(),
  url: z.string(),
  headers: z.record(z.string(), z.string()),
});
export type AttachmentUpload = z.infer<typeof attachmentUploadSchema>;

export const taskDetailSchema = taskSummarySchema.extend({
  description: z.string(),
  projectName: z.string(),
  watchers: z.array(personReferenceSchema),
  children: z.array(taskLinkSchema),
  relations: z.array(taskRelationSchema),
  checklistItems: z.array(checklistItemSchema),
  attachments: z.array(attachmentSchema),
  deletedAt: z.iso.datetime().nullable(),
});
export type TaskDetail = z.infer<typeof taskDetailSchema>;

export const reactionSchema = z.object({
  name: z.enum(reactionNames),
  people: z.array(personReferenceSchema),
});
export type Reaction = z.infer<typeof reactionSchema>;

export const commentSchema = z.object({
  id: z.uuid(),
  author: personReferenceSchema,
  body: z.string(),
  reactions: z.array(reactionSchema),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
});
export type Comment = z.infer<typeof commentSchema>;

export const commentsPageSchema = pageOf(commentSchema);
export const saveCommentSchema = z.object({ body: z.string().min(1).max(MAXIMUM_COMMENT_LENGTH) });

export const activityEntrySchema = z.object({
  id: z.uuid(),
  actor: personReferenceSchema,
  field: z.enum(activityFields),
  before: z.string().nullable(),
  after: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type ActivityEntry = z.infer<typeof activityEntrySchema>;
export const activityPageSchema = pageOf(activityEntrySchema);
