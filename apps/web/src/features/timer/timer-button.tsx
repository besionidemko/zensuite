/** The timer in the header, on every page: how long it has been running, and its controls. */
import { useQuery } from '@tanstack/react-query';
import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration, LONG_TIMER_MINUTES, type TimerState } from '@zensuite/contracts';
import { iconButtonClasses, iconSize, Popover } from '@zensuite/ui';
import { timerQuery } from '../../api/time.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { useNow } from '../time/use-now.ts';
import { nameOfWork } from '../time/work.ts';
import { LongTimerDialog } from './long-timer-dialog.tsx';
import { RunningTimerPanel } from './running-timer-panel.tsx';
import { StartTimerForm } from './start-timer-form.tsx';
import { onOpenTimer } from './open-timer.ts';

const MINUTE = 60_000;

function TimerPanel({ state, minutes, onStarted }: PanelProps) {
  const { t } = useTranslation();
  const { timer, isBillableByDefault } = state;
  return (
    <div className="flex flex-col gap-5 p-4">
      {timer && <RunningTimerPanel key={timer.startedAt} timer={timer} minutes={minutes} />}
      <div className={timer ? 'border-t border-line pt-4' : ''}>
        <StartTimerForm
          key={timer?.startedAt ?? 'none'}
          label={t(timer ? 'timer.startOther' : 'timer.question')}
          isBillableByDefault={isBillableByDefault}
          onStarted={onStarted}
        />
      </div>
    </div>
  );
}
type PanelProps = { state: TimerState; minutes: number; onStarted: () => void };

export function TimerButton() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { data, error, refetch } = useQuery(timerQuery);
  const now = useNow();
  useEffect(() => onOpenTimer(() => setIsOpen(true)), []);

  const timer = data?.timer;
  // A clock that is a little behind the server's must not show less than nothing.
  const minutes = timer ? Math.max(0, Math.floor((now - Date.parse(timer.startedAt)) / MINUTE)) : 0;
  const time = formatDuration(minutes);

  function renderPanel() {
    if (data)
      return <TimerPanel state={data} minutes={minutes} onStarted={() => setIsOpen(false)} />;
    if (error) return <PageError error={error} reset={() => void refetch()} />;
    return <LinesSkeleton lines={3} />;
  }

  return (
    <>
      <Popover
        label={t('timer.title')}
        align="end"
        open={isOpen}
        onOpenChange={setIsOpen}
        trigger={
          <button
            type="button"
            aria-label={
              timer ? t('timer.openRunning', { time, work: nameOfWork(timer) }) : t('timer.open')
            }
            className={
              timer
                ? 'inline-flex h-control items-center gap-2 rounded-md bg-surface-selected px-2.5 font-medium whitespace-nowrap text-accent-ink tabular-nums'
                : iconButtonClasses()
            }
          >
            <Timer aria-hidden size={iconSize.medium} className="shrink-0" />
            {timer && time}
          </button>
        }
      >
        <div className="w-88 max-w-[calc(100vw-1rem)]">{renderPanel()}</div>
      </Popover>
      {timer && minutes >= LONG_TIMER_MINUTES && (
        <LongTimerDialog key={timer.startedAt} timer={timer} minutes={minutes} />
      )}
    </>
  );
}
