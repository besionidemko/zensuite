/** Tests where tasks appear on the timeline, on a scale of ten days that makes a day 10%. */
import { describe, expect, it } from 'vitest';
import { barOf, mondaysIn, monthsIn } from '../../src/features/tasks/timeline/timeline-scale.ts';

const scale = { from: '2026-07-01', to: '2026-07-10' };

describe('barOf', () => {
  it.each([
    ['covers both its days', '2026-07-02', '2026-07-04', 10, 30],
    ['gives a single date one day', null, '2026-07-10', 90, 10],
    ['cuts off what lies outside', '2026-06-01', '2026-08-01', 0, 100],
    ['accepts dates in the wrong order', '2026-07-04', '2026-07-02', 10, 30],
  ])('%s', (_, startDate, dueDate, left, width) => {
    const bar = barOf({ startDate, dueDate }, scale);
    expect(bar.left).toBeCloseTo(left);
    expect(bar.width).toBeCloseTo(width);
  });
});

describe('marks of the scale', () => {
  it('lists the first day of each month and every Monday inside the scale', () => {
    const quarter = { from: '2026-11-01', to: '2027-01-31' };
    expect(monthsIn(quarter)).toEqual(['2026-11-01', '2026-12-01', '2027-01-01']);
    const mondays = mondaysIn(quarter);
    expect([mondays[0], mondays.at(-1)]).toEqual(['2026-11-02', '2027-01-25']);
    expect(mondaysIn({ from: '2026-06-01', to: '2026-06-07' })).toEqual(['2026-06-01']);
  });
});
