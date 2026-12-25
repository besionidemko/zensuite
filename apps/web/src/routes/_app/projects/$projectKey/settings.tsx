/** Settings of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { ProjectSettingsPage } from '../../../../features/project-settings/project-settings-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/settings')({
  component: ProjectSettingsRoute,
});

function ProjectSettingsRoute() {
  return <ProjectSettingsPage projectKey={Route.useParams().projectKey} />;
}
