/** Tests that undoing a bulk edit gives every task its own old value back. */
import { describe, expect, it } from 'vitest';
import { undoGroupsOf, type BulkChanges } from '../../src/features/tasks/data/undo-bulk-change.ts';
import { arben, sampleTask } from './sample-task.ts';

const label = { id: 'design', name: 'Design', color: 'blue' } as const;
const before = [
  sampleTask('ZEN-1', { priority: 'low', labels: [label] }),
  sampleTask('ZEN-2', { priority: 'low', assignee: arben }),
  sampleTask('ZEN-3', { priority: 'high' }),
];
const updated = before.map((task) => ({ ...task, version: 2 }));

const undo = (changes: BulkChanges) =>
  undoGroupsOf(before, updated, changes).map((group) => [
    group.tasks.map(({ key }) => key),
    group.changes,
  ]);

describe('undoGroupsOf', () => {
  it('groups tasks that had the same value', () => {
    expect(undo({ priority: 'urgent' })).toEqual([
      [['ZEN-1', 'ZEN-2'], { priority: 'low' }],
      [['ZEN-3'], { priority: 'high' }],
    ]);
  });

  it('unassigns tasks that had nobody', () => {
    expect(undo({ assigneeId: 'mira' })).toEqual([
      [['ZEN-1', 'ZEN-3'], { assigneeId: null }],
      [['ZEN-2'], { assigneeId: arben.id }],
    ]);
  });

  it('leaves a label alone where the edit did not change it', () => {
    expect(undo({ addLabelId: label.id })).toEqual([
      [['ZEN-2', 'ZEN-3'], { removeLabelId: label.id }],
    ]);
    expect(undo({ removeLabelId: label.id })).toEqual([[['ZEN-1'], { addLabelId: label.id }]]);
  });

  it('names the versions after the edit', () => {
    const [group] = undoGroupsOf(before, updated, { priority: 'urgent' });
    expect(group?.tasks[0]?.version).toBe(2);
  });
});
