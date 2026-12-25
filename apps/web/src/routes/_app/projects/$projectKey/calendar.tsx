/** Calendar view of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { CalendarPage } from '../../../../features/tasks/calendar/calendar-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/calendar')({
  component: CalendarPage,
});
