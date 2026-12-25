/** Tests how My Work sorts tasks by due date, seen from a Wednesday. */
import { describe, expect, it } from 'vitest';
import { groupByDue } from '../src/features/my-work/due-groups.ts';
import { sampleTask } from './tasks/sample-task.ts';

const WEDNESDAY = '2026-07-08';

describe('groupByDue', () => {
  it('puts each task in the group of its due date', () => {
    const dueDates = [null, '2026-07-13', '2026-07-12', '2026-07-09', WEDNESDAY, '2026-07-07'];
    const tasks = dueDates.map((dueDate, index) => sampleTask(`ZEN-${String(index)}`, { dueDate }));
    const groups = groupByDue(tasks, WEDNESDAY);
    expect(groups.map(({ group, tasks: due }) => [group, due.map((task) => task.dueDate)])).toEqual(
      [
        ['overdue', ['2026-07-07']],
        ['today', [WEDNESDAY]],
        ['thisWeek', ['2026-07-12', '2026-07-09']],
        ['later', ['2026-07-13']],
        ['noDate', [null]],
      ],
    );
  });

  it('leaves out empty groups', () => {
    expect(groupByDue([], WEDNESDAY)).toEqual([]);
  });
});
