/** Splits a stretch of time at every midnight, so each calendar day gets its own minutes. */
import { dayIn } from '@zensuite/contracts';

const MINUTE = 60 * 1000;
/** Longer than any day, also the one on which the clocks go back. */
const PAST_NEXT_MIDNIGHT = 27 * 60 * MINUTE;

export type DayPart = { day: string; startedAt: Date; endedAt: Date; minutes: number };

/**
 * Searches for the moment the date changes instead of adding 24 hours, because
 * a day with a clock change is shorter or longer than that.
 */
function endOfDay(from: number, timeZone: string) {
  const day = dayIn(timeZone, new Date(from));
  let inside = from;
  let after = from + PAST_NEXT_MIDNIGHT;
  while (after - inside > 1) {
    const middle = Math.floor((inside + after) / 2);
    if (dayIn(timeZone, new Date(middle)) === day) inside = middle;
    else after = middle;
  }
  return after;
}

/** Parts that round to no minute are left out. The rest adds up to the rounded whole. */
export function splitByDay(startedAt: Date, endedAt: Date, timeZone: string): DayPart[] {
  const start = startedAt.getTime();
  const end = endedAt.getTime();
  const minutesUntil = (moment: number) => Math.round((moment - start) / MINUTE);
  const parts: DayPart[] = [];
  for (let from = start; from < end;) {
    const until = Math.min(end, endOfDay(from, timeZone));
    parts.push({
      day: dayIn(timeZone, new Date(from)),
      startedAt: new Date(from),
      endedAt: new Date(until),
      minutes: minutesUntil(until) - minutesUntil(from),
    });
    from = until;
  }
  return parts.filter(({ minutes }) => minutes > 0);
}
