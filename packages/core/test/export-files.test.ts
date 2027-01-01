/** Tests the files of an export. */
import { describe, expect, it } from 'vitest';
import type { ReportTable } from '@zensuite/contracts';
import { exportTexts } from '../src/reports/files/export-texts.ts';
import { writeCsv } from '../src/reports/files/write-csv.ts';

describe('files', () => {
  it('cannot start a formula, and keep commas, quotes and letters of every kind', () => {
    const table: ReportTable = {
      columns: [
        { name: 'title', type: 'text' },
        { name: 'difference', type: 'duration' },
      ],
      rows: [
        ['=HYPERLINK("evil")', -90],
        ['Çlirim, "ë"', null],
      ],
      totals: [null, -90],
      rowCount: 2,
    };
    const lines = new TextDecoder().decode(writeCsv(table, 'sq')).trim().split('\r\n');
    expect(lines).toEqual([
      'Titulli,Diferenca',
      `"'=HYPERLINK(""evil"")",-1:30`,
      '"Çlirim, ""ë""",',
      'Gjithsej,-1:30',
    ]);
  });

  it('have words for everything in both languages', () => {
    expect(Object.keys(exportTexts.sq.columns)).toEqual(Object.keys(exportTexts.en.columns));
  });
});
