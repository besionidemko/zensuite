/** Creates a project from its name. The key is suggested and can be changed. */
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ColorName, PersonReference } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, Notice, TextArea, TextInput } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { ColorField } from '../../components/color-field.tsx';
import { PersonField } from '../../components/person-field.tsx';
import { useCurrentUser } from '../../api/current-user.ts';
import { useCreateProject } from './projects-api.ts';
import { suggestProjectKey } from './suggest-project-key.ts';

const MAXIMUM_NAME_LENGTH = 100;
const MAXIMUM_KEY_LENGTH = 10;
const KEY_PATTERN = '[A-Za-z][A-Za-z0-9]{1,9}';

type KeyFieldProps = { value: string; isTaken: boolean; onChange: (key: string) => void };

function KeyField({ value, isTaken, onChange }: KeyFieldProps) {
  const { t } = useTranslation();
  return (
    <Field
      label={t('projects.key')}
      help={t('projects.keyHelp', { example: `${value || 'ZEN'}-12` })}
      error={isTaken ? t('errors.project_key_taken') : undefined}
    >
      {(control) => (
        <TextInput
          {...control}
          required
          pattern={KEY_PATTERN}
          maxLength={MAXIMUM_KEY_LENGTH}
          title={t('projects.keyRule')}
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="uppercase"
        />
      )}
    </Field>
  );
}

export function CreateProjectDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const createProject = useCreateProject();
  const { id, fullName } = useCurrentUser();
  const [name, setName] = useState('');
  const [chosenKey, setChosenKey] = useState<string>();
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<ColorName>('blue');
  const [lead, setLead] = useState<PersonReference>({ id, fullName });
  const errorCode = createProject.error && apiErrorCodeOf(createProject.error);
  const key = chosenKey ?? suggestProjectKey(name);

  function create() {
    createProject.mutate(
      { name, key, description, color, leadId: lead.id },
      {
        onSuccess: (project) => {
          onClose();
          void navigate({
            to: '/projects/$projectKey/board',
            params: { projectKey: project.key },
          });
        },
      },
    );
  }

  return (
    <Dialog title={t('projects.create')} closeLabel={t('common.close')} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          create();
        }}
      >
        <Field label={t('common.name')}>
          {(control) => (
            <TextInput
              {...control}
              required
              autoFocus
              maxLength={MAXIMUM_NAME_LENGTH}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <KeyField value={key} isTaken={errorCode === 'project_key_taken'} onChange={setChosenKey} />
        <Field label={t('common.description')}>
          {(control) => (
            <TextArea
              {...control}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-4">
          <PersonField label={t('projects.lead')} person={lead} onChange={setLead} />
          <ColorField label={t('common.color')} value={color} onChange={setColor} />
        </div>
        {errorCode && errorCode !== 'project_key_taken' && (
          <Notice tone="danger">{t(`errors.${errorCode}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={createProject.isPending}>
            {t('projects.create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
