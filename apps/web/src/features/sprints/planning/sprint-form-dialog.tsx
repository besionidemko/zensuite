/** Creates a sprint or changes the plan of one. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint, SaveSprint } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, Notice, TextArea, TextInput } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { addDays } from '../../../plan-dates.ts';
import { useSprintCommand } from '../sprints-api.ts';
import { MAXIMUM_LENGTH_IN_DAYS } from '../suggest-sprint.ts';

const MAXIMUM_NAME_LENGTH = 60;
const MAXIMUM_GOAL_LENGTH = 500;

type SprintFormDialogProps = {
  projectKey: string;
  /** Left out for a new sprint. */
  sprint?: OpenSprint;
  initial: SaveSprint;
  onClose: () => void;
};

type SprintDateFieldsProps = {
  values: SaveSprint;
  isStartFixed: boolean;
  onChange: (changes: Partial<SaveSprint>) => void;
};

function SprintDateFields({ values, isStartFixed, onChange }: SprintDateFieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field label={t('sprints.start')}>
        {(control) => (
          <TextInput
            {...control}
            type="date"
            required
            disabled={isStartFixed}
            value={values.startDate}
            onChange={(event) => onChange({ startDate: event.target.value })}
          />
        )}
      </Field>
      <Field label={t('sprints.end')}>
        {(control) => (
          <TextInput
            {...control}
            type="date"
            required
            min={values.startDate}
            {...(values.startDate && {
              max: addDays(values.startDate, MAXIMUM_LENGTH_IN_DAYS),
            })}
            value={values.endDate}
            onChange={(event) => onChange({ endDate: event.target.value })}
          />
        )}
      </Field>
    </div>
  );
}

export function SprintFormDialog({ projectKey, sprint, initial, onClose }: SprintFormDialogProps) {
  const { t } = useTranslation();
  const command = useSprintCommand(projectKey, onClose);
  const [values, setValues] = useState(initial);
  const title = sprint ? t('sprints.edit') : t('sprints.create');
  const change = (changes: Partial<SaveSprint>) => setValues({ ...values, ...changes });

  function save() {
    command.mutate(
      sprint
        ? {
            type: 'update',
            sprintId: sprint.id,
            body: { version: sprint.version, sprint: values },
          }
        : { type: 'create', body: values },
    );
  }

  return (
    <Dialog title={title} closeLabel={t('common.close')} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label={t('common.name')}>
          {(control) => (
            <TextInput
              {...control}
              required
              autoFocus
              maxLength={MAXIMUM_NAME_LENGTH}
              value={values.name}
              onChange={(event) => change({ name: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('sprints.goal')} help={t('sprints.goalHelp')}>
          {(control) => (
            <TextArea
              {...control}
              rows={2}
              maxLength={MAXIMUM_GOAL_LENGTH}
              value={values.goal}
              onChange={(event) => change({ goal: event.target.value })}
            />
          )}
        </Field>
        <SprintDateFields
          values={values}
          isStartFixed={sprint?.status === 'active'}
          onChange={change}
        />
        {command.error && (
          <Notice tone="danger">{t(`errors.${apiErrorCodeOf(command.error)}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={command.isPending}>
            {sprint ? t('common.save') : t('sprints.create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
