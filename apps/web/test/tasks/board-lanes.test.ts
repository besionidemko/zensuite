/** Tests how the board is divided, and what a task becomes in another column or lane. */
import { describe, expect, it } from 'vitest';
import {
  arrangeBoard,
  changesBetween,
  listIdOf,
} from '../../src/features/tasks/board/board-lanes.ts';
import { arben, inProgress, mira, sampleTask, statuses, toDo } from './sample-task.ts';

const tasks = [
  sampleTask('ZEN-1', { rank: 'a2', assignee: mira, priority: 'urgent' }),
  sampleTask('ZEN-2', { rank: 'a1', assignee: mira }),
  sampleTask('ZEN-3', { rank: 'a3', assignee: arben, status: inProgress }),
  sampleTask('ZEN-4', { rank: 'a4' }),
];

describe('arrangeBoard', () => {
  it('orders each column by rank', () => {
    const { lists, lanes } = arrangeBoard(tasks, statuses, 'none');
    expect(lanes).toHaveLength(1);
    expect(lists.get(listIdOf('', toDo.id))?.map(({ key }) => key)).toEqual([
      'ZEN-2',
      'ZEN-1',
      'ZEN-4',
    ]);
  });

  it('has a lane for each person by name, with unassigned tasks last', () => {
    const { lanes } = arrangeBoard(tasks, statuses, 'assignee');
    expect(lanes.map(({ value, count }) => [value, count])).toEqual([
      [arben.id, 1],
      [mira.id, 2],
      ['', 1],
    ]);
  });

  it('leaves out priorities without tasks', () => {
    const { lanes } = arrangeBoard(tasks, statuses, 'priority');
    expect(lanes.map(({ value }) => value)).toEqual(['urgent', 'medium']);
  });

  it('keeps an empty board as one lane', () => {
    expect(arrangeBoard([], statuses, 'none').lanes).toHaveLength(1);
  });
});

describe('changesBetween', () => {
  const start = listIdOf(mira.id, toDo.id);

  it('changes nothing within the same list', () => {
    expect(changesBetween(start, start, 'assignee')).toBeUndefined();
  });

  it('changes the status and the person when both differ', () => {
    expect(changesBetween(start, listIdOf(arben.id, inProgress.id), 'assignee')).toEqual({
      statusId: inProgress.id,
      assigneeId: arben.id,
    });
  });

  it('unassigns in the lane of unassigned tasks', () => {
    expect(changesBetween(start, listIdOf('', toDo.id), 'assignee')).toEqual({ assigneeId: null });
  });

  it('changes the priority', () => {
    const [from, to] = [listIdOf('low', toDo.id), listIdOf('high', toDo.id)];
    expect(changesBetween(from, to, 'priority')).toEqual({ priority: 'high' });
  });
});
