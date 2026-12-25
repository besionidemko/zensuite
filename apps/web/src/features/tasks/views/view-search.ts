/** What the address of a project's page says about its current view. */
import { taskGroupings, taskSorts, type TaskGrouping, type TaskSort } from '@zensuite/contracts';
import { oneOf, planDateOrNothing } from '../../../one-of.ts';
import { readTaskFilters, type TaskFilterValues } from '../filters/task-filter-values.ts';

export const laneGroupings = ['none', 'assignee', 'priority'] as const;
export type LaneGrouping = (typeof laneGroupings)[number];

/** Everything a project's address can hold. */
export type ViewSearch = TaskFilterValues & {
  sort?: TaskSort | undefined;
  group?: TaskGrouping | undefined;
  lanes?: LaneGrouping | undefined;
  /** The first day of the month that the calendar and timeline show. */
  month?: string | undefined;
};

/** Unknown and broken values are left out. */
export function readViewSearch(search: Record<string, unknown>): ViewSearch {
  return {
    ...readTaskFilters(search),
    sort: oneOf(taskSorts, search.sort),
    group: oneOf(taskGroupings, search.group),
    lanes: oneOf(laneGroupings, search.lanes),
    month: planDateOrNothing(search.month),
  };
}
