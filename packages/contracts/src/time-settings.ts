/** Company rules for time: the week, working hours, holidays and who approves as a last resort. */
import * as z from 'zod';
import { pageOf } from './pagination.ts';
import { personReferenceSchema, planDateSchema, shortNameSchema } from './shared-fields.ts';
import { DAYS_PER_WEEK, MAXIMUM_MINUTES_PER_DAY, weekStarts } from './time-values.ts';

const MAXIMUM_HOLIDAYS = 500;

/** From Monday to Sunday, whatever day the company's week starts on. */
export const minutesByWeekdaySchema = z
  .array(z.number().int().min(0).max(MAXIMUM_MINUTES_PER_DAY))
  .length(DAYS_PER_WEEK);

const settingsShape = {
  weekStartsOn: z.enum(weekStarts),
  minutesByWeekday: minutesByWeekdaySchema,
  /** Minutes in one week. Everything above counts as overtime. */
  overtimeAfterMinutes: z
    .number()
    .int()
    .min(0)
    .max(DAYS_PER_WEEK * MAXIMUM_MINUTES_PER_DAY),
  isBillableByDefault: z.boolean(),
  /** How many days after its last day a week must be submitted. */
  submissionDueDays: z.number().int().min(0).max(DAYS_PER_WEEK),
  holidayCalendarId: z.uuid().nullable(),
  version: z.number().int(),
};

export const timeSettingsSchema = z.object({
  ...settingsShape,
  /** Approves for people without a manager. Nobody when that person left or lost the role. */
  fallbackApprover: personReferenceSchema.nullable(),
  /** Weeks that hold time cannot be cut differently afterwards. */
  canChangeWeekStart: z.boolean(),
});
export type TimeSettings = z.infer<typeof timeSettingsSchema>;

export const saveTimeSettingsSchema = z.object({
  ...settingsShape,
  fallbackApproverId: z.uuid().nullable(),
});
export type SaveTimeSettings = z.infer<typeof saveTimeSettingsSchema>;

export const holidaySchema = z.object({ day: planDateSchema, name: shortNameSchema });
export type Holiday = z.infer<typeof holidaySchema>;

export const saveHolidayCalendarSchema = z.object({
  name: shortNameSchema,
  holidays: z
    .array(holidaySchema)
    .max(MAXIMUM_HOLIDAYS)
    .refine(
      (holidays) => new Set(holidays.map(({ day }) => day)).size === holidays.length,
      'Each day can be a holiday only once.',
    ),
});
export type SaveHolidayCalendar = z.infer<typeof saveHolidayCalendarSchema>;

export const holidayCalendarSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  holidays: z.array(z.object({ day: planDateSchema, name: z.string() })),
  version: z.number().int(),
});
export type HolidayCalendar = z.infer<typeof holidayCalendarSchema>;

export const holidayCalendarsSchema = z.object({ items: z.array(holidayCalendarSchema) });
export const updateHolidayCalendarSchema = saveHolidayCalendarSchema.extend({
  version: z.number().int(),
});
export type UpdateHolidayCalendar = z.infer<typeof updateHolidayCalendarSchema>;
export const holidayCalendarParamsSchema = z.object({ calendarId: z.uuid() });

/** Nothing means that the company's rule applies. */
export const workScheduleSchema = z.object({
  minutesByWeekday: minutesByWeekdaySchema.nullable(),
  holidayCalendarId: z.uuid().nullable(),
});
export type WorkSchedule = z.infer<typeof workScheduleSchema>;

export const personScheduleSchema = workScheduleSchema.extend({
  id: z.uuid(),
  fullName: z.string(),
  email: z.string(),
});
export type PersonSchedule = z.infer<typeof personScheduleSchema>;

export const personSchedulesPageSchema = pageOf(personScheduleSchema);
export const scheduleParamsSchema = z.object({ personId: z.uuid() });
