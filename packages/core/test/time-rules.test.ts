/** Tests the pure rules of time: midnight, clock changes, rounding, cells and balances. */
import { describe, expect, it } from 'vitest';
import type { TimesheetDay } from '@zensuite/contracts';
import { fitEntries } from '../src/time/fit-entries.ts';
import { balanceOf } from '../src/time/hours-balance.ts';
import { splitByDay } from '../src/time/split-by-day.ts';

const split = (start: string, end: string, timeZone = 'Europe/Tirane') =>
  splitByDay(new Date(start), new Date(end), timeZone).map(({ day, minutes }) => [day, minutes]);

describe('splitting a timer by day', () => {
  it('keeps work within one day together', () => {
    expect(split('2026-03-04T08:00:00Z', '2026-03-04T09:30:00Z')).toEqual([['2026-03-04', 90]]);
  });

  it('splits at midnight where the person is, not at midnight in UTC', () => {
    const [start, end] = ['2026-03-04T22:00:00Z', '2026-03-05T00:30:00Z'] as const;
    expect(split(start, end)).toEqual([
      ['2026-03-04', 60],
      ['2026-03-05', 90],
    ]);
    expect(split(start, end, 'UTC')).toEqual([
      ['2026-03-04', 120],
      ['2026-03-05', 30],
    ]);
    expect(split(start, end, 'America/New_York')).toEqual([['2026-03-04', 150]]);
  });

  it('gives each part the moments it began and ended', () => {
    const parts = splitByDay(
      new Date('2026-03-04T22:00:00Z'),
      new Date('2026-03-05T00:30:00Z'),
      'Europe/Tirane',
    );
    const midnight = new Date('2026-03-04T23:00:00Z');
    expect(parts[0]?.endedAt).toEqual(midnight);
    expect(parts[1]?.startedAt).toEqual(midnight);
  });

  it('counts the real length of days on which the clocks change', () => {
    expect(split('2026-03-28T22:00:00Z', '2026-03-29T23:00:00Z')).toEqual([
      ['2026-03-28', 60],
      ['2026-03-29', 23 * 60],
      ['2026-03-30', 60],
    ]);
    expect(split('2026-10-24T21:00:00Z', '2026-10-25T23:30:00Z')).toEqual([
      ['2026-10-24', 60],
      ['2026-10-25', 25 * 60],
      ['2026-10-26', 30],
    ]);
  });

  it('works where the clocks change exactly at midnight', () => {
    // In Beirut 29 March 2026 begins at 01:00, because midnight itself is skipped.
    expect(split('2026-03-28T21:00:00Z', '2026-03-28T23:00:00Z', 'Asia/Beirut')).toEqual([
      ['2026-03-28', 60],
      ['2026-03-29', 60],
    ]);
  });

  it('rounds the parts so they add up to the rounded whole', () => {
    const parts = split('2026-03-04T22:58:40Z', '2026-03-04T23:01:20Z');
    expect(parts).toEqual([
      ['2026-03-04', 1],
      ['2026-03-05', 2],
    ]);
    expect(split('2026-03-04T08:00:00Z', '2026-03-04T08:00:29Z')).toEqual([]);
    expect(split('2026-03-04T08:00:00Z', '2026-03-04T08:00:30Z')).toEqual([['2026-03-04', 1]]);
  });
});

describe('fitting entries to a new total', () => {
  const entries = [
    { id: 'first', minutes: 60 },
    { id: 'second', minutes: 30 },
  ];

  it.each([
    ['adds an entry where there is none', [], 45, { changed: [], removedIds: [], added: 45 }],
    ['leaves an equal total alone', entries, 90, { changed: [], removedIds: [], added: 0 }],
    [
      'grows the latest entry',
      entries,
      100,
      { changed: [{ id: 'second', minutes: 40 }], removedIds: [], added: 0 },
    ],
    [
      'shrinks from the latest entry back',
      entries,
      50,
      { changed: [{ id: 'first', minutes: 50 }], removedIds: ['second'], added: 0 },
    ],
    [
      'removes everything for zero',
      entries,
      0,
      { changed: [], removedIds: ['second', 'first'], added: 0 },
    ],
  ])('%s', (_name, given, total, expected) => {
    expect(fitEntries(given, total)).toEqual(expected);
  });
});

describe('the balance of a week', () => {
  const week: TimesheetDay[] = Array.from({ length: 7 }, (_, index) => ({
    day: `2026-03-0${String(index + 2)}`,
    expectedMinutes: index < 5 ? 480 : 0,
    holiday: index === 1 ? 'Holiday' : null,
  }));

  it('fills holidays by themselves', () => {
    expect(balanceOf(week, 4 * 480, 2400)).toEqual({
      ...{ expected: 2400, holidays: 480, recorded: 1920 },
      ...{ missing: 0, overtime: 0 },
    });
  });

  it('reports missing hours and overtime', () => {
    expect(balanceOf(week, 1000, 2400)).toMatchObject({ missing: 920, overtime: 0 });
    expect(balanceOf(week, 2000, 2400)).toMatchObject({ missing: 0, overtime: 80 });
  });
});
