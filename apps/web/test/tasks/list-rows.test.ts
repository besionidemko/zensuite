/** Tests the rows of the task list and the range that shift and click selects. */
import { describe, expect, it } from 'vitest';
import { keysBetween, toListRows } from '../../src/features/tasks/list/list-rows.ts';
import { arben, sampleTask } from './sample-task.ts';

const tasks = [
  sampleTask('ZEN-1', { assignee: arben }),
  sampleTask('ZEN-2', { assignee: arben }),
  sampleTask('ZEN-3'),
];

describe('toListRows', () => {
  it('puts a heading with a count above each group', () => {
    const rows = toListRows(tasks, 'assignee');
    expect(rows.map((row) => (row.kind === 'group' ? row.count : row.key))).toEqual([
      2,
      'ZEN-1',
      'ZEN-2',
      1,
      'ZEN-3',
    ]);
  });

  it('has no headings when nothing is grouped', () => {
    expect(toListRows(tasks, 'none').map(({ key }) => key)).toEqual(['ZEN-1', 'ZEN-2', 'ZEN-3']);
  });
});

describe('keysBetween', () => {
  const rows = toListRows(tasks, 'assignee');

  it('selects in both directions and skips headings', () => {
    expect(keysBetween(rows, 'ZEN-2', 'ZEN-3')).toEqual(['ZEN-2', 'ZEN-3']);
    expect(keysBetween(rows, 'ZEN-3', 'ZEN-1')).toEqual(['ZEN-1', 'ZEN-2', 'ZEN-3']);
  });

  it('selects one task when the start of the range is no longer listed', () => {
    expect(keysBetween(rows, 'ZEN-9', 'ZEN-2')).toEqual(['ZEN-2']);
  });
});
