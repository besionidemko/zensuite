/** Works out where in the project's order a task lands when it is moved within or between lists. */
import type { TaskPlace, TaskSummary } from '@zensuite/contracts';
import { rankBetween } from '../data/task-ranks.ts';

export type TaskLists = ReadonlyMap<string, readonly TaskSummary[]>;

/** Before which task of a list something is dropped. The list's length means at its end. */
export type DropPosition = { listId: string; index: number };

export type TaskMove = {
  task: TaskSummary;
  fromListId: string;
  toListId: string;
  /** Left out when the list is empty: the task then keeps its place in the project's order. */
  position?: { place: TaskPlace; rank: string };
};

export function findListOf(lists: TaskLists, taskKey: string) {
  for (const [listId, tasks] of lists) {
    const index = tasks.findIndex(({ key }) => key === taskKey);
    const task = tasks[index];
    if (task) return { listId, index, task };
  }
  return undefined;
}

/** Nothing when the task would end up where it already is. */
export function moveToPosition(
  lists: TaskLists,
  taskKey: string,
  { listId, index }: DropPosition,
): TaskMove | undefined {
  const from = findListOf(lists, taskKey);
  if (!from) return undefined;
  const isSameList = from.listId === listId;
  if (isSameList && (index === from.index || index === from.index + 1)) return undefined;

  const others = (lists.get(listId) ?? []).filter(({ key }) => key !== taskKey);
  const place = isSameList && index > from.index ? index - 1 : index;
  const before = others[place - 1];
  const after = others[place];
  const move = { task: from.task, fromListId: from.listId, toListId: listId };
  const rank = rankBetween(before, after);
  if (before) return { ...move, position: { place: { after: before.key }, rank } };
  if (after) return { ...move, position: { place: { before: after.key }, rank } };
  return move;
}

export type MoveStep = 'top' | 'up' | 'down' | 'bottom';

/** The menu's way of reordering, for people who do not drag. */
export function positionAfterStep(
  lists: TaskLists,
  taskKey: string,
  step: MoveStep,
): DropPosition | undefined {
  const from = findListOf(lists, taskKey);
  if (!from) return undefined;
  const { listId, index } = from;
  const length = lists.get(listId)?.length ?? 0;
  const positions: Record<MoveStep, number> = {
    top: 0,
    up: Math.max(0, index - 1),
    // One further than the next task, because positions count the task itself.
    down: Math.min(length, index + 2),
    bottom: length,
  };
  return { listId, index: positions[step] };
}
