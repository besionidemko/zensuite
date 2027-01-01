/** Fixed sets of values and limits for time tracking. Free of Zod, like values.ts, for the web app. */
export const weekStarts = ['monday', 'saturday', 'sunday'] as const;
export type WeekStart = (typeof weekStarts)[number];

/** An approved week is locked. A rejected one can be changed and submitted again. */
export const timesheetStatuses = ['draft', 'submitted', 'approved', 'rejected'] as const;
export type TimesheetStatus = (typeof timesheetStatuses)[number];

export const correctionStatuses = ['pending', 'approved', 'rejected'] as const;
export type CorrectionStatus = (typeof correctionStatuses)[number];

/** - `time`: recorded time, grouped
 *  - `estimates`: what tasks were estimated at next to what they took
 *  - `hours`: what each person was expected to work next to what they recorded
 *  - `entries`: every single entry */
export const reportKinds = ['time', 'estimates', 'hours', 'entries'] as const;
export type ReportKind = (typeof reportKinds)[number];

export const reportGroupings = [
  'person',
  'project',
  'client',
  'task_type',
  'day',
  'week',
  'month',
] as const;
export type ReportGrouping = (typeof reportGroupings)[number];

export const exportFormats = ['xlsx', 'csv', 'pdf'] as const;
export type ExportFormat = (typeof exportFormats)[number];

export const exportStatuses = ['waiting', 'ready', 'failed'] as const;
export type ExportStatus = (typeof exportStatuses)[number];

export const MAXIMUM_MINUTES_PER_DAY = 24 * 60;
/** After this long, someone probably forgot to stop the timer. */
export const LONG_TIMER_MINUTES = 10 * 60;
export const DAYS_PER_WEEK = 7;
export const MAXIMUM_REPORT_DAYS = 366;
/** The screen shows this many rows. An export holds all of them. */
export const MAXIMUM_SHOWN_REPORT_ROWS = 500;
export const EXPORT_KEPT_DAYS = 7;
