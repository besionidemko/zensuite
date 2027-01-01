/** Time reports. Screen and exports show the same table, so their totals cannot differ. */
import * as z from 'zod';
import { projectKeySchema } from './projects.ts';
import { planDateSchema } from './shared-fields.ts';
import {
  exportFormats,
  exportStatuses,
  MAXIMUM_REPORT_DAYS,
  reportGroupings,
  reportKinds,
} from './time-values.ts';
import { daysFrom } from './work-days.ts';

const reportQueryShape = z.object({
  kind: z.enum(reportKinds),
  from: planDateSchema,
  to: planDateSchema,
  /** Used by the report about recorded time only. */
  groupBy: z.enum(reportGroupings).default('person'),
  personId: z.uuid().optional(),
  projectKey: projectKeySchema.optional(),
  client: z.string().trim().min(1).max(100).optional(),
});

const hasSensiblePeriod = ({ from, to }: { from: string; to: string }) =>
  from <= to && daysFrom(from, to).length <= MAXIMUM_REPORT_DAYS;

export const reportQuerySchema = reportQueryShape.refine(
  hasSensiblePeriod,
  'A report covers at most one year, and ends on or after its start.',
);
export type ReportQuery = z.infer<typeof reportQuerySchema>;

export const reportColumnNames = [
  ...reportGroupings,
  'task',
  'title',
  'note',
  'recorded',
  'billable',
  'non_billable',
  'is_billable',
  'estimate',
  'difference',
  'expected',
  'holidays',
  'missing',
  'overtime',
] as const;
export type ReportColumnName = (typeof reportColumnNames)[number];

/** Decides how a value is written. Durations are minutes. */
export const reportValueTypes = [
  'text',
  'duration',
  'day',
  'month',
  'task_type',
  'yes_no',
] as const;
export type ReportValueType = (typeof reportValueTypes)[number];

export const reportColumnSchema = z.object({
  name: z.enum(reportColumnNames),
  type: z.enum(reportValueTypes),
});
export type ReportColumn = z.infer<typeof reportColumnSchema>;

const reportCellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type ReportCell = z.infer<typeof reportCellSchema>;

export const reportTableSchema = z.object({
  columns: z.array(reportColumnSchema),
  rows: z.array(z.array(reportCellSchema)),
  /** One for each column. Columns that cannot be added up have none. */
  totals: z.array(z.number().nullable()),
  /** Every row of the report, also those left out here. */
  rowCount: z.number().int(),
});
export type ReportTable = z.infer<typeof reportTableSchema>;

export const createExportSchema = z
  .object({ format: z.enum(exportFormats), report: reportQuerySchema })
  .strict();
export type CreateExport = z.input<typeof createExportSchema>;

export const reportExportSchema = z.object({
  id: z.uuid(),
  format: z.enum(exportFormats),
  report: reportQuerySchema,
  status: z.enum(exportStatuses),
  createdAt: z.iso.datetime(),
});
export type ReportExport = z.infer<typeof reportExportSchema>;

export const reportExportsSchema = z.object({ items: z.array(reportExportSchema) });
export const exportParamsSchema = z.object({ exportId: z.uuid() });
