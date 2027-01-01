/** Starts a timer. When one is running already, that one is recorded first. */
import { Play } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RecordedWork } from '@zensuite/contracts';
import { Button, Checkbox, Field, iconSize, TextInput } from '@zensuite/ui';
import { WorkField } from '../time/work-field.tsx';
import { useTimerCommand } from './use-timer.ts';

const MAXIMUM_NOTE_LENGTH = 500;

type StartTimerFormProps = { label: string; isBillableByDefault: boolean; onStarted: () => void };

export function StartTimerForm({ label, isBillableByDefault, onStarted }: StartTimerFormProps) {
  const { t } = useTranslation();
  const command = useTimerCommand();
  const [work, setWork] = useState<RecordedWork>();
  const [note, setNote] = useState('');
  const [isBillable, setIsBillable] = useState(isBillableByDefault);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!work) return;
        command.mutate({ type: 'start', work, note, isBillable }, { onSuccess: onStarted });
      }}
    >
      <WorkField label={label} work={work} onChange={setWork} />
      {work && (
        <>
          <Field label={t('time.note')}>
            {(control) => (
              <TextInput
                {...control}
                maxLength={MAXIMUM_NOTE_LENGTH}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            )}
          </Field>
          <Checkbox
            label={t('time.billable')}
            checked={isBillable}
            onCheckedChange={setIsBillable}
          />
        </>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={!work}
        isBusy={command.isPending}
        icon={<Play aria-hidden size={iconSize.small} />}
      >
        {t('timer.start')}
      </Button>
    </form>
  );
}
