/** Finds days, workdays and weeks across weekends, months and changes to daylight-saving time. */
import { describe, expect, it } from 'vitest';
import { companyDayOf, daysFrom, isWorkday, weekStartOf } from '../src/index.ts';

describe('work days', () => {
  it('leaves out weekends', () => {
    expect(isWorkday('2026-03-06')).toBe(true);
    expect(isWorkday('2026-03-07')).toBe(false);
    expect(isWorkday('2026-03-08')).toBe(false);
  });

  it('counts both the first and the last day', () => {
    expect(daysFrom('2026-03-02', '2026-03-02')).toEqual(['2026-03-02']);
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

  it.each([
    ['monday', '2026-03-02'],
    ['saturday', '2026-02-28'],
    ['sunday', '2026-03-01'],
  ] as const)('finds the start of a week that begins on %s', (weekStartsOn, first) => {
    expect(weekStartOf('2026-03-04', weekStartsOn)).toBe(first);
    expect(weekStartOf(first, weekStartsOn)).toBe(first);
  });

  it('starts a day at midnight in Tirana', () => {
    expect(companyDayOf(new Date('2026-01-31T22:59:00Z'))).toBe('2026-01-31');
    expect(companyDayOf(new Date('2026-01-31T23:00:00Z'))).toBe('2026-02-01');
    expect(companyDayOf(new Date('2026-07-31T22:00:00Z'))).toBe('2026-08-01');
  });
});
