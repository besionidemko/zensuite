/** Asks about a timer that has been running for so long that it was probably forgotten. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration, type RunningTimer } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, TextInput } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { fromLocalMoment, toLocalMoment } from '../../i18n/local-moment.ts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { nameOfWork } from '../time/work.ts';
import { useTimerCommand } from './use-timer.ts';

/** Remembers the answer, so the same timer is asked about only once in this browser. */
const CONFIRMED_KEY = 'zensuite.confirmed-timer';

export function LongTimerDialog({ timer, minutes }: { timer: RunningTimer; minutes: number }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { timeZone } = useCurrentUser().preferences;
  const command = useTimerCommand();
  const { startedAt } = timer;
  const [isAnswered, setIsAnswered] = useState(
    () => localStorage.getItem(CONFIRMED_KEY) === startedAt,
  );
  const [end, setEnd] = useState(() => toLocalMoment(new Date(startedAt), timeZone));
  const [isWrong, setIsWrong] = useState(false);
  if (isAnswered) return null;

  function confirm() {
    localStorage.setItem(CONFIRMED_KEY, startedAt);
    setIsAnswered(true);
  }

  function stopAt() {
    const endedAt = fromLocalMoment(end, timeZone);
    const isPossible = endedAt > new Date(startedAt) && endedAt <= new Date();
    setIsWrong(!isPossible);
    if (isPossible) command.mutate({ type: 'stop', endedAt: endedAt.toISOString() });
  }

  return (
    <Dialog
      title={t('timer.longTitle', { time: formatDuration(minutes) })}
      description={t('timer.longDescription', {
        start: format.dateTime(startedAt),
        work: nameOfWork(timer),
      })}
      closeLabel={t('common.close')}
      onClose={() => setIsAnswered(true)}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          stopAt();
        }}
      >
        <Field label={t('timer.endedAt')} error={isWrong ? t('timer.endWrong') : undefined}>
          {(control) => (
            <TextInput
              {...control}
              type="datetime-local"
              required
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          )}
        </Field>
        <DialogActions>
          <Button variant="quiet" onClick={() => command.mutate({ type: 'discard' })}>
            {t('timer.discard')}
          </Button>
          <Button onClick={confirm}>{t('timer.stillWorking')}</Button>
          <Button type="submit" variant="primary" isBusy={command.isPending}>
            {t('timer.stopThen')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
