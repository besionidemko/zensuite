/** Name, description, state and dates of a project. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { projectStatuses, type ProjectDetail } from '@zensuite/contracts';
import { Button, Field, Select, TextArea, TextInput } from '@zensuite/ui';
import { ColorField } from '../../components/color-field.tsx';
import { useUpdateProject } from './project-settings-api.ts';

const MAXIMUM_NAME_LENGTH = 100;
const MAXIMUM_DESCRIPTION_LENGTH = 2000;

type Changes = Partial<
  Pick<
    ProjectDetail,
    'name' | 'client' | 'description' | 'status' | 'color' | 'startDate' | 'endDate'
  >
>;

type FieldsProps = { values: ProjectDetail; onChange: (changes: Changes) => void };

function ProjectTexts({ values, onChange }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Field label={t('common.name')}>
        {(control) => (
          <TextInput
            {...control}
            required
            maxLength={MAXIMUM_NAME_LENGTH}
            value={values.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        )}
      </Field>
      <Field label={t('projects.client')}>
        {(control) => (
          <TextInput
            {...control}
            maxLength={MAXIMUM_NAME_LENGTH}
            value={values.client ?? ''}
            onChange={(event) => onChange({ client: event.target.value || null })}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <Field label={t('common.description')}>
          {(control) => (
            <TextArea
              {...control}
              maxLength={MAXIMUM_DESCRIPTION_LENGTH}
              value={values.description}
              onChange={(event) => onChange({ description: event.target.value })}
            />
          )}
        </Field>
      </div>
    </>
  );
}

function ProjectDates({ values, onChange }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Field label={t('tasks.fields.startDate')}>
        {(control) => (
          <TextInput
            {...control}
            type="date"
            max={values.endDate ?? undefined}
            value={values.startDate ?? ''}
            onChange={(event) => onChange({ startDate: event.target.value || null })}
          />
        )}
      </Field>
      <Field label={t('projects.endDate')}>
        {(control) => (
          <TextInput
            {...control}
            type="date"
            min={values.startDate ?? undefined}
            value={values.endDate ?? ''}
            onChange={(event) => onChange({ endDate: event.target.value || null })}
          />
        )}
      </Field>
    </>
  );
}

export function DetailsSettings({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const updateProject = useUpdateProject(project.key);
  /** Only what was changed here, so the rest keeps following changes by others. */
  const [changes, setChanges] = useState<Changes>({});
  const values = { ...project, ...changes };
  const change = (next: Changes) => setChanges((current) => ({ ...current, ...next }));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        updateProject.mutate(
          { ...changes, version: project.version },
          { onSuccess: () => setChanges({}) },
        );
      }}
    >
      <fieldset
        disabled={!project.permissions.manage}
        aria-label={t('projectSettings.details')}
        className="grid max-w-2xl gap-4 pb-6 sm:grid-cols-2"
      >
        <ProjectTexts values={values} onChange={change} />
        <Field label={t('projects.status')}>
          {(control) => (
            <Select
              {...control}
              value={values.status}
              options={projectStatuses.map((status) => ({
                value: status,
                label: t(`projects.statuses.${status}`),
              }))}
              onValueChange={(status) => change({ status })}
            />
          )}
        </Field>
        <ColorField
          label={t('common.color')}
          value={values.color}
          onChange={(color) => change({ color })}
        />
        <ProjectDates values={values} onChange={change} />
        {Object.keys(changes).length > 0 && (
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" variant="primary" isBusy={updateProject.isPending}>
              {t('common.save')}
            </Button>
            <Button variant="quiet" onClick={() => setChanges({})}>
              {t('common.cancel')}
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  );
}
