/** Turns the recorded days of a sprint into the points of its burndown and burnup. */
import { daysFrom, isWorkday, type SprintProgress } from '@zensuite/contracts';
import type { WorkMeasure } from '../../tasks/views/view-search.ts';

export type BurnRow = {
  /** Nothing marks the moment the sprint started. Days show how they ended. */
  day: string | null;
  scope?: number;
  done?: number;
  remaining?: number;
  /** What would remain if the committed work went down evenly on every workday. */
  ideal: number;
};

export function burnRowsOf(progress: SprintProgress, measure: WorkMeasure): BurnRow[] {
  const { startDate, endDate, committed, days } = progress;
  const start = committed[measure];
  const lastDay = days.at(-1)?.day ?? endDate;
  const planned = daysFrom(startDate, endDate);
  const workdays = planned.filter(isWorkday);
  const workingDays = workdays.length > 0 ? workdays : planned;
  const recorded = new Map(days.map((day) => [day.day, day]));

  const rows = daysFrom(startDate, lastDay > endDate ? lastDay : endDate).map((day): BurnRow => {
    const passed = workingDays.filter((workday) => workday <= day).length;
    const ideal = (start * (workingDays.length - passed)) / workingDays.length;
    const state = recorded.get(day);
    // A day nobody recorded stays empty instead of being guessed.
    if (!state) return { day, ideal };
    const [scope, done] = [state.scope[measure], state.done[measure]];
    return { day, ideal, scope, done, remaining: scope - done };
  });
  return [{ day: null, scope: start, done: 0, remaining: start, ideal: start }, ...rows];
}

export const VELOCITY_SPRINTS = 3;

/** The average of the latest sprints, newest first. Older ones say little about the team today. */
export function averageVelocity(completed: readonly number[]) {
  const latest = completed.slice(0, VELOCITY_SPRINTS);
  if (latest.length === 0) return undefined;
  return Math.round(latest.reduce((sum, value) => sum + value, 0) / latest.length);
}
