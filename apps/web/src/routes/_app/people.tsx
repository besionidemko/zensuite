/** People route, with the search kept in the address. */
import { createFileRoute } from '@tanstack/react-router';
import { PeoplePage, type PeopleFilters } from '../../features/people/people-page.tsx';
import { textOrNothing } from '../../one-of.ts';

export const Route = createFileRoute('/_app/people')({
  validateSearch: (search): PeopleFilters => ({ search: textOrNothing(search.search) }),
  component: PeopleRoute,
});

function PeopleRoute() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PeoplePage
      filters={filters}
      onFiltersChange={(search) => void navigate({ search, replace: true })}
    />
  );
}
