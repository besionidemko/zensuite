/** One person's week, opened from the approvals. */
import { createFileRoute } from '@tanstack/react-router';
import { useCurrentUser } from '../../../../api/current-user.ts';
import { PageNoAccess } from '../../../../components/page-no-access.tsx';
import { PersonWeekPage } from '../../../../features/approvals/person-week-page.tsx';

export const Route = createFileRoute('/_app/approvals/$personId/$day')({
  component: PersonWeekRoute,
});

function PersonWeekRoute() {
  const params = Route.useParams();
  if (!useCurrentUser().capabilities.approveTimesheets) return <PageNoAccess />;
  return <PersonWeekPage {...params} />;
}
