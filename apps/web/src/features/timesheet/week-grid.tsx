/** A week as a table: tasks and projects down, days across. Phones show one day at a time. */
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration, type TimesheetDay } from '@zensuite/contracts';
import { Badge, IconButton, iconSize, SegmentedControl } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { WorkLabel } from '../time/work-label.tsx';
import { nameOfWork } from '../time/work.ts';
import { WeekCell } from './week-cell.tsx';
import { dayToShow, totalOfDay, totalOfRow, type CellChange, type WeekRow } from './week-rows.ts';

type WeekGridProps = {
  days: readonly TimesheetDay[];
  rows: readonly WeekRow[];
  /** Left out when the week can only be read. */
  editing?: {
    onChange: (change: CellChange) => void;
    onRemove: (row: WeekRow) => void;
  };
};
type RowProps = Pick<WeekGridProps, 'days' | 'editing'> & {
  row: WeekRow;
  index: number;
  shownDay: string;
};

const inWords = (minutes: number) => (minutes === 0 ? '' : formatDuration(minutes));

/** Phones have room for one day beside the names. */
const dayClasses = ({ day, holiday }: TimesheetDay, shownDay: string) =>
  clsx('px-0.5 text-right', day !== shownDay && 'max-md:hidden', holiday && 'bg-surface-hover');

function DayHeaders({ days, shownDay }: { days: readonly TimesheetDay[]; shownDay: string }) {
  const format = useFormatters();
  const today = format.today();
  return days.map((each) => (
    <th
      key={each.day}
      scope="col"
      className={clsx('w-19 py-1.5 align-top font-medium', dayClasses(each, shownDay))}
      {...(each.day === today && { 'aria-current': 'date' as const })}
    >
      <span className={clsx('flex flex-col px-1.5', each.day === today && 'text-accent-ink')}>
        <span>{format.weekday(each.day)}</span>
        <span className="font-normal">{format.shortDay(each.day)}</span>
        {each.holiday && (
          <span className="max-w-16 self-end text-xs font-normal wrap-break-word">
            {each.holiday}
          </span>
        )}
      </span>
    </th>
  ));
}

function GridRow({ row, index, days, shownDay, editing }: RowProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const today = format.today();
  const work = nameOfWork(row);
  return (
    <tr className="border-b border-line">
      <th scope="row" className="py-1.5 pr-3 text-left font-normal">
        <span className="flex items-start justify-between gap-2 max-md:flex-wrap">
          <WorkLabel work={row} isTwoLines />
          {!row.isBillable && <Badge>{t('time.notBillable')}</Badge>}
        </span>
      </th>
      {days.map((each, column) => {
        const minutes = row.minutes.get(each.day) ?? 0;
        return (
          <td key={each.day} className={dayClasses(each, shownDay)}>
            {editing ? (
              <WeekCell
                label={t('timesheet.cell', { work, day: format.longDay(each.day) })}
                minutes={minutes}
                row={index}
                column={column}
                isDisabled={each.day > today}
                onChange={(next) => editing.onChange({ row, day: each.day, minutes: next })}
              />
            ) : (
              <span className="px-1.5">{inWords(minutes)}</span>
            )}
          </td>
        );
      })}
      <td className="px-2 text-right font-medium whitespace-nowrap">
        {formatDuration(totalOfRow(row))}
      </td>
      {editing && (
        <td className="w-9">
          {totalOfRow(row) === 0 && (
            <IconButton
              label={t('timesheet.removeRow', { work })}
              icon={<X aria-hidden size={iconSize.small} />}
              onClick={() => editing.onRemove(row)}
            />
          )}
        </td>
      )}
    </tr>
  );
}

type TotalsProps = Pick<WeekGridProps, 'days' | 'rows'> & { shownDay: string; hasActions: boolean };

function Totals({ days, rows, shownDay, hasActions }: TotalsProps) {
  const { t } = useTranslation();
  const lines = [
    {
      name: t('time.total'),
      of: ({ day }: TimesheetDay) => totalOfDay(rows, day),
      classes: 'font-semibold',
    },
    {
      name: t('time.expected'),
      of: ({ expectedMinutes }: TimesheetDay) => expectedMinutes,
      classes: 'text-ink-muted',
    },
  ];
  return (
    <tfoot>
      {lines.map(({ name, of, classes }) => (
        <tr key={name} className={classes}>
          <th scope="row" className="py-1.5 pr-3 text-left [font-weight:inherit]">
            {name}
          </th>
          {days.map((each) => (
            <td key={each.day} className={dayClasses(each, shownDay)}>
              <span className="px-1.5">{inWords(of(each))}</span>
            </td>
          ))}
          <td className="px-2 text-right whitespace-nowrap">
            {formatDuration(days.reduce((sum, each) => sum + of(each), 0))}
          </td>
          {hasActions && <td />}
        </tr>
      ))}
    </tfoot>
  );
}

export function WeekGrid({ days, rows, editing }: WeekGridProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const [shownDay, setShownDay] = useState(() => dayToShow(days, format.today()));
  return (
    <div className="flex flex-col gap-3">
      <div className="md:hidden">
        <SegmentedControl
          label={t('timesheet.days')}
          value={shownDay}
          options={days.map(({ day }) => ({ value: day, label: format.weekday(day) }))}
          onValueChange={setShownDay}
        />
      </div>
      <div className="overflow-x-auto">
        <table
          aria-label={t('timesheet.grid')}
          className="w-full tabular-nums md:min-w-4xl md:pointer-coarse:min-w-5xl"
        >
          <thead>
            <tr className="border-b border-line text-sm text-ink-muted">
              <th scope="col" className="py-1.5 pr-3 text-left align-top font-medium">
                {t('time.work')}
              </th>
              <DayHeaders days={days} shownDay={shownDay} />
              <th scope="col" className="w-24 px-2 py-1.5 text-right align-top font-medium">
                {t('time.total')}
              </th>
              {editing && <td />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <GridRow
                key={row.key}
                {...{ row, index, days, shownDay }}
                {...(editing && { editing })}
              />
            ))}
          </tbody>
          <Totals {...{ days, rows, shownDay }} hasActions={editing !== undefined} />
        </table>
      </div>
    </div>
  );
}
