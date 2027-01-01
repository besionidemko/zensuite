/** The person's own timesheet. The address holds any day of the week to show. */
import { createFileRoute } from '@tanstack/react-router';
import { TimesheetPage } from '../../features/timesheet/timesheet-page.tsx';
import { planDateOrNothing } from '../../one-of.ts';

export const Route = createFileRoute('/_app/timesheet')({
  validateSearch: (search): { day?: string | undefined } => ({
    day: planDateOrNothing(search.day),
  }),
  component: TimesheetRoute,
});

function TimesheetRoute() {
  return <TimesheetPage day={Route.useSearch().day} />;
}
