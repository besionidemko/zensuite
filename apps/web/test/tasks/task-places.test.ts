/** Tests where a task lands when it is dragged or moved with the menu. */
import { describe, expect, it } from 'vitest';
import {
  moveToPosition,
  positionAfterStep,
  type MoveStep,
} from '../../src/features/tasks/ordering/task-places.ts';
import { sampleTask } from './sample-task.ts';

const listed = (key: string, rank: string) => sampleTask(key, { rank });
const lists = new Map([
  ['left', [listed('ZEN-1', 'a1'), listed('ZEN-2', 'a2'), listed('ZEN-3', 'a3')]],
  ['right', [listed('ZEN-4', 'a4')]],
  ['empty', []],
]);

const placeAfter = (taskKey: string, listId: string, index: number) =>
  moveToPosition(lists, taskKey, { listId, index })?.position;

describe('moveToPosition', () => {
  it.each([0, 1])('does nothing when the first task is dropped at %i of its own list', (index) => {
    expect(moveToPosition(lists, 'ZEN-1', { listId: 'left', index })).toBeUndefined();
  });

  it('moves down past the next task', () => {
    const position = placeAfter('ZEN-1', 'left', 2);
    expect(position?.place).toEqual({ after: 'ZEN-2' });
    expect(position?.rank && position.rank > 'a2' && position.rank < 'a3').toBe(true);
  });

  it('moves to the top of a list, before its first task', () => {
    const position = placeAfter('ZEN-3', 'left', 0);
    expect(position?.place).toEqual({ before: 'ZEN-1' });
    expect(position?.rank && position.rank < 'a1').toBe(true);
  });

  it('moves into another list at its end', () => {
    const move = moveToPosition(lists, 'ZEN-1', { listId: 'right', index: 1 });
    expect(move).toMatchObject({ fromListId: 'left', toListId: 'right' });
    expect(move?.position?.place).toEqual({ after: 'ZEN-4' });
  });

  it('keeps its place in the project when it moves into an empty list', () => {
    const move = moveToPosition(lists, 'ZEN-1', { listId: 'empty', index: 0 });
    expect(move).toMatchObject({ toListId: 'empty' });
    expect(move).not.toHaveProperty('position');
  });

  it('ignores a task that has disappeared meanwhile', () => {
    expect(moveToPosition(lists, 'ZEN-9', { listId: 'left', index: 0 })).toBeUndefined();
  });

  it('still finds a place between tasks that share a rank for a moment', () => {
    const tied = new Map([
      ['left', [listed('ZEN-1', 'a1'), listed('ZEN-2', 'a1')]],
      ['right', [listed('ZEN-3', 'a5')]],
    ]);
    const move = moveToPosition(tied, 'ZEN-3', { listId: 'left', index: 1 });
    expect(move?.position?.place).toEqual({ after: 'ZEN-1' });
  });
});

describe('positionAfterStep', () => {
  const orderAfter = (step: MoveStep) => {
    const position = positionAfterStep(lists, 'ZEN-2', step);
    return position && moveToPosition(lists, 'ZEN-2', position)?.position?.place;
  };

  it.each<[MoveStep, object]>([
    ['top', { before: 'ZEN-1' }],
    ['up', { before: 'ZEN-1' }],
    ['down', { after: 'ZEN-3' }],
    ['bottom', { after: 'ZEN-3' }],
  ])('moves a task %s', (step, place) => {
    expect(orderAfter(step)).toEqual(place);
  });
});
