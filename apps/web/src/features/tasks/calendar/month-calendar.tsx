/** One month of tasks: a grid on larger screens and a list of days on phones. */
import clsx from 'clsx';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { finishedCategories, type TaskSummary } from '@zensuite/contracts';
import { MessageState, Popover } from '@zensuite/ui';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { daysBetween, daysFrom, startOfMonth } from '../../../plan-dates.ts';
import { StatusIcon } from '../components/task-icons.tsx';
import { TaskLink } from '../components/task-link.tsx';

const DAYS_PER_WEEK = 7;
const VISIBLE_TASKS = 3;

type MonthCalendarProps = {
  month: string;
  from: string;
  to: string;
  tasks: readonly TaskSummary[];
};

/** Work without a due date appears on the day it starts. */
const dayOf = (task: TaskSummary) => task.dueDate ?? task.startDate ?? '';

function CalendarTask({ task }: { task: TaskSummary }) {
  const isFinished = finishedCategories.includes(task.status.category);
  return (
    <TaskLink
      taskKey={task.key}
      title={`${task.key} ${task.title}`}
      className="flex h-6 items-center gap-1 rounded-sm bg-surface-hover px-1 text-sm hover:bg-surface-selected pointer-coarse:h-9"
    >
      <StatusIcon category={task.status.category} label={task.status.name} />
      <span className={clsx('truncate', isFinished && 'text-ink-muted line-through')}>
        {task.title}
      </span>
    </TaskLink>
  );
}

function DayTasks({ day, tasks }: { day: string; tasks: TaskSummary[] }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const [isOpen, setIsOpen] = useState(false);
  const hiddenCount = tasks.length - VISIBLE_TASKS;
  return (
    <>
      {tasks.slice(0, VISIBLE_TASKS).map((task) => (
        <CalendarTask key={task.id} task={task} />
      ))}
      {hiddenCount > 0 && (
        <Popover
          label={format.longDay(day)}
          open={isOpen}
          onOpenChange={setIsOpen}
          trigger={
            <button
              type="button"
              className="h-6 rounded-sm px-1 text-left text-sm text-ink-muted hover:bg-surface-hover"
            >
              {t('calendar.more', { count: hiddenCount })}
            </button>
          }
        >
          <div className="flex w-72 flex-col gap-1 p-2">
            <p className="px-1 font-medium first-letter:uppercase">{format.longDay(day)}</p>
            {tasks.map((task) => (
              <CalendarTask key={task.id} task={task} />
            ))}
          </div>
        </Popover>
      )}
    </>
  );
}

export function MonthCalendar({ month, from, to, tasks }: MonthCalendarProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const today = format.today();
  const days = daysFrom(from, daysBetween(from, to) + 1);
  const tasksByDay = useMemo(() => Map.groupBy(tasks, dayOf), [tasks]);
  const busyDays = days.filter(
    (day) => startOfMonth(day) === month && (tasksByDay.get(day)?.length ?? 0) > 0,
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-4">
      <div className="hidden h-full min-h-160 flex-col md:flex">
        <div aria-hidden className="grid grid-cols-7 text-sm text-ink-muted">
          {days.slice(0, DAYS_PER_WEEK).map((day) => (
            <span key={day} className="px-2 pb-1 first-letter:uppercase">
              {format.weekday(day)}
            </span>
          ))}
        </div>
        <ol className="grid flex-1 auto-rows-fr grid-cols-7 border-t border-l border-line">
          {days.map((day) => (
            <li
              key={day}
              aria-label={format.longDay(day)}
              className={clsx(
                'flex min-w-0 flex-col gap-1 border-r border-b border-line p-1',
                startOfMonth(day) !== month && 'text-ink-muted',
              )}
            >
              <span
                aria-hidden
                className={clsx(
                  'flex size-6 items-center justify-center rounded-full text-sm tabular-nums',
                  day === today && 'bg-accent font-medium text-ink-on-accent',
                )}
              >
                {Number(day.slice(-2))}
              </span>
              <DayTasks day={day} tasks={tasksByDay.get(day) ?? []} />
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {busyDays.map((day) => (
          <section key={day} className="flex flex-col gap-1">
            <h2 className="font-medium first-letter:uppercase">{format.longDay(day)}</h2>
            {tasksByDay.get(day)?.map((task) => (
              <CalendarTask key={task.id} task={task} />
            ))}
          </section>
        ))}
        {busyDays.length === 0 && (
          <MessageState
            title={t('calendar.emptyTitle')}
            description={t('calendar.emptyDescription')}
          />
        )}
      </div>
    </div>
  );
}
