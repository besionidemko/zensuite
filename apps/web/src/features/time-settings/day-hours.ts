/** Working hours of the seven weekdays while they are typed, from Monday to Sunday. */
import { formatDuration, MAXIMUM_MINUTES_PER_DAY, parseDuration } from '@zensuite/contracts';

export const writeDayHours = (minutes: readonly number[]) => minutes.map(formatDuration);

/** An empty field is a day off. Nothing for text that is not a possible time. */
export function readDayHours(text: string): number | undefined {
  if (text.trim() === '') return 0;
  const minutes = parseDuration(text);
  return minutes !== undefined && minutes <= MAXIMUM_MINUTES_PER_DAY ? minutes : undefined;
}

/** All seven days, or nothing while one of them cannot be read. */
export function readWeekHours(texts: readonly string[]): number[] | undefined {
  const minutes = texts.flatMap((text) => readDayHours(text) ?? []);
  return minutes.length === texts.length ? minutes : undefined;
}

export const sumOf = (minutes: readonly number[]) => minutes.reduce((sum, each) => sum + each, 0);
