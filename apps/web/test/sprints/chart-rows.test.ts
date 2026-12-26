/** Checks the burndown and burnup against numbers worked out by hand. */
import { describe, expect, it } from 'vitest';
import type { SprintDay, SprintProgress } from '@zensuite/contracts';
import { averageVelocity, burnRowsOf } from '../../src/features/sprints/charts/chart-rows.ts';

const amount = (points: number) => ({ points, minutes: points * 60, tasks: 1 });
const day = (date: string, scope: number, done: number): SprintDay => ({
  day: date,
  scope: amount(scope),
  done: amount(done),
});
/** From a Thursday to the Monday after: three workdays around a weekend. */
const sprint = (days: SprintDay[]): SprintProgress => ({
  startDate: '2026-03-05',
  endDate: '2026-03-09',
  committed: amount(12),
  days,
});

describe('burn rows', () => {
  it('lowers the ideal line on workdays only and reaches zero at the end', () => {
    const rows = burnRowsOf(sprint([]), 'points');
    expect(rows.map((row) => row.ideal)).toEqual([12, 8, 4, 4, 4, 0]);
    expect(rows.map((row) => row.day)).toEqual([
      null,
      ...['2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09'],
    ]);
  });

  it('starts at the commitment and shows added scope as remaining work', () => {
    const rows = burnRowsOf(sprint([day('2026-03-05', 12, 5), day('2026-03-06', 15, 5)]), 'points');
    expect(rows.slice(0, 3)).toMatchObject([
      { scope: 12, done: 0, remaining: 12 },
      { scope: 12, done: 5, remaining: 7 },
      { scope: 15, done: 5, remaining: 10 },
    ]);
  });

  it('measures hours in the same way', () => {
    const rows = burnRowsOf(sprint([day('2026-03-05', 12, 5)]), 'minutes');
    expect(rows[1]).toMatchObject({ scope: 720, remaining: 420, ideal: 480 });
  });

  it('leaves days without a record empty', () => {
    const rows = burnRowsOf(sprint([day('2026-03-05', 12, 0), day('2026-03-08', 12, 3)]), 'points');
    expect(rows[2]).toEqual({ day: '2026-03-06', ideal: 4 });
  });

  it('goes on past the planned end when a sprint closes late', () => {
    const rows = burnRowsOf(sprint([day('2026-03-11', 12, 10)]), 'points');
    expect(rows.at(-1)).toMatchObject({ day: '2026-03-11', remaining: 2, ideal: 0 });
  });

  it('copes with a sprint on a weekend', () => {
    const weekend = { ...sprint([]), startDate: '2026-03-07', endDate: '2026-03-08' };
    expect(burnRowsOf(weekend, 'points').map((row) => row.ideal)).toEqual([12, 6, 0]);
  });
});

describe('velocity', () => {
  it('averages the latest three sprints', () => {
    expect(averageVelocity([10, 11, 15, 100])).toBe(12);
    expect(averageVelocity([8])).toBe(8);
    expect(averageVelocity([])).toBeUndefined();
  });
});
