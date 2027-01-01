/** What the address says about a report, and the full request it stands for. */
import {
  addDays,
  DAYS_PER_WEEK,
  MAXIMUM_REPORT_DAYS,
  type ReportGrouping,
  type ReportKind,
  type ReportQuery,
} from '@zensuite/contracts';
import { addMonths, daysBetween, startOfMonth } from '../../plan-dates.ts';

export type ReportSearch = {
  kind?: ReportKind | undefined;
  groupBy?: ReportGrouping | undefined;
  from?: string | undefined;
  to?: string | undefined;
  /** The id of a person, and their name to show while the report loads. */
  person?: string | undefined;
  personName?: string | undefined;
  project?: string | undefined;
  client?: string | undefined;
};

export type Period = { from: string; to: string };

/** Without dates, a report covers the current month until today. */
export function toReportQuery(search: ReportSearch, today: string): ReportQuery {
  const { kind = 'time', groupBy = 'person', person, project, client } = search;
  return {
    ...{ kind, groupBy },
    from: search.from ?? startOfMonth(today),
    to: search.to ?? today,
    ...(person && { personId: person }),
    ...(project && { projectKey: project }),
    ...(client && { client }),
  };
}

export const periodNames = ['this_week', 'last_week', 'this_month', 'last_month'] as const;
export type PeriodName = (typeof periodNames)[number];

export function periodsAt(today: string, weekStart: string): Record<PeriodName, Period> {
  const monthStart = startOfMonth(today);
  return {
    this_week: { from: weekStart, to: today },
    last_week: { from: addDays(weekStart, -DAYS_PER_WEEK), to: addDays(weekStart, -1) },
    this_month: { from: monthStart, to: today },
    last_month: { from: addMonths(today, -1), to: addDays(monthStart, -1) },
  };
}

export const isPossiblePeriod = ({ from, to }: Period) =>
  from <= to && daysBetween(from, to) < MAXIMUM_REPORT_DAYS;
