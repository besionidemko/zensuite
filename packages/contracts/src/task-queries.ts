/** Filters, sorting and grouping for every view that lists tasks. */
import * as z from 'zod';
import { pageOf, pageQuerySchema } from './pagination.ts';
import { statusCategorySchema } from './projects.ts';
import { commaSeparated, planDateSchema } from './shared-fields.ts';
import { taskKeySchema, taskPrioritySchema, taskSummarySchema, taskTypeSchema } from './tasks.ts';
import { taskGroupings, taskSorts } from './work-values.ts';

const idOrNone = z.union([z.uuid(), z.literal('none')]);
const personFilter = commaSeparated(z.union([idOrNone, z.literal('me')]));
const limitFilter = z.coerce.number().int().min(0).optional();

export const taskFiltersSchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: commaSeparated(z.uuid()).optional(),
  category: commaSeparated(statusCategorySchema).optional(),
  type: commaSeparated(taskTypeSchema).optional(),
  priority: commaSeparated(taskPrioritySchema).optional(),
  assignee: personFilter.optional(),
  reporter: personFilter.optional(),
  label: commaSeparated(idOrNone).optional(),
  component: commaSeparated(idOrNone).optional(),
  sprint: commaSeparated(idOrNone).optional(),
  milestone: commaSeparated(idOrNone).optional(),
  parent: taskKeySchema.optional(),
  startFrom: planDateSchema.optional(),
  startTo: planDateSchema.optional(),
  dueFrom: planDateSchema.optional(),
  dueTo: planDateSchema.optional(),
  pointsMin: limitFilter,
  pointsMax: limitFilter,
  estimateMin: limitFilter,
  estimateMax: limitFilter,
});
export type TaskFilters = z.infer<typeof taskFiltersSchema>;

export const taskListQuerySchema = taskFiltersSchema.extend({
  ...pageQuerySchema.shape,
  sort: z.enum(taskSorts).default('rank'),
  groupBy: z.enum(taskGroupings).default('none'),
});
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;

export const tasksPageSchema = pageOf(taskSummarySchema);

/** Board, timeline and calendar need everything at once, so they have an upper limit instead. */
export const taskCollectionSchema = z.object({
  tasks: z.array(taskSummarySchema),
  isTruncated: z.boolean(),
});
export type TaskCollection = z.infer<typeof taskCollectionSchema>;

export const scheduledTasksQuerySchema = taskFiltersSchema.extend({
  from: planDateSchema,
  to: planDateSchema,
});
export type ScheduledTasksQuery = z.infer<typeof scheduledTasksQuerySchema>;
