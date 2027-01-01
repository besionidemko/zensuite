/** Tests date and time fields in time zones with an offset, also when summer time begins and ends. */
import { describe, expect, it } from 'vitest';
import { fromLocalMoment, toLocalMoment } from '../src/i18n/local-moment.ts';

describe('local moments', () => {
  it.each([
    ['2026-01-15T08:30:00.000Z', 'Europe/Tirane', '2026-01-15T09:30'],
    ['2026-07-15T22:30:00.000Z', 'Europe/Tirane', '2026-07-16T00:30'],
    ['2026-03-29T00:59:00.000Z', 'Europe/Tirane', '2026-03-29T01:59'],
    ['2026-03-29T01:00:00.000Z', 'Europe/Tirane', '2026-03-29T03:00'],
    ['2026-10-25T02:00:00.000Z', 'Europe/Tirane', '2026-10-25T03:00'],
    ['2026-01-15T04:00:00.000Z', 'America/New_York', '2026-01-14T23:00'],
    ['2026-01-15T04:00:00.000Z', 'Asia/Kathmandu', '2026-01-15T09:45'],
  ])('translates %s in %s to %s and back', (instant, timeZone, local) => {
    expect(toLocalMoment(new Date(instant), timeZone)).toBe(local);
    expect(fromLocalMoment(local, timeZone).toISOString()).toBe(instant);
  });
});
