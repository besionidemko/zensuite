/** Writes a report as CSV that spreadsheets open correctly and safely. */
import type { Locale, ReportTable } from '@zensuite/contracts';
import { exportTexts } from './export-texts.ts';
import { cellTexts, clockText } from './write-value.ts';

const BYTE_ORDER_MARK = '\uFEFF';
/** Text that starts like this would run as a formula when someone opens the file. */
const LOOKS_LIKE_FORMULA = /^[=+\-@\t\r]/;

function quoted(text: string) {
  const safe = LOOKS_LIKE_FORMULA.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function writeCsv(table: ReportTable, locale: Locale): Uint8Array {
  const { columns, rows, totals } = table;
  const texts = exportTexts[locale];
  const lines = [
    columns.map(({ name }) => quoted(texts.columns[name])),
    ...rows.map((row) =>
      cellTexts(table, row, locale).map((text, index) =>
        // Durations never come from people, and a negative one must stay a number.
        columns[index]?.type === 'duration' ? text : quoted(text),
      ),
    ),
    totals.map((total, index) => {
      if (index === 0) return quoted(texts.total);
      return total === null ? '' : clockText(total);
    }),
  ];
  const content = lines.map((line) => line.join(',')).join('\r\n');
  return new TextEncoder().encode(`${BYTE_ORDER_MARK}${content}\r\n`);
}
