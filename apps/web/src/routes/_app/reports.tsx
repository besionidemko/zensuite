/** Reports route, with everything that was chosen kept in the address. */
import { createFileRoute } from '@tanstack/react-router';
import { reportGroupings, reportKinds } from '@zensuite/contracts';
import type { ReportSearch } from '../../features/reports/report-search.ts';
import { ReportsPage } from '../../features/reports/reports-page.tsx';
import { oneOf, planDateOrNothing, textOrNothing } from '../../one-of.ts';

export const Route = createFileRoute('/_app/reports')({
  validateSearch: (search): ReportSearch => ({
    kind: oneOf(reportKinds, search.kind),
    groupBy: oneOf(reportGroupings, search.groupBy),
    from: planDateOrNothing(search.from),
    to: planDateOrNothing(search.to),
    person: textOrNothing(search.person),
    personName: textOrNothing(search.personName),
    project: textOrNothing(search.project),
    client: textOrNothing(search.client),
  }),
  component: ReportsRoute,
});

function ReportsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ReportsPage
      search={search}
      onChange={(changes) => void navigate({ search: { ...search, ...changes }, replace: true })}
    />
  );
}
