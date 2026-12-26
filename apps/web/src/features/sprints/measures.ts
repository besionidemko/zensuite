/** The three ways to measure the work in a sprint. */
import type { TFunction } from 'i18next';
import type { WorkAmount } from '@zensuite/contracts';
import { formatDuration } from '../tasks/detail/duration.ts';
import type { WorkMeasure } from '../tasks/views/view-search.ts';

/** In words, such as “12 points” or “6h 30m”. */
export function describeWork(amount: WorkAmount, measure: WorkMeasure, t: TFunction) {
  if (measure === 'minutes') return hoursText(amount.minutes);
  return t(`sprints.amount.${measure}`, { count: amount[measure] });
}

/** In words, such as “12 of 20 points”. */
export function describeShare(
  done: WorkAmount,
  whole: WorkAmount,
  measure: WorkMeasure,
  t: TFunction,
) {
  if (measure === 'minutes') {
    const [planned, available] = [hoursText(done.minutes), hoursText(whole.minutes)];
    return t('sprints.plannedOf', { planned, available });
  }
  return t(`sprints.share.${measure}`, { done: done[measure], count: whole[measure] });
}

export const hoursText = (minutes: number) => formatDuration(minutes) || '0h';

export const percentOf = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.round((part / whole) * 100);
