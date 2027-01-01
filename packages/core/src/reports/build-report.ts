/** Builds any report, for the screen and for exports alike. */
import type { ReportKind, ReportQuery, ReportTable } from '@zensuite/contracts';
import type { ActorContext } from '../context.ts';
import { buildEntriesReport } from './entries-report.ts';
import { buildEstimatesReport } from './estimates-report.ts';
import { buildHoursReport } from './hours-report.ts';
import { buildTimeReport } from './time-report.ts';

type ReportBuilder = (
  context: ActorContext,
  query: ReportQuery,
  shownRows?: number,
) => Promise<ReportTable>;

const builders: Record<ReportKind, ReportBuilder> = {
  time: buildTimeReport,
  estimates: buildEstimatesReport,
  hours: buildHoursReport,
  entries: buildEntriesReport,
};

/** The totals cover the whole report, even when fewer rows are asked for. */
export const buildReport: ReportBuilder = (context, query, shownRows) =>
  builders[query.kind](context, query, shownRows);
