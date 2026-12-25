/** Turns dates into positions on the timeline, as parts of its whole width. */
import type { TaskSummary } from '@zensuite/contracts';
import { addDays, addMonths, daysBetween, startOfWeek } from '../../../plan-dates.ts';

const DAYS_PER_WEEK = 7;
const PERCENT = 100;

export type TimelineScale = { from: string; to: string };

const dayCount = ({ from, to }: TimelineScale) => daysBetween(from, to) + 1;

/** Where a day starts, in percent. */
export function positionOf(day: string, scale: TimelineScale) {
  return (daysBetween(scale.from, day) / dayCount(scale)) * PERCENT;
}

/** The visible part of a task's days. A task with one date takes that day. */
export function barOf(task: Pick<TaskSummary, 'startDate' | 'dueDate'>, scale: TimelineScale) {
  const first = task.startDate ?? task.dueDate ?? scale.from;
  const last = task.dueDate ?? task.startDate ?? scale.to;
  // A due date before the start date is a mistake in the plan, not a reason to draw nothing.
  const [start, end] = first <= last ? [first, last] : [last, first];
  const visibleStart = start < scale.from ? scale.from : start;
  const visibleEnd = end > scale.to ? scale.to : end;
  const left = positionOf(visibleStart, scale);
  return { left, width: positionOf(addDays(visibleEnd, 1), scale) - left };
}

export function monthsIn({ from, to }: TimelineScale) {
  const months: string[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) months.push(month);
  return months;
}

export function mondaysIn({ from, to }: TimelineScale) {
  const mondays: string[] = [];
  const first = startOfWeek(from);
  let day = first < from ? addDays(first, DAYS_PER_WEEK) : first;
  for (; day <= to; day = addDays(day, DAYS_PER_WEEK)) mondays.push(day);
  return mondays;
}
