/** Tests which changes of two people at the same time are about the same fields. */
import { describe, expect, it } from 'vitest';
import { overlapsWithOthers } from '../../src/features/tasks/data/overlaps-with-others.ts';
import { arben, sampleTask } from './sample-task.ts';

const design = { id: 'design', name: 'Design', color: 'blue' } as const;
const urgent = { id: 'urgent', name: 'Urgent', color: 'red' } as const;
const seen = sampleTask('ZEN-1', { priority: 'low', labels: [design, urgent] });

describe('overlapsWithOthers', () => {
  it('lets changes to different fields stand side by side', () => {
    const latest = { ...seen, priority: 'urgent' as const, version: 2 };
    expect(overlapsWithOthers({ points: 5 }, seen, latest)).toBe(false);
  });

  it('notices that both changed the same field', () => {
    expect(overlapsWithOthers({ points: 5 }, seen, { ...seen, points: 3 })).toBe(true);
    expect(overlapsWithOthers({ assigneeId: null }, seen, { ...seen, assignee: arben })).toBe(true);
    expect(overlapsWithOthers({ labelIds: [] }, seen, { ...seen, labels: [design] })).toBe(true);
  });

  it('does not mind the order of labels', () => {
    const latest = { ...seen, labels: [urgent, design] };
    expect(overlapsWithOthers({ labelIds: [] }, seen, latest)).toBe(false);
  });

  it('is careful with a description that was not on screen', () => {
    const latest = { ...seen, description: 'Written by a colleague' };
    expect(overlapsWithOthers({ description: 'Mine' }, seen, latest)).toBe(true);
  });
});
