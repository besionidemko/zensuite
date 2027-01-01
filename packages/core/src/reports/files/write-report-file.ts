/** Writes a report in the format someone chose. */
import type { ExportFormat, Locale, ReportQuery, ReportTable } from '@zensuite/contracts';
import { exportTexts } from './export-texts.ts';
import { writeCsv } from './write-csv.ts';
import { writePdf } from './write-pdf.ts';
import { writeXlsx } from './write-xlsx.ts';

export const contentTypeOf: Record<ExportFormat, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
  pdf: 'application/pdf',
};

export const fileNameOf = ({ kind, from, to }: ReportQuery, format: ExportFormat) =>
  `zensuite-${kind}-${from}-${to}.${format}`;

type FileOptions = { report: ReportQuery; format: ExportFormat; locale: Locale };

export async function writeReportFile(
  table: ReportTable,
  { report, format, locale }: FileOptions,
): Promise<Uint8Array> {
  const title = exportTexts[locale].titles[report.kind];
  switch (format) {
    case 'csv':
      return writeCsv(table, locale);
    case 'xlsx':
      return writeXlsx(table, title, locale);
    case 'pdf':
      return writePdf(table, { title, period: `${report.from} – ${report.to}` }, locale);
  }
}
