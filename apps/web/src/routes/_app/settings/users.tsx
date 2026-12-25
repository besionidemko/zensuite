/** Account administration route, with filters kept in the address. */
import { createFileRoute } from '@tanstack/react-router';
import { elevatedRoles, userStatuses } from '@zensuite/contracts';
import { useCurrentUser } from '../../../api/current-user.ts';
import { PageNoAccess } from '../../../components/page-no-access.tsx';
import type { UserFilters } from '../../../features/users/users-api.ts';
import { UsersPage } from '../../../features/users/users-page.tsx';
import { oneOf, textOrNothing } from '../../../one-of.ts';

export const Route = createFileRoute('/_app/settings/users')({
  validateSearch: (search): UserFilters => ({
    search: textOrNothing(search.search),
    role: oneOf(elevatedRoles, search.role),
    status: oneOf(userStatuses, search.status),
  }),
  component: UsersRoute,
});

function UsersRoute() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!useCurrentUser().capabilities.manageUsers) return <PageNoAccess />;
  return (
    <UsersPage
      filters={filters}
      onFiltersChange={(search) => void navigate({ search, replace: true })}
    />
  );
}
