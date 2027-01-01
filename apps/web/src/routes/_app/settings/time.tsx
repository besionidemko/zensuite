/** Settings for time and holidays, for HR and administrators. */
import { createFileRoute } from '@tanstack/react-router';
import { useCurrentUser } from '../../../api/current-user.ts';
import { PageNoAccess } from '../../../components/page-no-access.tsx';
import { TimeSettingsPage } from '../../../features/time-settings/time-settings-page.tsx';
import { textOrNothing } from '../../../one-of.ts';

export const Route = createFileRoute('/_app/settings/time')({
  validateSearch: (search): { search?: string | undefined } => ({
    search: textOrNothing(search.search),
  }),
  component: TimeSettingsRoute,
});

function TimeSettingsRoute() {
  const { search } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!useCurrentUser().capabilities.manageTimeSettings) return <PageNoAccess />;
  return (
    <TimeSettingsPage
      search={search}
      onSearch={(text) => void navigate({ search: { search: text }, replace: true })}
    />
  );
}
