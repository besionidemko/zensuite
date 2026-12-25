/** Puts one entry of a task's history into words. */
import type { TFunction } from 'i18next';
import {
  taskPriorities,
  taskTypes,
  type ActivityEntry,
  type ActivityField,
} from '@zensuite/contracts';
import { oneOf } from '../../../one-of.ts';
import type { createFormatters } from '../../../i18n/create-formatters.ts';
import { formatDuration } from './duration.ts';

type Formatters = ReturnType<typeof createFormatters>;

/** The history keeps names as they were; only fixed values still need to be translated. */
function readableValue(field: ActivityField, value: string, t: TFunction, format: Formatters) {
  if (field === 'priority') {
    const priority = oneOf(taskPriorities, value);
    return priority ? t(`tasks.priorities.${priority}`) : value;
  }
  if (field === 'type') {
    const type = oneOf(taskTypes, value);
    return type ? t(`tasks.types.${type}`) : value;
  }
  if (field === 'start_date' || field === 'due_date') return format.day(value);
  return field === 'estimate' ? formatDuration(Number(value)) : value;
}

export function describeActivity(entry: ActivityEntry, t: TFunction, format: Formatters) {
  const { field, before, after } = entry;
  if (field === 'created' || field === 'deleted' || field === 'restored') {
    return t(`activity.${field}`);
  }
  const name = t(`activity.fields.${field}`);
  const read = (value: string) => readableValue(field, value, t, format);
  if (before !== null && after !== null) {
    return t('activity.changed', { field: name, before: read(before), after: read(after) });
  }
  if (after !== null) return t('activity.set', { field: name, after: read(after) });
  if (before !== null) return t('activity.removed', { field: name, before: read(before) });
  return t('activity.edited', { field: name });
}
