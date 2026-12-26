/** Tasks as they appear in lists, and the requests that create, change and move them. */
import * as z from 'zod';
import { labelSchema, projectKeySchema, statusCategorySchema } from './projects.ts';
import { personReferenceSchema, planDateSchema } from './shared-fields.ts';
import { MAXIMUM_BULK_TASKS, taskPriorities, taskTypes } from './work-values.ts';

const MAXIMUM_TITLE_LENGTH = 250;
const MAXIMUM_DESCRIPTION_LENGTH = 100_000;
const MAXIMUM_POINTS = 1000;
const MAXIMUM_ESTIMATE_MINUTES = 60 * 10_000;
const MAXIMUM_LABELS = 20;

export const taskTypeSchema = z.enum(taskTypes);
export const taskPrioritySchema = z.enum(taskPriorities);

export const taskKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,9}-[1-9]\d{0,8}$/, 'Use a task key such as ZEN-12.');

export const taskKeyParamsSchema = z.object({ taskKey: taskKeySchema });

export const taskStatusSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: statusCategorySchema,
});

export const taskLinkSchema = z.object({
  key: z.string(),
  title: z.string(),
  type: taskTypeSchema,
  status: taskStatusSchema,
});
export type TaskLink = z.infer<typeof taskLinkSchema>;

export const taskSummarySchema = z.object({
  id: z.uuid(),
  key: z.string(),
  projectKey: z.string(),
  type: taskTypeSchema,
  title: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  assignee: personReferenceSchema.nullable(),
  reporter: personReferenceSchema,
  labels: z.array(labelSchema),
  componentId: z.uuid().nullable(),
  sprintId: z.uuid().nullable(),
  /** Its sprint is running and had started without it. */
  wasAddedToSprint: z.boolean(),
  milestoneId: z.uuid().nullable(),
  parent: z.object({ key: z.string(), title: z.string() }).nullable(),
  points: z.number().int().nullable(),
  estimateMinutes: z.number().int().nullable(),
  startDate: planDateSchema.nullable(),
  dueDate: planDateSchema.nullable(),
  rank: z.string(),
  checklist: z.object({ done: z.number().int(), total: z.number().int() }),
  commentCount: z.number().int(),
  attachmentCount: z.number().int(),
  version: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type TaskSummary = z.infer<typeof taskSummarySchema>;

const taskFields = {
  title: z.string().trim().min(1).max(MAXIMUM_TITLE_LENGTH),
  type: taskTypeSchema,
  description: z.string().max(MAXIMUM_DESCRIPTION_LENGTH),
  statusId: z.uuid(),
  priority: taskPrioritySchema,
  assigneeId: z.uuid().nullable(),
  parentKey: taskKeySchema.nullable(),
  componentId: z.uuid().nullable(),
  sprintId: z.uuid().nullable(),
  milestoneId: z.uuid().nullable(),
  labelIds: z.array(z.uuid()).max(MAXIMUM_LABELS),
  points: z.number().int().min(0).max(MAXIMUM_POINTS).nullable(),
  estimateMinutes: z.number().int().min(1).max(MAXIMUM_ESTIMATE_MINUTES).nullable(),
  startDate: planDateSchema.nullable(),
  dueDate: planDateSchema.nullable(),
};

export const createTaskSchema = z.object(taskFields).partial().required({ title: true });
export type CreateTask = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({ ...taskFields, reporterId: z.uuid() })
  .partial()
  .extend({ version: z.number().int() });
export type UpdateTask = z.infer<typeof updateTaskSchema>;

/** A place in the project's order, next to another task or at one of its ends. */
export const taskPlaceSchema = z.union([
  z.object({ after: taskKeySchema }),
  z.object({ before: taskKeySchema }),
]);
export type TaskPlace = z.infer<typeof taskPlaceSchema>;

export const moveTaskSchema = z.object({
  version: z.number().int(),
  statusId: z.uuid().optional(),
  place: taskPlaceSchema.optional(),
});
export type MoveTask = z.infer<typeof moveTaskSchema>;

export const moveToProjectSchema = z.object({
  version: z.number().int(),
  projectKey: projectKeySchema,
});

const taskVersionSchema = z.object({ key: taskKeySchema, version: z.number().int() });
export type TaskVersion = z.infer<typeof taskVersionSchema>;

export const bulkUpdateSchema = z.object({
  tasks: z.array(taskVersionSchema).min(1).max(MAXIMUM_BULK_TASKS),
  changes: z
    .object({
      statusId: taskFields.statusId,
      priority: taskFields.priority,
      assigneeId: taskFields.assigneeId,
      componentId: taskFields.componentId,
      sprintId: taskFields.sprintId,
      milestoneId: taskFields.milestoneId,
      dueDate: taskFields.dueDate,
      addLabelId: z.uuid(),
      removeLabelId: z.uuid(),
    })
    .partial(),
});
export type BulkUpdate = z.infer<typeof bulkUpdateSchema>;

export const bulkDeleteSchema = z.object({
  tasks: z.array(taskVersionSchema).min(1).max(MAXIMUM_BULK_TASKS),
});

/** Tasks a colleague changed in the meantime are left alone and reported back. */
export const bulkResultSchema = z.object({
  updated: z.array(taskSummarySchema),
  failedKeys: z.array(z.string()),
});
export type BulkResult = z.infer<typeof bulkResultSchema>;

export const trashedTaskSchema = z.object({
  key: z.string(),
  title: z.string(),
  deletedAt: z.iso.datetime(),
});
export type TrashedTask = z.infer<typeof trashedTaskSchema>;

export const bulkRestoreSchema = z.object({
  taskKeys: z.array(taskKeySchema).min(1).max(MAXIMUM_BULK_TASKS),
});
export const bulkDeleteResultSchema = bulkResultSchema.pick({ failedKeys: true });
