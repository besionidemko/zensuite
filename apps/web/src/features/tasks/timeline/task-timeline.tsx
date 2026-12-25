/** Tasks as bars along a line of weeks, drawing only the rows in view. */
import { useVirtualizer } from '@tanstack/react-virtual';
import clsx from 'clsx';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { StatusCategory, TaskSummary } from '@zensuite/contracts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { TypeIcon } from '../components/task-icons.tsx';
import { TaskLink } from '../components/task-link.tsx';
import { barOf, mondaysIn, monthsIn, positionOf, type TimelineScale } from './timeline-scale.ts';

const ROW_HEIGHT = 40;

const barColors: Record<StatusCategory, string> = {
  backlog: 'bg-name-gray',
  to_do: 'bg-name-gray',
  in_progress: 'bg-accent',
  in_review: 'bg-name-orange',
  done: 'bg-name-green',
  cancelled: 'bg-line-control',
};

const startOf = (task: TaskSummary) => task.startDate ?? task.dueDate ?? '';
const percent = (value: number) => `${String(value)}%`;

function TimelineHeader({ scale }: { scale: TimelineScale }) {
  const format = useFormatters();
  return (
    <div aria-hidden className="relative h-12 flex-1 text-sm text-ink-muted">
      {monthsIn(scale).map((month) => (
        <span
          key={month}
          className="absolute top-0 pl-1 font-medium first-letter:uppercase"
          style={{ left: percent(positionOf(month, scale)) }}
        >
          {format.month(month)}
        </span>
      ))}
      {mondaysIn(scale).map((day) => (
        <span
          key={day}
          className="absolute bottom-1 pl-1 text-xs tabular-nums"
          style={{ left: percent(positionOf(day, scale)) }}
        >
          {Number(day.slice(-2))}
        </span>
      ))}
    </div>
  );
}

function TimelineRow({ task, scale }: { task: TaskSummary; scale: TimelineScale }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { left, width } = barOf(task, scale);
  const [first, last] = [task.startDate, task.dueDate].map((day) => day && format.shortDay(day));
  const dates = first && last ? `${first} – ${last}` : (first ?? last ?? '');
  return (
    <div className="flex h-10 items-center border-b border-line">
      <TaskLink
        taskKey={task.key}
        title={task.title}
        className="sticky left-0 z-10 flex h-full w-40 shrink-0 items-center gap-2 border-r border-line bg-surface-page px-2 hover:underline md:w-72"
      >
        <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
        <span className="hidden shrink-0 text-sm text-ink-muted tabular-nums md:inline">
          {task.key}
        </span>
        <span className="truncate">{task.title}</span>
        <span className="sr-only">
          {task.status.name}, {dates}
        </span>
      </TaskLink>
      <div aria-hidden className="relative h-full flex-1">
        <TaskLink
          taskKey={task.key}
          // The name beside the bar is the same link, so the keyboard needs only one of them.
          tabIndex={-1}
          title={`${task.title} · ${task.status.name} · ${dates}`}
          className={clsx(
            'absolute inset-y-2.5 min-w-2 rounded-sm',
            barColors[task.status.category],
          )}
          style={{ left: percent(left), width: percent(width) }}
        />
      </div>
    </div>
  );
}

type TaskTimelineProps = TimelineScale & { tasks: readonly TaskSummary[] };

export function TaskTimeline({ from, to, tasks }: TaskTimelineProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const today = useFormatters().today();
  const scale = { from, to };
  const ordered = useMemo(
    () => tasks.toSorted((first, second) => startOf(first).localeCompare(startOf(second))),
    [tasks],
  );
  const virtualizer = useVirtualizer({
    count: ordered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  return (
    <div
      ref={scrollRef}
      className="mb-4 min-h-0 flex-1 overflow-auto rounded-md border border-line"
    >
      <div className="min-w-220">
        <div className="sticky top-0 z-20 flex border-b border-line bg-surface-page">
          <span className="sticky left-0 z-10 flex w-40 shrink-0 items-end border-r border-line bg-surface-page px-2 pb-1 text-sm text-ink-muted md:w-72">
            {t('tasks.fields.title')}
          </span>
          <TimelineHeader scale={scale} />
        </div>
        <div className="relative" style={{ height: virtualizer.getTotalSize() }}>
          <ul aria-label={t('views.timeline')}>
            {virtualizer.getVirtualItems().map(({ index, start }) => {
              const task = ordered[index];
              return (
                task && (
                  <li
                    key={task.id}
                    className="absolute inset-x-0 top-0"
                    style={{ transform: `translateY(${String(start)}px)` }}
                  >
                    <TimelineRow task={task} scale={scale} />
                  </li>
                )
              );
            })}
          </ul>
          {today >= from && today <= to && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 left-40 md:left-72"
            >
              <span
                className="absolute inset-y-0 w-px bg-danger"
                style={{ left: percent(positionOf(today, scale)) }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
