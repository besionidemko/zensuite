/** Tests the values shown before the server has answered. */
import { describe, expect, it } from 'vitest';
import { previewChanges } from '../../src/features/tasks/data/preview-changes.ts';
import { arben, inProgress, mira, statuses } from './sample-task.ts';

const design = { id: 'design', name: 'Design', color: 'blue' } as const;
const project = {
  statuses,
  labels: [design, { ...design, id: 'data', name: 'Data' }],
  members: [mira, arben].map((person) => ({ ...person, role: 'contributor' as const })),
};

describe('previewChanges', () => {
  it('shows only what was changed', () => {
    expect(previewChanges({ title: 'New title', points: null }, project)).toEqual({
      title: 'New title',
      points: null,
    });
  });

  it('looks up names for the ids in a request', () => {
    const preview = previewChanges(
      { statusId: inProgress.id, assigneeId: arben.id, labelIds: [design.id] },
      project,
    );
    expect(preview.status).toEqual(inProgress);
    expect(preview.assignee).toMatchObject(arben);
    expect(preview.labels).toEqual([design]);
  });

  it('removes a person and a parent', () => {
    expect(previewChanges({ assigneeId: null, parentKey: null }, project)).toEqual({
      assignee: null,
      parent: null,
    });
  });

  it('waits for the server when a new parent or person is not known yet', () => {
    expect(previewChanges({ parentKey: 'ZEN-9', assigneeId: 'stranger' }, project)).toEqual({});
  });
});
