/** Records time by hand, or changes and deletes one entry. */
import type { QueryKey } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatDuration,
  MAXIMUM_MINUTES_PER_DAY,
  parseDuration,
  type RecordedWork,
  type TimeEntry,
} from '@zensuite/contracts';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  Field,
  Notice,
  TextInput,
  useToast,
} from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { WorkField } from '../time/work-field.tsx';
import { targetOf } from '../time/work.ts';
import { useEntryCommand } from './week-changes.ts';

const MAXIMUM_NOTE_LENGTH = 500;

type EntryValues = {
  work: RecordedWork | undefined;
  day: string;
  duration: string;
  note: string;
  isBillable: boolean;
};

export type EntryDialogProps = {
  /** Left out for a new entry. */
  entry?: TimeEntry;
  day: string;
  isBillableByDefault: boolean;
  weekKey: QueryKey;
  onClose: () => void;
};

function valuesOf({ entry, day, isBillableByDefault }: EntryDialogProps): EntryValues {
  if (!entry)
    return { work: undefined, day, duration: '', note: '', isBillable: isBillableByDefault };
  const { note, isBillable, minutes } = entry;
  return { work: entry, day: entry.day, duration: formatDuration(minutes), note, isBillable };
}

function readDuration(text: string) {
  const minutes = parseDuration(text) ?? 0;
  return minutes >= 1 && minutes <= MAXIMUM_MINUTES_PER_DAY ? minutes : undefined;
}

type EntryFieldsProps = {
  values: EntryValues;
  isDurationWrong: boolean;
  onChange: (changes: Partial<EntryValues>) => void;
};

function EntryFields({ values, isDurationWrong, onChange }: EntryFieldsProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  return (
    <>
      <WorkField
        label={t('time.work')}
        work={values.work}
        onChange={(work) => onChange({ work })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('time.date')}>
          {(control) => (
            <TextInput
              {...control}
              type="date"
              required
              max={format.today()}
              value={values.day}
              onChange={(event) => onChange({ day: event.target.value })}
            />
          )}
        </Field>
        <Field
          label={t('time.duration')}
          help={t('time.durationHelp')}
          error={isDurationWrong ? t('time.durationWrong') : undefined}
        >
          {(control) => (
            <TextInput
              {...control}
              required
              autoComplete="off"
              value={values.duration}
              onChange={(event) => onChange({ duration: event.target.value })}
            />
          )}
        </Field>
      </div>
      <Field label={t('time.note')}>
        {(control) => (
          <TextInput
            {...control}
            maxLength={MAXIMUM_NOTE_LENGTH}
            value={values.note}
            onChange={(event) => onChange({ note: event.target.value })}
          />
        )}
      </Field>
      <Checkbox
        label={t('time.billable')}
        checked={values.isBillable}
        onCheckedChange={(isBillable) => onChange({ isBillable })}
      />
    </>
  );
}

/** The toast after deleting offers to record the same time again. */
function useDeleteEntry({ entry, weekKey, onClose }: EntryDialogProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const command = useEntryCommand(weekKey);
  if (!entry) return undefined;
  const { id, day, minutes, note, isBillable } = entry;
  const undo = () =>
    command.mutate({
      type: 'create',
      body: { ...targetOf(entry), day, minutes, note, isBillable },
    });
  const remove = () =>
    command.mutate(
      { type: 'delete', id },
      {
        onSuccess: () => {
          showToast({
            text: t('timesheet.entryDeleted'),
            action: { label: t('common.undo'), onSelect: undo },
          });
          onClose();
        },
      },
    );
  return { remove, error: command.error, isPending: command.isPending };
}

export function EntryDialog(props: EntryDialogProps) {
  const { entry, weekKey, onClose } = props;
  const { t } = useTranslation();
  const command = useEntryCommand(weekKey);
  const deletion = useDeleteEntry(props);
  const [values, setValues] = useState(() => valuesOf(props));
  const [isDurationWrong, setIsDurationWrong] = useState(false);
  const error = command.error ?? deletion?.error;

  function save() {
    const { work, day, note, isBillable } = values;
    const minutes = readDuration(values.duration);
    setIsDurationWrong(minutes === undefined);
    if (!work || minutes === undefined) return;
    const body = { day, minutes, note, isBillable };
    command.mutate(
      entry
        ? {
            type: 'update',
            id: entry.id,
            // Time stays on work the person has left, as long as they do not change it.
            body: { ...body, ...(work !== entry && { work: targetOf(work) }) },
          }
        : { type: 'create', body: { ...body, ...targetOf(work) } },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog
      title={t(entry ? 'timesheet.editEntry' : 'timesheet.addEntry')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <EntryFields
          values={values}
          isDurationWrong={isDurationWrong}
          onChange={(changes) => setValues({ ...values, ...changes })}
        />
        {error && <Notice tone="danger">{t(`errors.${apiErrorCodeOf(error)}`)}</Notice>}
        <DialogActions>
          {deletion && (
            <Button
              variant="quiet"
              className="sm:mr-auto"
              isBusy={deletion.isPending}
              onClick={deletion.remove}
            >
              {t('common.delete')}
            </Button>
          )}
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!values.work}
            isBusy={command.isPending}
          >
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
