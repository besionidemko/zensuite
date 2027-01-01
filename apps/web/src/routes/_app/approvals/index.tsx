/** Approvals route, for people who approve the time of others. */
import { createFileRoute } from '@tanstack/react-router';
import { useCurrentUser } from '../../../api/current-user.ts';
import { PageNoAccess } from '../../../components/page-no-access.tsx';
import { ApprovalsPage } from '../../../features/approvals/approvals-page.tsx';

export const Route = createFileRoute('/_app/approvals/')({ component: ApprovalsRoute });

function ApprovalsRoute() {
  return useCurrentUser().capabilities.approveTimesheets ? <ApprovalsPage /> : <PageNoAccess />;
}
