/** Writes one value of a report the way its column asks for. */
import type { TFunction } from 'i18next';
import {
  formatDuration,
  taskTypes,
  type ReportCell,
  type ReportValueType,
} from '@zensuite/contracts';
import type { createFormatters } from '../../i18n/create-formatters.ts';
import { oneOf } from '../../one-of.ts';

type Formatters = ReturnType<typeof createFormatters>;

export function writeValue(
  value: ReportCell,
  type: ReportValueType,
  t: TFunction,
  format: Formatters,
): string {
  if (value === null) return type === 'duration' ? '' : t('reports.none');
  if (typeof value === 'number') return formatDuration(value);
  if (typeof value === 'boolean') return t(value ? 'reports.yes' : 'reports.no');
  if (type === 'day') return format.day(value);
  if (type === 'month') return format.month(value);
  const taskType = type === 'task_type' ? oneOf(taskTypes, value) : undefined;
  return taskType ? t(`tasks.types.${taskType}`) : value;
}
