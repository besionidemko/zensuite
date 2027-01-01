/** One person's week: its days, entries, state and corrections, and the requests that change it. */
import * as z from 'zod';
import { personReferenceSchema, planDateSchema } from './shared-fields.ts';
import { correctionStatuses, MAXIMUM_MINUTES_PER_DAY, timesheetStatuses } from './time-values.ts';
import { recordedWorkSchema, timeEntrySchema, workTargetSchema } from './time.ts';

const MAXIMUM_REASON_LENGTH = 1000;
const MAXIMUM_CORRECTED_CELLS = 200;

/** A total of a cell may be zero, which empties it. */
const cellMinutesSchema = z.number().int().min(0).max(MAXIMUM_MINUTES_PER_DAY);

export const timesheetDaySchema = z.object({
  day: planDateSchema,
  /** What this person's working hours say, also on a holiday. */
  expectedMinutes: z.number().int(),
  holiday: z.string().nullable(),
});
export type TimesheetDay = z.infer<typeof timesheetDaySchema>;

/** Holidays count as worked: they fill the expected hours without any entry. */
export const hoursBalanceSchema = z.object({
  expected: z.number().int(),
  holidays: z.number().int(),
  recorded: z.number().int(),
  missing: z.number().int(),
  overtime: z.number().int(),
});
export type HoursBalance = z.infer<typeof hoursBalanceSchema>;

export const correctedCellSchema = recordedWorkSchema.extend({
  day: planDateSchema,
  isBillable: z.boolean(),
  minutesBefore: z.number().int(),
  minutesAfter: z.number().int(),
});
export type CorrectedCell = z.infer<typeof correctedCellSchema>;

export const correctionSchema = z.object({
  id: z.uuid(),
  status: z.enum(correctionStatuses),
  reason: z.string(),
  requestedAt: z.iso.datetime(),
  decidedAt: z.iso.datetime().nullable(),
  decidedBy: personReferenceSchema.nullable(),
  comment: z.string(),
  cells: z.array(correctedCellSchema),
});
export type Correction = z.infer<typeof correctionSchema>;

export const timesheetSchema = z.object({
  /** Nothing until the week holds time or was submitted. */
  id: z.uuid().nullable(),
  person: personReferenceSchema,
  weekStart: planDateSchema,
  status: z.enum(timesheetStatuses),
  version: z.number().int(),
  days: z.array(timesheetDaySchema),
  entries: z.array(timeEntrySchema),
  balance: hoursBalanceSchema,
  approver: personReferenceSchema.nullable(),
  submittedAt: z.iso.datetime().nullable(),
  decidedAt: z.iso.datetime().nullable(),
  decidedBy: personReferenceSchema.nullable(),
  /** Why the week was sent back. */
  comment: z.string(),
  corrections: z.array(correctionSchema),
  isBillableByDefault: z.boolean(),
});
export type Timesheet = z.infer<typeof timesheetSchema>;

export const timesheetQuerySchema = z.object({
  /** Any day of the week. Left out, it is the current week. */
  day: planDateSchema.optional(),
});
export const personTimesheetParamsSchema = z.object({ personId: z.uuid(), day: planDateSchema });

/** Sets the total of one row on one day, whatever entries it is made of. */
export const setCellSchema = workTargetSchema.extend({
  day: planDateSchema,
  isBillable: z.boolean(),
  minutes: cellMinutesSchema,
});
export type SetCell = z.infer<typeof setCellSchema>;

export const submitTimesheetSchema = z.object({
  weekStart: planDateSchema,
  version: z.number().int(),
});
export type SubmitTimesheet = z.infer<typeof submitTimesheetSchema>;

export const reasonSchema = z.string().trim().min(1).max(MAXIMUM_REASON_LENGTH);

export const requestCorrectionSchema = z.object({
  weekStart: planDateSchema,
  reason: reasonSchema,
  cells: z.array(setCellSchema).min(1).max(MAXIMUM_CORRECTED_CELLS),
});
export type RequestCorrection = z.infer<typeof requestCorrectionSchema>;
