/** Recorded time: the running timer, single entries, and the requests that change them. */
import * as z from 'zod';
import { projectKeySchema } from './projects.ts';
import { colorNameSchema, planDateSchema } from './shared-fields.ts';
import { taskKeySchema, taskTypeSchema } from './tasks.ts';
import { MAXIMUM_MINUTES_PER_DAY } from './time-values.ts';

const MAXIMUM_NOTE_LENGTH = 500;

/** What time was spent on: a task, or a project as a whole. */
export const recordedWorkSchema = z.object({
  project: z.object({ key: z.string(), name: z.string(), color: colorNameSchema }),
  task: z.object({ key: z.string(), title: z.string(), type: taskTypeSchema }).nullable(),
});
export type RecordedWork = z.infer<typeof recordedWorkSchema>;

export const workTargetSchema = z.object({
  projectKey: projectKeySchema,
  taskKey: taskKeySchema.nullable(),
});
export type WorkTarget = z.infer<typeof workTargetSchema>;

const noteSchema = z.string().trim().max(MAXIMUM_NOTE_LENGTH);
export const recordedMinutesSchema = z.number().int().min(1).max(MAXIMUM_MINUTES_PER_DAY);

export const timeEntrySchema = recordedWorkSchema.extend({
  id: z.uuid(),
  day: planDateSchema,
  minutes: z.number().int(),
  note: z.string(),
  isBillable: z.boolean(),
  /** Set when a timer recorded it. The minutes may have been corrected by hand since. */
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
});
export type TimeEntry = z.infer<typeof timeEntrySchema>;

export const createTimeEntrySchema = workTargetSchema.extend({
  day: planDateSchema,
  minutes: recordedMinutesSchema,
  note: noteSchema.default(''),
  /** Left out, the company's setting decides. */
  isBillable: z.boolean().optional(),
});
export type CreateTimeEntry = z.input<typeof createTimeEntrySchema>;

export const updateTimeEntrySchema = createTimeEntrySchema
  .extend({ note: noteSchema })
  .omit({ projectKey: true, taskKey: true })
  .extend({ work: workTargetSchema })
  .partial();
export type UpdateTimeEntry = z.infer<typeof updateTimeEntrySchema>;

export const timeEntryParamsSchema = z.object({ entryId: z.uuid() });

export const runningTimerSchema = recordedWorkSchema.extend({
  startedAt: z.iso.datetime(),
  note: z.string(),
  isBillable: z.boolean(),
});
export type RunningTimer = z.infer<typeof runningTimerSchema>;

/** What a stopped timer left behind. No minutes when it ran for less than half a minute. */
export const stoppedTimerSchema = recordedWorkSchema.extend({ minutes: z.number().int() });
export type StoppedTimer = z.infer<typeof stoppedTimerSchema>;

export const timerStateSchema = z.object({
  timer: runningTimerSchema.nullable(),
  /** The timer this request ended, so the person can be told. */
  stopped: stoppedTimerSchema.nullable(),
  isBillableByDefault: z.boolean(),
});
export type TimerState = z.infer<typeof timerStateSchema>;

export const startTimerSchema = workTargetSchema.extend({
  note: noteSchema.default(''),
  isBillable: z.boolean().optional(),
});
export type StartTimer = z.input<typeof startTimerSchema>;

export const updateTimerSchema = z.object({
  note: noteSchema.optional(),
  isBillable: z.boolean().optional(),
});
export type UpdateTimer = z.infer<typeof updateTimerSchema>;

export const stopTimerSchema = z.object({
  /** When the work really ended, for a timer that was forgotten. */
  endedAt: z.iso.datetime().optional(),
});
export type StopTimer = z.infer<typeof stopTimerSchema>;
