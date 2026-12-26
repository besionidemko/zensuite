/** Task filters as they stand in the address bar, which is also how the API reads them. */
import { textOrNothing } from '../../../one-of.ts';

/** Several choices are written as `one,two,three`. */
const choiceFilters = [
  'status',
  'category',
  'type',
  'priority',
  'assignee',
  'reporter',
  'label',
  'component',
  'sprint',
  'milestone',
] as const;
export type ChoiceFilter = (typeof choiceFilters)[number];

const rangeFilters = [
  'startFrom',
  'startTo',
  'dueFrom',
  'dueTo',
  'pointsMin',
  'pointsMax',
  'estimateMin',
  'estimateMax',
] as const;
export type RangeFilter = (typeof rangeFilters)[number];

const filterNames = ['search', 'parent', ...choiceFilters, ...rangeFilters] as const;
type FilterName = (typeof filterNames)[number];
export type TaskFilterValues = Partial<Record<FilterName, string | undefined>>;

/** Leaves out everything that is not set, so equal filters also have equal cache keys. */
export function readTaskFilters(search: Record<string, unknown>): TaskFilterValues {
  const values: TaskFilterValues = {};
  for (const name of filterNames) {
    const value = textOrNothing(search[name]);
    if (value !== undefined) values[name] = value;
  }
  return values;
}

export function countFilters({ search: _search, ...filters }: TaskFilterValues) {
  return Object.values(filters).filter((value) => value !== undefined).length;
}

export const choicesOf = (value: string | undefined) => value?.split(',') ?? [];
export const toFilterText = (choices: readonly string[]) => choices.join(',') || undefined;

/** Search parameters that remove every filter from the address. */
export const noFilters: TaskFilterValues = Object.fromEntries(
  filterNames.map((name) => [name, undefined]),
);
