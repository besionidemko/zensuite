/** Counts workdays across weekends, months and changes to daylight-saving time. */
import { describe, expect, it } from 'vitest';
import { companyDayOf, countWorkdays, daysFrom, isWorkday } from '../src/index.ts';

describe('work days', () => {
  it('leaves out weekends', () => {
    expect(isWorkday('2026-03-06')).toBe(true);
    expect(isWorkday('2026-03-07')).toBe(false);
    expect(isWorkday('2026-03-08')).toBe(false);
    expect(countWorkdays('2026-03-02', '2026-03-15')).toBe(10);
    expect(countWorkdays('2026-03-07', '2026-03-08')).toBe(0);
  });

  it('counts both the first and the last day', () => {
    expect(countWorkdays('2026-03-02', '2026-03-02')).toBe(1);
    expect(daysFrom('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
    expect(daysFrom('2026-03-02', '2026-03-01')).toEqual([]);
  });

  it('neither skips nor repeats a day when the clocks change', () => {
    expect(daysFrom('2026-03-28', '2026-03-30')).toHaveLength(3);
    expect(daysFrom('2026-10-24', '2026-10-26')).toHaveLength(3);
  });

  it('starts a day at midnight in Tirana', () => {
    expect(companyDayOf(new Date('2026-01-31T22:59:00Z'))).toBe('2026-01-31');
    expect(companyDayOf(new Date('2026-01-31T23:00:00Z'))).toBe('2026-02-01');
    expect(companyDayOf(new Date('2026-07-31T22:00:00Z'))).toBe('2026-08-01');
  });
});
