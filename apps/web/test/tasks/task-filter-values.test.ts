/** Tests reading filters from an address that anyone can edit by hand. */
import { describe, expect, it } from 'vitest';
import {
  choicesOf,
  countFilters,
  noFilters,
  readTaskFilters,
  toFilterText,
} from '../../src/features/tasks/filters/task-filter-values.ts';
import { readViewSearch } from '../../src/features/tasks/views/view-search.ts';

describe('task filters', () => {
  it('keeps known filters and leaves out the rest', () => {
    expect(readTaskFilters({ status: 'a,b', search: '', type: null, admin: 'yes' })).toEqual({
      status: 'a,b',
    });
  });

  it('counts filters without the search text, which has a field of its own', () => {
    expect(countFilters({ search: 'login', status: 'a', dueTo: '2026-07-01' })).toBe(2);
    expect(countFilters(noFilters)).toBe(0);
  });

  it('writes choices the way it reads them', () => {
    expect(choicesOf(toFilterText(['high', 'low']))).toEqual(['high', 'low']);
    expect(toFilterText([])).toBeUndefined();
    expect(choicesOf(undefined)).toEqual([]);
  });
});

describe('readViewSearch', () => {
  it('ignores a sort order, grouping or month that does not exist', () => {
    const search = readViewSearch({
      sort: 'mood',
      group: 'status',
      lanes: 'x',
      month: '2026-13-01',
    });
    expect(search).toEqual({
      sort: undefined,
      group: 'status',
      lanes: undefined,
      month: undefined,
    });
  });
});
