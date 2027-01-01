/** Writes a report as a PDF for printing, with the header repeated on every page. */
import { readFile } from 'node:fs/promises';
import PDFDocument from 'pdfkit';
import type { Locale, ReportTable } from '@zensuite/contracts';
import { exportTexts } from './export-texts.ts';
import { cellTexts, clockText } from './write-value.ts';

/**
 * The fonts every PDF reader has lack letters that names of people need. The build
 * copies this file next to the bundled program, so the address is right there as well.
 */
const fontAddress = new URL('./fonts/inter-regular.ttf', import.meta.url);

const MARGIN = 40;
const ROW_HEIGHT = 18;
const CELL_GAP = 8;
const FONT_SIZE = 8.5;
const TITLE_SIZE = 16;
const TITLE_HEIGHT = 56;
/** Text columns share what the narrow ones leave. */
const NARROW_WIDTH = 70;
const colors = { ink: '#1f2933', muted: '#5b6770', line: '#d5dbdf' };

type Line = { texts: string[]; color: string };

/** Characters after the visible part would only make the file larger and slower to write. */
const MAXIMUM_CHARACTERS = 200;

function writeLine(document: PDFKit.PDFDocument, table: ReportTable, y: number, line: Line) {
  const { columns } = table;
  const isNarrow = columns.map(({ type }) => type !== 'text');
  const narrowCount = isNarrow.filter(Boolean).length;
  const available = document.page.width - 2 * MARGIN;
  const textWidth =
    (available - narrowCount * NARROW_WIDTH) / Math.max(1, columns.length - narrowCount);
  let x = MARGIN;
  document.fillColor(line.color);
  line.texts.forEach((text, index) => {
    const width = isNarrow[index] ? NARROW_WIDTH : textWidth;
    const align = columns[index]?.type === 'duration' ? 'right' : 'left';
    const oneLine = text.slice(0, MAXIMUM_CHARACTERS).replaceAll(/\s+/g, ' ');
    const options = {
      width: width - CELL_GAP,
      height: ROW_HEIGHT - 4,
      align,
      ellipsis: true,
    } as const;
    document.text(oneLine, x, y + 4, options);
    x += width;
  });
  document
    .moveTo(MARGIN, y + ROW_HEIGHT)
    .lineTo(document.page.width - MARGIN, y + ROW_HEIGHT)
    .strokeColor(colors.line)
    .lineWidth(0.5)
    .stroke();
}

function writePageNumbers(document: PDFKit.PDFDocument, locale: Locale) {
  const { count } = document.bufferedPageRange();
  for (let page = 0; page < count; page += 1) {
    document.switchToPage(page);
    // Text below the margin would start a new page.
    document.page.margins.bottom = 0;
    document
      .fillColor(colors.muted)
      .text(
        exportTexts[locale].page(page + 1, count),
        MARGIN,
        document.page.height - MARGIN / 1.5,
        {
          width: document.page.width - 2 * MARGIN,
          align: 'right',
          lineBreak: false,
        },
      );
  }
}

type Headings = { title: string; period: string };

function writeTable(document: PDFKit.PDFDocument, table: ReportTable, locale: Locale) {
  const texts = exportTexts[locale];
  const header = {
    texts: table.columns.map(({ name }) => texts.columns[name]),
    color: colors.muted,
  };
  const footer = table.totals.map((total, index) => {
    if (index === 0) return texts.total;
    return total === null ? '' : clockText(total);
  });
  const rows = [...table.rows.map((row) => cellTexts(table, row, locale)), footer];
  const lastStart = document.page.height - MARGIN - ROW_HEIGHT;

  let y = MARGIN + TITLE_HEIGHT;
  writeLine(document, table, y, header);
  for (const row of rows) {
    y += ROW_HEIGHT;
    if (y > lastStart) {
      document.addPage();
      writeLine(document, table, MARGIN, header);
      y = MARGIN + ROW_HEIGHT;
    }
    writeLine(document, table, y, { texts: row, color: colors.ink });
  }
}

export async function writePdf(
  table: ReportTable,
  { title, period }: Headings,
  locale: Locale,
): Promise<Uint8Array> {
  const font = await readFile(fontAddress);
  const document = new PDFDocument({
    ...{ size: 'A4', layout: 'landscape', margin: MARGIN, bufferPages: true },
    // Without this the library looks for a font file that the bundled program does not have.
    font: font as unknown as string,
    info: { Title: title },
  });
  const chunks: Buffer[] = [];
  document.on('data', (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<void>((resolve, reject) => {
    document.on('end', resolve);
    document.on('error', reject);
  });
  document.fontSize(TITLE_SIZE).fillColor(colors.ink).text(title, MARGIN, MARGIN);
  document.fontSize(FONT_SIZE).fillColor(colors.muted).text(period);
  writeTable(document, table, locale);
  writePageNumbers(document, locale);
  document.end();
  await finished;
  return Buffer.concat(chunks);
}
