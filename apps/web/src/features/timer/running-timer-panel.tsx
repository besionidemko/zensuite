/** The running timer: what it is for, since when, and how to end it. */
import { Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDuration, type RunningTimer } from '@zensuite/contracts';
import { Button, Checkbox, Field, iconSize, TextInput } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { useInlineEdit } from '../../use-inline-edit.ts';
import { WorkLabel } from '../time/work-label.tsx';
import { useTimerCommand } from './use-timer.ts';

const MAXIMUM_NOTE_LENGTH = 500;

export function RunningTimerPanel({ timer, minutes }: { timer: RunningTimer; minutes: number }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const command = useTimerCommand();
  const { fieldProps } = useInlineEdit({
    value: timer.note,
    onSave: (note) => command.mutate({ type: 'update', changes: { note } }),
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <WorkLabel work={timer} isTwoLines />
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-xl font-semibold tabular-nums">{formatDuration(minutes)}</span>
          <span className="text-sm text-ink-muted">
            {t('timer.startedAt', { time: format.time(timer.startedAt) })}
          </span>
        </span>
      </div>
      <Field label={t('time.note')}>
        {(control) => <TextInput {...control} {...fieldProps} maxLength={MAXIMUM_NOTE_LENGTH} />}
      </Field>
      <Checkbox
        label={t('time.billable')}
        checked={timer.isBillable}
        onCheckedChange={(isBillable) =>
          command.mutate({ type: 'update', changes: { isBillable } })
        }
      />
      <div className="flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          isBusy={command.isPending && command.variables.type === 'stop'}
          icon={<Square aria-hidden size={iconSize.small} />}
          onClick={() => command.mutate({ type: 'stop' })}
        >
          {t('timer.stop')}
        </Button>
        <Button variant="quiet" onClick={() => command.mutate({ type: 'discard' })}>
          {t('timer.discard')}
        </Button>
      </div>
    </div>
  );
}
