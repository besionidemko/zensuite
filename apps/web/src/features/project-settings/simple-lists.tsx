/** Labels, components and milestones of a project. */
import { useTranslation } from 'react-i18next';
import type { ProjectDetail } from '@zensuite/contracts';
import { TextInput } from '@zensuite/ui';
import { ColorField } from '../../components/color-field.tsx';
import { ListEditor } from './list-editor.tsx';
import { useSaveSettingsList } from './project-settings-api.ts';
import { useListDraft } from './use-list-draft.ts';

type SettingsListProps = { project: ProjectDetail };
type NewOr<Item extends { id: string }> = Omit<Item, 'id'> & { id?: string };

export function LabelsSettings({ project }: SettingsListProps) {
  const { t } = useTranslation();
  const draft = useListDraft<NewOr<ProjectDetail['labels'][number]>>(project.labels);
  const save = useSaveSettingsList(project.key, 'labels');
  return (
    <ListEditor
      title={t('tasks.fields.labels')}
      description={t('projectSettings.labelsDescription')}
      addLabel={t('projectSettings.addLabel')}
      draft={draft}
      newItem={{ name: '', color: 'gray' }}
      canEdit={project.permissions.manage}
      isSaving={save.isPending}
      renderFields={(row, change) => (
        <ColorField
          isLabelHidden
          label={t('common.color')}
          value={row.color}
          onChange={(color) => change({ color })}
        />
      )}
      onSave={() =>
        save.mutate({ version: project.version, items: draft.items }, { onSuccess: draft.reset })
      }
    />
  );
}

export function ComponentsSettings({ project }: SettingsListProps) {
  const { t } = useTranslation();
  const draft = useListDraft<NewOr<ProjectDetail['components'][number]>>(project.components);
  const save = useSaveSettingsList(project.key, 'components');
  return (
    <ListEditor
      title={t('projectSettings.components')}
      description={t('projectSettings.componentsDescription')}
      addLabel={t('projectSettings.addComponent')}
      draft={draft}
      newItem={{ name: '' }}
      canEdit={project.permissions.manage}
      isSaving={save.isPending}
      onSave={() =>
        save.mutate({ version: project.version, items: draft.items }, { onSuccess: draft.reset })
      }
    />
  );
}

export function MilestonesSettings({ project }: SettingsListProps) {
  const { t } = useTranslation();
  const draft = useListDraft<NewOr<ProjectDetail['milestones'][number]>>(project.milestones);
  const save = useSaveSettingsList(project.key, 'milestones');
  return (
    <ListEditor
      title={t('projectSettings.milestones')}
      description={t('projectSettings.milestonesDescription')}
      addLabel={t('projectSettings.addMilestone')}
      draft={draft}
      newItem={{ name: '', dueDate: null }}
      canEdit={project.permissions.manage}
      isSaving={save.isPending}
      renderFields={(row, change) => (
        <TextInput
          type="date"
          aria-label={t('tasks.fields.dueDate')}
          value={row.dueDate ?? ''}
          onChange={(event) => change({ dueDate: event.target.value || null })}
          className="max-w-44"
        />
      )}
      onSave={() =>
        save.mutate({ version: project.version, items: draft.items }, { onSuccess: draft.reset })
      }
    />
  );
}
