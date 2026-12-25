/** Statuses of a project, in the order work passes through them. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { statusCategories, type ProjectDetail, type WorkflowStatus } from '@zensuite/contracts';
import { Field, Notice, Select, TextInput } from '@zensuite/ui';
import { ListEditor } from './list-editor.tsx';
import { useSaveSettingsList } from './project-settings-api.ts';
import { useListDraft } from './use-list-draft.ts';

const MAXIMUM_LIMIT = 999;

type EditedStatus = Omit<WorkflowStatus, 'id'> & { id?: string };

type StatusFieldsProps = {
  status: EditedStatus;
  onChange: (changes: Partial<EditedStatus>) => void;
};

function StatusFields({ status, onChange }: StatusFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Select
        aria-label={t('tasks.fields.category')}
        value={status.category}
        options={statusCategories.map((category) => ({
          value: category,
          label: t(`tasks.categories.${category}`),
        }))}
        onValueChange={(category) => onChange({ category })}
        className="max-w-40"
      />
      <TextInput
        type="number"
        min={1}
        max={MAXIMUM_LIMIT}
        aria-label={t('projectSettings.wipLimit')}
        title={t('projectSettings.wipLimit')}
        placeholder={t('projectSettings.noLimit')}
        value={status.wipLimit ?? ''}
        onChange={(event) =>
          onChange({ wipLimit: event.target.value ? Number(event.target.value) : null })
        }
        className="max-w-28"
      />
    </>
  );
}

export function WorkflowSettings({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const draft = useListDraft<EditedStatus>(project.statuses);
  const save = useSaveSettingsList(project.key, 'workflow');
  const [chosenReplacements, setChosenReplacements] = useState<Record<string, string>>({});

  const kept = project.statuses.filter(({ id }) => draft.items.some((item) => item.id === id));
  const removed = project.statuses.filter((status) => !kept.includes(status));
  /** Tasks move to the status people chose, else to one that means the same. */
  function replacementFor({ id, category }: WorkflowStatus) {
    const chosen = kept.find((status) => status.id === chosenReplacements[id]);
    return chosen ?? kept.find((status) => status.category === category) ?? kept[0];
  }

  const categories = draft.items.map(({ category }) => category);
  const isUsable = categories.includes('to_do') && categories.includes('done');

  function saveWorkflow() {
    if (!isUsable) return;
    const replacements = Object.fromEntries(
      removed.map((status) => [status.id, replacementFor(status)?.id ?? '']),
    );
    save.mutate(
      { version: project.version, statuses: draft.items, replacements },
      { onSuccess: draft.reset },
    );
  }

  return (
    <ListEditor
      isOrdered
      title={t('projectSettings.workflow')}
      description={t('projectSettings.workflowDescription')}
      addLabel={t('projectSettings.addStatus')}
      draft={draft}
      newItem={{ name: '', category: 'in_progress', wipLimit: null }}
      canEdit={project.permissions.manage}
      isSaving={save.isPending}
      renderFields={(status, change) => <StatusFields status={status} onChange={change} />}
      onSave={saveWorkflow}
    >
      {!isUsable && <Notice tone="warning">{t('projectSettings.needsBasicStatuses')}</Notice>}
      {removed.map((status) => (
        <Field key={status.id} label={t('projectSettings.moveTasksFrom', { name: status.name })}>
          {(control) => (
            <Select
              {...control}
              value={replacementFor(status)?.id ?? ''}
              options={kept.map(({ id, name }) => ({ value: id, label: name }))}
              onValueChange={(id) =>
                setChosenReplacements((current) => ({ ...current, [status.id]: id }))
              }
              className="max-w-64"
            />
          )}
        </Field>
      ))}
    </ListEditor>
  );
}
