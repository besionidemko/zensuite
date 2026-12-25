/** Splits the tasks of a board into its columns and, when asked, into lanes across them. */
import {
  taskPriorities,
  type ProjectDetail,
  type TaskPriority,
  type TaskSummary,
} from '@zensuite/contracts';
import { compareRanks } from '../data/compare-ranks.ts';
import type { TaskChanges } from '../data/preview-changes.ts';
import { oneOf } from '../../../one-of.ts';
import type { LaneGrouping } from '../views/view-search.ts';

/** `value` is a person's id, a priority, or nothing for unassigned tasks and undivided boards. */
export type Lane = { value: string; count: number; name: LaneName };
export type LaneName =
  | { kind: 'whole' }
  | { kind: 'person'; fullName: string }
  | { kind: 'unassigned' }
  | { kind: 'priority'; priority: TaskPriority };

const SEPARATOR = '|';
export const listIdOf = (lane: string, statusId: string) => `${lane}${SEPARATOR}${statusId}`;

function partsOf(listId: string) {
  const [lane = '', statusId = ''] = listId.split(SEPARATOR);
  return { lane, statusId };
}

function laneValueOf(task: TaskSummary, grouping: LaneGrouping) {
  if (grouping === 'assignee') return task.assignee?.id ?? '';
  return grouping === 'priority' ? task.priority : '';
}

function lanesFor(tasks: readonly TaskSummary[], grouping: LaneGrouping): Omit<Lane, 'count'>[] {
  if (grouping === 'none') return [{ value: '', name: { kind: 'whole' } }];
  if (grouping === 'priority') {
    return taskPriorities.map((priority) => ({
      value: priority,
      name: { kind: 'priority', priority },
    }));
  }
  const people = new Map<string, string>();
  for (const { assignee } of tasks) if (assignee) people.set(assignee.id, assignee.fullName);
  return [
    ...[...people]
      .toSorted(([, first], [, second]) => first.localeCompare(second))
      .map(([value, fullName]) => ({ value, name: { kind: 'person', fullName } as const })),
    { value: '', name: { kind: 'unassigned' } },
  ];
}

export function arrangeBoard(
  tasks: readonly TaskSummary[],
  statuses: ProjectDetail['statuses'],
  grouping: LaneGrouping,
) {
  const lists = new Map<string, TaskSummary[]>();
  const lanes: Lane[] = lanesFor(tasks, grouping).map((lane) => ({ ...lane, count: 0 }));
  for (const lane of lanes) {
    for (const status of statuses) lists.set(listIdOf(lane.value, status.id), []);
  }
  for (const task of tasks.toSorted(compareRanks)) {
    const lane = laneValueOf(task, grouping);
    lists.get(listIdOf(lane, task.status.id))?.push(task);
    const counted = lanes.find(({ value }) => value === lane);
    if (counted) counted.count += 1;
  }
  return { lists, lanes: grouping === 'none' ? lanes : lanes.filter(({ count }) => count > 0) };
}

/** What a task becomes when it is dropped in another column or lane. */
export function changesBetween(
  fromListId: string,
  toListId: string,
  grouping: LaneGrouping,
): TaskChanges | undefined {
  if (fromListId === toListId) return undefined;
  const from = partsOf(fromListId);
  const to = partsOf(toListId);
  const priority = oneOf(taskPriorities, to.lane);
  return {
    ...(from.statusId !== to.statusId && { statusId: to.statusId }),
    ...(from.lane !== to.lane && grouping === 'assignee' && { assigneeId: to.lane || null }),
    ...(from.lane !== to.lane && grouping === 'priority' && priority && { priority }),
  };
}

/** The columns a task can move to while staying in its lane. */
export function columnsBeside(listId: string, statuses: ProjectDetail['statuses']) {
  const { lane } = partsOf(listId);
  return statuses.map(({ id, name }) => ({ listId: listIdOf(lane, id), label: name }));
}
