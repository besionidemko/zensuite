/** Tests day arithmetic where months, years and summer time make it easy to get wrong. */
import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  daysBetween,
  daysFrom,
  endOfMonth,
  startOfWeek,
} from '../src/plan-dates.ts';

describe('plan dates', () => {
  it('counts days across months, leap days and the start of summer time', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-03-30', '2026-03-28')).toBe(-2);
  });

  it('moves by whole months from the first day, so no month is skipped', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-01');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-01');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
  });

  it.each([
    ['2026-07-06', 'Monday'],
    ['2026-07-08', 'Wednesday'],
    ['2026-07-12', 'Sunday'],
  ])('starts the week of %s, a %s, on Monday', (day) => {
    expect(startOfWeek(day)).toBe('2026-07-06');
  });

  it('lists days in order', () => {
    expect(daysFrom('2026-12-31', 2)).toEqual(['2026-12-31', '2027-01-01']);
  });
});
