/** Reads and changes what the address says about a project's current view. */
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { readTaskFilters } from '../filters/task-filter-values.ts';
import type { ViewSearch } from './view-search.ts';

const projectRoute = getRouteApi('/_app/projects/$projectKey');

export function useProjectView() {
  const { projectKey } = projectRoute.useParams();
  const navigate = useNavigate();
  const { sort, group, lanes, measure, month, task: _task, ...filters } = projectRoute.useSearch();

  return {
    projectKey,
    filters: readTaskFilters(filters),
    sort: sort ?? 'rank',
    group: group ?? 'none',
    lanes: lanes ?? 'none',
    measure: measure ?? 'points',
    month,
    change: (changes: ViewSearch) => {
      void navigate({
        // Resolved from the open page. From the project's route it would lead to the board.
        to: '.',
        search: (current) => ({ ...current, ...changes }),
        replace: true,
        resetScroll: false,
      });
    },
  };
}
