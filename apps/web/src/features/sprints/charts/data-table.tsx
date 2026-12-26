/** The numbers behind a chart, for reading exact values or listening to them. */
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { iconSize } from '@zensuite/ui';

type DataTableProps = {
  label: string;
  headers: readonly string[];
  /** The first value of each row names it. */
  rows: readonly (readonly string[])[];
};

export function DataTable({ label, headers, rows }: DataTableProps) {
  const { t } = useTranslation();
  return (
    <details className="group">
      <summary className="flex h-8 w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          size={iconSize.small}
          className="transition-transform group-open:rotate-90"
        />
        {t('sprints.showTable')}
      </summary>
      <table aria-label={label} className="w-full max-w-2xl text-sm tabular-nums">
        <thead>
          <tr className="border-b border-line text-ink-muted">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="py-1.5 pr-3 text-right font-medium first:text-left"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values], row) => (
            <tr key={row} className="border-b border-line">
              <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                {name}
              </th>
              {values.map((value, column) => (
                <td key={headers[column + 1]} className="py-1.5 pr-3 text-right">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
