/** Tests how entries become the rows and totals of a week. */
import { describe, expect, it } from 'vitest';
import type { TimeEntry } from '@zensuite/contracts';
import {
  buildRows,
  dayToShow,
  totalOfDay,
  totalOfRow,
  type RowWork,
} from '../../src/features/timesheet/week-rows.ts';

const project = { key: 'ZEN', name: 'ZenSuite', color: 'blue' } as const;
const task = { key: 'ZEN-1', title: 'Write', type: 'task' } as const;
const onTask: RowWork = { project, task, isBillable: true };
const onProject: RowWork = { project, task: null, isBillable: true };

const entry = (work: RowWork, day: string, minutes: number): TimeEntry => ({
  ...work,
  ...{ id: `${day}-${String(minutes)}`, day, minutes, note: '', startedAt: null, endedAt: null },
});

describe('rows of a week', () => {
  it('join entries of the same work, and keep billable time apart', () => {
    const rows = buildRows([
      entry(onTask, '2026-03-02', 60),
      entry(onProject, '2026-03-02', 15),
      entry(onTask, '2026-03-02', 30),
      entry(onTask, '2026-03-03', 45),
      entry({ ...onTask, isBillable: false }, '2026-03-03', 5),
    ]);
    expect(rows.map(({ key }) => key)).toEqual(['ZEN-1:billable', 'ZEN:billable', 'ZEN-1:other']);
    expect(rows.map(totalOfRow)).toEqual([135, 15, 5]);
    expect(totalOfDay(rows, '2026-03-02')).toBe(105);
    expect(totalOfDay(rows, '2026-03-04')).toBe(0);
  });

  it('show chosen work without time, once', () => {
    const rows = buildRows([entry(onTask, '2026-03-02', 60)], [onProject, onTask]);
    expect(rows.map(totalOfRow)).toEqual([0, 60]);
  });

  it('show changes instead of what was saved', () => {
    const entries = [entry(onTask, '2026-03-02', 60), entry(onTask, '2026-03-03', 60)];
    const change = { row: onTask, day: '2026-03-02', minutes: 0 };
    expect(buildRows(entries, [], [change]).map(totalOfRow)).toEqual([60]);
  });
});

describe('the day a phone opens', () => {
  const days = [{ day: '2026-03-02' }, { day: '2026-03-03' }];

  it.each([
    ['2026-03-03', '2026-03-03'],
    ['2026-04-01', '2026-03-02'],
  ])('is, on %s, %s', (today, shown) => {
    expect(dayToShow(days, today)).toBe(shown);
  });
});
