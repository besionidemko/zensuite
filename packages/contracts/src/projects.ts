/** Projects, their members and their settings, as sent and received by the API. */
import * as z from 'zod';
import {
  colorNameSchema,
  hasUniqueNames,
  personReferenceSchema,
  planDateSchema,
  shortNameSchema,
} from './shared-fields.ts';
import { projectRoles, projectStatuses, sprintStatuses, statusCategories } from './work-values.ts';

const MAXIMUM_LIST_LENGTH = 200;
const MAXIMUM_STATUSES = 20;
const UNIQUE_NAMES_MESSAGE = 'Each name can be used only once.';

export const projectStatusSchema = z.enum(projectStatuses);
export const projectRoleSchema = z.enum(projectRoles);
export const statusCategorySchema = z.enum(statusCategories);

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, 'Use 2 to 10 letters or digits, starting with a letter.');

export const projectKeyParamsSchema = z.object({ projectKey: projectKeySchema });
export const projectMemberParamsSchema = projectKeyParamsSchema.extend({ userId: z.uuid() });

export const projectSummarySchema = z.object({
  id: z.uuid(),
  key: z.string(),
  name: z.string(),
  description: z.string(),
  color: colorNameSchema,
  status: projectStatusSchema,
  client: z.string().nullable(),
  startDate: planDateSchema.nullable(),
  endDate: planDateSchema.nullable(),
  lead: personReferenceSchema,
  openTaskCount: z.number().int(),
  finishedTaskCount: z.number().int(),
  version: z.number().int(),
});
export type ProjectSummary = z.infer<typeof projectSummarySchema>;

export const workflowStatusSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: statusCategorySchema,
  wipLimit: z.number().int().nullable(),
});
export type WorkflowStatus = z.infer<typeof workflowStatusSchema>;

export const labelSchema = z.object({ id: z.uuid(), name: z.string(), color: colorNameSchema });
export type Label = z.infer<typeof labelSchema>;

export const componentSchema = z.object({ id: z.uuid(), name: z.string() });
export type Component = z.infer<typeof componentSchema>;

export const milestoneSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  dueDate: planDateSchema.nullable(),
});
export type Milestone = z.infer<typeof milestoneSchema>;

/** Enough to choose a sprint or name it. Completed ones are included, newest first. */
export const sprintReferenceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  status: z.enum(sprintStatuses),
  startDate: planDateSchema,
  endDate: planDateSchema,
});
export type SprintReference = z.infer<typeof sprintReferenceSchema>;

export const projectMemberSchema = personReferenceSchema.extend({ role: projectRoleSchema });
export type ProjectMember = z.infer<typeof projectMemberSchema>;

export const projectDetailSchema = projectSummarySchema.extend({
  members: z.array(projectMemberSchema),
  statuses: z.array(workflowStatusSchema),
  labels: z.array(labelSchema),
  components: z.array(componentSchema),
  milestones: z.array(milestoneSchema),
  sprints: z.array(sprintReferenceSchema),
  permissions: z.object({ editTasks: z.boolean(), manage: z.boolean() }),
});
export type ProjectDetail = z.infer<typeof projectDetailSchema>;

const projectFields = {
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(2000),
  color: colorNameSchema,
  status: projectStatusSchema,
  client: z.string().trim().min(1).max(100).nullable(),
  startDate: planDateSchema.nullable(),
  endDate: planDateSchema.nullable(),
};

export const createProjectSchema = z.object({
  key: projectKeySchema,
  name: projectFields.name,
  description: projectFields.description.default(''),
  color: projectFields.color.default('blue'),
  leadId: z.uuid().optional(),
});
export type CreateProject = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object(projectFields)
  .partial()
  .extend({ version: z.number().int() });
export type UpdateProject = z.infer<typeof updateProjectSchema>;

export const setMemberRoleSchema = z.object({ role: projectRoleSchema });

/** Settings lists are saved whole. Entries without an id are new; missing ones are removed. */
function settingsListOf<Item extends z.ZodType<{ name: string }>>(itemSchema: Item) {
  return z.object({
    version: z.number().int(),
    items: z
      .array(itemSchema)
      .max(MAXIMUM_LIST_LENGTH)
      .refine(hasUniqueNames, UNIQUE_NAMES_MESSAGE),
  });
}
const listEntry = { id: z.uuid().optional(), name: shortNameSchema };

export const saveLabelsSchema = settingsListOf(z.object({ ...listEntry, color: colorNameSchema }));
export type SaveLabels = z.infer<typeof saveLabelsSchema>;

export const saveComponentsSchema = settingsListOf(z.object(listEntry));
export type SaveComponents = z.infer<typeof saveComponentsSchema>;

export const saveMilestonesSchema = settingsListOf(
  z.object({ ...listEntry, dueDate: planDateSchema.nullable() }),
);
export type SaveMilestones = z.infer<typeof saveMilestonesSchema>;

export const saveWorkflowSchema = z.object({
  version: z.number().int(),
  statuses: z
    .array(
      z.object({
        ...listEntry,
        category: statusCategorySchema,
        wipLimit: z.number().int().min(1).max(999).nullable(),
      }),
    )
    .max(MAXIMUM_STATUSES)
    .refine(hasUniqueNames, UNIQUE_NAMES_MESSAGE)
    .refine(
      (statuses) =>
        statuses.some((status) => status.category === 'to_do') &&
        statuses.some((status) => status.category === 'done'),
      'Keep at least one status for work to do and one for finished work.',
    ),
  /** For every removed status, the status its tasks move to. */
  replacements: z.record(z.uuid(), z.uuid()).default({}),
});
export type SaveWorkflow = z.infer<typeof saveWorkflowSchema>;

export const trashedProjectSchema = z.object({
  key: z.string(),
  name: z.string(),
  deletedAt: z.iso.datetime(),
});
export type TrashedProject = z.infer<typeof trashedProjectSchema>;
