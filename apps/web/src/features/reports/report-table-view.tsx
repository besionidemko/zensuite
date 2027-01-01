/** A report as a table, with its totals. */
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { ReportColumn, ReportTable } from '@zensuite/contracts';
import { Notice } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { writeValue } from './report-value.ts';

const cellClasses = ({ type }: ReportColumn) =>
  clsx(
    'px-3 py-2',
    type === 'duration'
      ? 'text-right whitespace-nowrap tabular-nums'
      : 'max-w-72 min-w-32 break-words',
    (type === 'day' || type === 'month') && 'whitespace-nowrap',
  );

export function ReportTableView({ label, report }: { label: string; report: ReportTable }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { columns, rows, totals, rowCount } = report;
  return (
    <div className="flex flex-col gap-3">
      {rows.length < rowCount && (
        <Notice>
          {t('reports.truncated', {
            shown: format.number(rows.length),
            count: rowCount,
          })}
        </Notice>
      )}
      <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
        <table aria-label={label} className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-sm text-ink-muted">
              {columns.map((column) => (
                <th
                  key={column.name}
                  scope="col"
                  className={clsx('font-medium', cellClasses(column))}
                >
                  {t(`reports.columns.${column.name}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b border-line align-top">
                {columns.map((column, position) => (
                  <td key={column.name} className={cellClasses(column)}>
                    {writeValue(row[position] ?? null, column.type, t, format)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              {columns.map((column, position) =>
                position === 0 ? (
                  <th key={column.name} scope="row" className={cellClasses(column)}>
                    {t('time.total')}
                  </th>
                ) : (
                  <td key={column.name} className={cellClasses(column)}>
                    {column.type === 'duration' &&
                      writeValue(totals[position] ?? null, column.type, t, format)}
                  </td>
                ),
              )}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
