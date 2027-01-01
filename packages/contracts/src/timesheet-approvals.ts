/** Weeks and corrections that wait for an approver, and the decisions about them. */
import * as z from 'zod';
import { personReferenceSchema, planDateSchema } from './shared-fields.ts';
import { correctionSchema, hoursBalanceSchema, reasonSchema } from './timesheets.ts';

const MAXIMUM_BULK_APPROVALS = 200;

export const waitingTimesheetSchema = z.object({
  id: z.uuid(),
  version: z.number().int(),
  person: personReferenceSchema,
  weekStart: planDateSchema,
  submittedAt: z.iso.datetime(),
  balance: hoursBalanceSchema,
});
export type WaitingTimesheet = z.infer<typeof waitingTimesheetSchema>;

export const waitingCorrectionSchema = correctionSchema.extend({
  person: personReferenceSchema,
  weekStart: planDateSchema,
});
export type WaitingCorrection = z.infer<typeof waitingCorrectionSchema>;

export const approvalsSchema = z.object({
  /** Weeks with missing hours or overtime come first. */
  timesheets: z.array(waitingTimesheetSchema),
  corrections: z.array(waitingCorrectionSchema),
});
export type Approvals = z.infer<typeof approvalsSchema>;

export const timesheetParamsSchema = z.object({ timesheetId: z.uuid() });
export const correctionParamsSchema = z.object({ correctionId: z.uuid() });

export const approveTimesheetsSchema = z.object({
  timesheets: z
    .array(z.object({ id: z.uuid(), version: z.number().int() }))
    .min(1)
    .max(MAXIMUM_BULK_APPROVALS),
});
export type ApproveTimesheets = z.infer<typeof approveTimesheetsSchema>;

export const approvedTimesheetsSchema = z.object({
  approvedIds: z.array(z.uuid()),
  /** Decided or changed by someone else in the meantime. */
  skippedIds: z.array(z.uuid()),
});
export type ApprovedTimesheets = z.infer<typeof approvedTimesheetsSchema>;

export const rejectTimesheetSchema = z.object({
  version: z.number().int(),
  comment: reasonSchema,
});
export type RejectTimesheet = z.infer<typeof rejectTimesheetSchema>;

export const decideCorrectionSchema = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('approve') }),
  z.object({ decision: z.literal('reject'), comment: reasonSchema }),
]);
export type DecideCorrection = z.infer<typeof decideCorrectionSchema>;
