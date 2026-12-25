/** Opens People when no page is named. */
import { createFileRoute, Navigate } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/')({
  component: () => <Navigate to="/people" replace />,
});
