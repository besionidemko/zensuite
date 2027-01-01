/**
 * Writes a report as an Excel workbook. The format is a zip of small XML files, and
 * one plain sheet needs so few of them that a spreadsheet library is not worth its size.
 */
import { strToU8, zipSync } from 'fflate';
import type { Locale, ReportTable } from '@zensuite/contracts';
import { exportTexts } from './export-texts.ts';
import { cellTexts } from './write-value.ts';

const MINUTES_PER_HOUR = 60;
const DAY = 24 * 60 * 60 * 1000;
/** Excel counts days from here. */
const FIRST_DAY = Date.UTC(1899, 11, 30);
const TEXT_WIDTH = 32;
const NUMBER_WIDTH = 14;

/** Positions in the list of cell formats in `styles` below. */
const formats = { plain: 0, bold: 1, hours: 2, boldHours: 3, day: 4 };

const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const DOCUMENT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const CONTENT = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const contentTypes = `${HEADER}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CONTENT}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CONTENT}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${CONTENT}.styles+xml"/></Types>`;
const packageRelations = `${HEADER}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${DOCUMENT}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
const workbookRelations = `${HEADER}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${DOCUMENT}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${DOCUMENT}/styles" Target="styles.xml"/></Relationships>`;
const styles = `${HEADER}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" applyNumberFormat="1" applyFont="1"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`;

/** Characters XML cannot hold are left out, because one of them would break the whole file. */
const escaped = (text: string) =>
  text
    // eslint-disable-next-line no-control-regex -- exactly these characters are not allowed
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const textCell = (text: string, format = formats.plain) =>
  `<c t="inlineStr" s="${String(format)}"><is><t xml:space="preserve">${escaped(text)}</t></is></c>`;
const numberCell = (value: number, format: number) =>
  `<c s="${String(format)}"><v>${String(value)}</v></c>`;
/** Hours as a decimal number, because Excel cannot show a negative time. */
const hoursCell = (minutes: number, format = formats.hours) =>
  numberCell(minutes / MINUTES_PER_HOUR, format);
const dayCell = (day: string) => numberCell((Date.parse(day) - FIRST_DAY) / DAY, formats.day);
const row = (cells: string[]) => `<row>${cells.join('')}</row>`;

function sheetOf(table: ReportTable, locale: Locale) {
  const { columns, rows, totals } = table;
  const texts = exportTexts[locale];
  const widths = columns.map(({ type }, index) => {
    const position = String(index + 1);
    const width = String(type === 'text' ? TEXT_WIDTH : NUMBER_WIDTH);
    return `<col min="${position}" max="${position}" width="${width}" customWidth="1"/>`;
  });
  const header = columns.map(({ name }) => textCell(texts.columns[name], formats.bold));
  const body = rows.map((values) => {
    const written = cellTexts(table, values, locale);
    return row(
      columns.map(({ type }, index) => {
        const value = values[index];
        if (type === 'duration') return typeof value === 'number' ? hoursCell(value) : '<c/>';
        if (type === 'day' && typeof value === 'string') return dayCell(value);
        return textCell(written[index] ?? '');
      }),
    );
  });
  const footer = totals.map((total, index) => {
    if (index === 0) return textCell(texts.total, formats.bold);
    return total === null ? '<c/>' : hoursCell(total, formats.boldHours);
  });
  return `${HEADER}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.join('')}</cols><sheetData>${row(header)}${body.join('')}${row(footer)}</sheetData></worksheet>`;
}

export function writeXlsx(table: ReportTable, title: string, locale: Locale): Uint8Array {
  const workbook = `${HEADER}<workbook xmlns="${MAIN}" xmlns:r="${DOCUMENT}"><sheets><sheet name="${escaped(title)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const files = {
    '[Content_Types].xml': contentTypes,
    '_rels/.rels': packageRelations,
    'xl/workbook.xml': workbook,
    'xl/_rels/workbook.xml.rels': workbookRelations,
    'xl/styles.xml': styles,
    'xl/worksheets/sheet1.xml': sheetOf(table, locale),
  };
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
  );
}
