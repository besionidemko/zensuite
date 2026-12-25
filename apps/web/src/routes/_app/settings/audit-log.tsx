/** Audit log route, with the filter kept in the address. */
import { createFileRoute } from '@tanstack/react-router';
import { auditActions, type AuditAction } from '@zensuite/contracts';
import { useCurrentUser } from '../../../api/current-user.ts';
import { PageNoAccess } from '../../../components/page-no-access.tsx';
import { AuditLogPage } from '../../../features/audit-log/audit-log-page.tsx';
import { oneOf } from '../../../one-of.ts';

type AuditLogSearch = { action?: AuditAction | undefined };

export const Route = createFileRoute('/_app/settings/audit-log')({
  validateSearch: (search): AuditLogSearch => ({ action: oneOf(auditActions, search.action) }),
  component: AuditLogRoute,
});

function AuditLogRoute() {
  const { action } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!useCurrentUser().capabilities.viewAuditLog) return <PageNoAccess />;
  return (
    <AuditLogPage
      action={action}
      onActionChange={(chosen) => void navigate({ search: { action: chosen }, replace: true })}
    />
  );
}
