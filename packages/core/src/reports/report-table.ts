/** The shape every report has, and the one place where its totals are added up. */
import type { ReportCell, ReportColumn, ReportTable } from '@zensuite/contracts';

export type ReportRow = ReportCell[];

/** Only durations add up to something that makes sense. */
function totalOf(rows: readonly ReportRow[], { type }: ReportColumn, index: number) {
  if (type !== 'duration') return null;
  return rows.reduce((sum, row) => sum + Number(row[index] ?? 0), 0);
}

/** Totals always cover every row, also those that are not shown. */
export function toReportTable(
  columns: ReportColumn[],
  rows: ReportRow[],
  shownRows = rows.length,
): ReportTable {
  return {
    columns,
    rows: rows.slice(0, shownRows),
    totals: columns.map((column, index) => totalOf(rows, column, index)),
    rowCount: rows.length,
  };
}
