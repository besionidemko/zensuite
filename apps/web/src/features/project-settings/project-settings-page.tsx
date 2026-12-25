/** Everything that can be set up for a project. People who cannot change it can still read it. */
import { useTranslation } from 'react-i18next';
import { Notice } from '@zensuite/ui';
import { useProject } from '../../api/projects.ts';
import { DetailsSettings } from './details-settings.tsx';
import { MembersSettings } from './members-settings.tsx';
import { ComponentsSettings, LabelsSettings, MilestonesSettings } from './simple-lists.tsx';
import { DeleteProject, TrashSettings } from './trash-settings.tsx';
import { WorkflowSettings } from './workflow-settings.tsx';

export function ProjectSettingsPage({ projectKey }: { projectKey: string }) {
  const { t } = useTranslation();
  const project = useProject(projectKey);
  const canManage = project.permissions.manage;
  return (
    <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4 md:-mx-8 md:px-8">
      {!canManage && (
        <div className="pb-4">
          <Notice>{t('projectSettings.readOnly')}</Notice>
        </div>
      )}
      <DetailsSettings project={project} />
      <MembersSettings project={project} />
      <WorkflowSettings project={project} />
      <LabelsSettings project={project} />
      <ComponentsSettings project={project} />
      <MilestonesSettings project={project} />
      <TrashSettings project={project} />
      {canManage && <DeleteProject project={project} />}
    </div>
  );
}
