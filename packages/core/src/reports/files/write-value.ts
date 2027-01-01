/** Turns a value of a report into text for a file. */
import type {
  Locale,
  ReportCell,
  ReportTable,
  ReportValueType,
  TaskType,
} from '@zensuite/contracts';
import { exportTexts } from './export-texts.ts';

const MINUTES_PER_HOUR = 60;

/** Exact to the minute, and read as a duration by spreadsheets. */
export function clockText(minutes: number) {
  const absolute = Math.abs(minutes);
  const hours = String(Math.floor(absolute / MINUTES_PER_HOUR));
  const rest = String(absolute % MINUTES_PER_HOUR).padStart(2, '0');
  return `${minutes < 0 ? '-' : ''}${hours}:${rest}`;
}

/** An empty value stays empty, except in the first column, which names the row. */
export function cellTexts({ columns }: ReportTable, row: readonly ReportCell[], locale: Locale) {
  return columns.map(({ type }, index) => {
    const value = row[index] ?? null;
    return value === null && index === 0
      ? exportTexts[locale].none
      : valueText(value, type, locale);
  });
}

function valueText(value: ReportCell, type: ReportValueType, locale: Locale): string {
  const texts = exportTexts[locale];
  if (value === null) return '';
  switch (type) {
    case 'duration':
      return clockText(Number(value));
    case 'yes_no':
      return value === true ? texts.yes : texts.no;
    case 'task_type':
      return texts.taskTypes[value as TaskType];
    case 'month':
      return String(value).slice(0, 'yyyy-mm'.length);
    case 'text':
    case 'day':
      return String(value);
  }
}
