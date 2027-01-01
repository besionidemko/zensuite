/** Starts, changes and stops the one running timer, and says what happened to it. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  formatDuration,
  type RecordedWork,
  type TimerState,
  type UpdateTimer,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { timerQuery, WEEKS_KEY } from '../../api/time.ts';
import { nameOfWork, targetOf } from '../time/work.ts';

export type TimerCommand =
  | { type: 'start'; work: RecordedWork; note?: string; isBillable?: boolean }
  | { type: 'update'; changes: UpdateTimer }
  | { type: 'stop'; endedAt?: string }
  | { type: 'discard' };

function send(command: TimerCommand) {
  switch (command.type) {
    case 'start': {
      const { work, note, isBillable } = command;
      const body = { ...targetOf(work), note, isBillable };
      return fetchData<TimerState>('/timer', { method: 'POST', body });
    }
    case 'update':
      return fetchData<TimerState>('/timer', { method: 'PATCH', body: command.changes });
    case 'stop':
      return fetchData<TimerState>('/timer/stop', {
        method: 'POST',
        body: { endedAt: command.endedAt },
      });
    case 'discard':
      return fetchData<TimerState>('/timer', { method: 'DELETE' });
  }
}

export function useTimerCommand() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToast();

  /** Nothing for changes that are visible where they were made. */
  function describe({ type }: TimerCommand, { timer, stopped }: TimerState) {
    if (type === 'update') return undefined;
    if (type === 'discard') return t('timer.discarded');
    const work = timer ? nameOfWork(timer) : '';
    if (!stopped) return t('timer.started', { work });
    if (stopped.minutes === 0) {
      return type === 'start' ? t('timer.started', { work }) : t('timer.tooShort');
    }
    const time = formatDuration(stopped.minutes);
    const previous = nameOfWork(stopped);
    return type === 'start'
      ? t('timer.stoppedAndStarted', { time, previous, work })
      : t('timer.recorded', { time, work: previous });
  }

  return useMutation({
    mutationFn: send,
    onSuccess: (state, command) => {
      queryClient.setQueryData(timerQuery.queryKey, state);
      if (state.stopped) void queryClient.invalidateQueries({ queryKey: WEEKS_KEY });
      const text = describe(command, state);
      if (text) showToast({ text });
    },
    onError: (error) => {
      showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });
      void queryClient.invalidateQueries({ queryKey: timerQuery.queryKey });
    },
  });
}
