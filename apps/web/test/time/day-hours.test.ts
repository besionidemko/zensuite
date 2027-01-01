/** Tests reading working hours from the fields of a week. */
import { describe, expect, it } from 'vitest';
import {
  readDayHours,
  readWeekHours,
  writeDayHours,
} from '../../src/features/time-settings/day-hours.ts';

describe('working hours', () => {
  it.each([
    ['8h', 480],
    ['7,5', 450],
    ['', 0],
    ['24h', 1440],
    ['25h', undefined],
    ['often', undefined],
  ])('reads "%s" as %s', (text, minutes) => {
    expect(readDayHours(text)).toBe(minutes);
  });

  it('gives a week only when every day can be read', () => {
    const week = [480, 480, 450, 480, 480, 0, 0];
    expect(readWeekHours(writeDayHours(week))).toEqual(week);
    expect(readWeekHours(['8h', 'x'])).toBeUndefined();
  });
});
