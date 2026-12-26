/** Sprints: planning them, following the active one, and the report each leaves behind. */
import * as z from 'zod';
import { projectKeyParamsSchema } from './projects.ts';
import { personReferenceSchema, planDateSchema, shortNameSchema } from './shared-fields.ts';
import { sprintOutcomes } from './work-values.ts';

const MAXIMUM_GOAL_LENGTH = 500;
const MAXIMUM_SPRINT_DAYS = 92;
const DAY = 24 * 60 * 60 * 1000;

export const sprintParamsSchema = projectKeyParamsSchema.extend({ sprintId: z.uuid() });

/** The same work measured in three ways. Teams choose which one they follow. */
export const workAmountSchema = z.object({
  points: z.number().int(),
  minutes: z.number().int(),
  tasks: z.number().int(),
});
export type WorkAmount = z.infer<typeof workAmountSchema>;

/** Time someone can work during a sprint, next to the time their tasks in it are estimated at. */
export const personCapacitySchema = z.object({
  person: personReferenceSchema,
  availableMinutes: z.number().int(),
  planned: workAmountSchema,
  /** Tasks the planned time leaves out, because nobody estimated them. */
  unestimatedTasks: z.number().int(),
});
export type PersonCapacity = z.infer<typeof personCapacitySchema>;

const sprintShape = {
  id: z.uuid(),
  name: z.string(),
  goal: z.string(),
  startDate: planDateSchema,
  endDate: planDateSchema,
};

export const openSprintSchema = z.object({
  ...sprintShape,
  status: z.enum(['planned', 'active']),
  version: z.number().int(),
  scope: workAmountSchema,
  done: workAmountSchema,
  /** What was in the sprint when it started. Nothing while it is still planned. */
  committed: workAmountSchema.nullable(),
  addedTasks: z.number().int(),
  capacity: z.array(personCapacitySchema),
  unassigned: workAmountSchema,
});
export type OpenSprint = z.infer<typeof openSprintSchema>;

/** The state at the end of a day, or right now for the current day. */
export const sprintDaySchema = z.object({
  day: planDateSchema,
  scope: workAmountSchema,
  done: workAmountSchema,
});
export type SprintDay = z.infer<typeof sprintDaySchema>;

export const sprintProgressSchema = z.object({
  startDate: planDateSchema,
  endDate: planDateSchema,
  committed: workAmountSchema,
  days: z.array(sprintDaySchema),
});
export type SprintProgress = z.infer<typeof sprintProgressSchema>;

export const reportedTaskSchema = z.object({
  key: z.string(),
  title: z.string(),
  points: z.number().int().nullable(),
  estimateMinutes: z.number().int().nullable(),
  assignee: z.string().nullable(),
  outcome: z.enum(sprintOutcomes),
  wasAdded: z.boolean(),
});
export type ReportedTask = z.infer<typeof reportedTaskSchema>;

/** Written once when a sprint closes. Holds names, not references, so nothing can change it later. */
export const sprintReportSchema = sprintProgressSchema.extend({
  ...sprintShape,
  completedOn: planDateSchema,
  added: workAmountSchema,
  removed: workAmountSchema,
  completed: workAmountSchema,
  unfinished: workAmountSchema,
  /** The sprint that took the unfinished tasks. Nothing means the backlog. */
  movedTo: z.string().nullable(),
  tasks: z.array(reportedTaskSchema),
});
export type SprintReport = z.infer<typeof sprintReportSchema>;

export const completedSprintSchema = z.object({
  ...sprintShape,
  completedOn: planDateSchema,
  committed: workAmountSchema,
  completed: workAmountSchema,
});
export type CompletedSprint = z.infer<typeof completedSprintSchema>;

export const activeSprintSchema = z.object({
  ...sprintShape,
  projectKey: z.string(),
  projectName: z.string(),
  scope: workAmountSchema,
  done: workAmountSchema,
});
export type ActiveSprint = z.infer<typeof activeSprintSchema>;

/** A sprint ends on or after its start and lasts at most three months. */
export const hasSensibleLength = ({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) => {
  const days = (Date.parse(endDate) - Date.parse(startDate)) / DAY;
  return days >= 0 && days < MAXIMUM_SPRINT_DAYS;
};

export const saveSprintSchema = z
  .object({
    name: shortNameSchema,
    goal: z.string().trim().max(MAXIMUM_GOAL_LENGTH),
    startDate: planDateSchema,
    endDate: planDateSchema,
  })
  .refine(hasSensibleLength, 'A sprint ends on or after its start and lasts at most three months.');
export type SaveSprint = z.infer<typeof saveSprintSchema>;

export const updateSprintSchema = z.object({
  version: z.number().int(),
  sprint: saveSprintSchema,
});
export type UpdateSprint = z.infer<typeof updateSprintSchema>;

export const startSprintSchema = z.object({
  version: z.number().int(),
  endDate: planDateSchema,
});
export type StartSprint = z.infer<typeof startSprintSchema>;

export const closeSprintSchema = z.object({
  version: z.number().int(),
  /** The planned sprint that takes the unfinished tasks. Nothing sends them to the backlog. */
  moveUnfinishedTo: z.uuid().nullable(),
});
export type CloseSprint = z.infer<typeof closeSprintSchema>;
