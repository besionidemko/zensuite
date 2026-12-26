/** Every task that was part of a completed sprint and what became of it. */
import { useTranslation } from 'react-i18next';
import type { ReportedTask, SprintOutcome } from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';
import { hoursText } from '../measures.ts';

const outcomeTones: Record<SprintOutcome, 'success' | 'warning' | 'neutral'> = {
  completed: 'success',
  unfinished: 'warning',
  cancelled: 'neutral',
  removed: 'neutral',
};

const smallColumn = 'hidden w-24 pr-3 text-right tabular-nums md:table-cell';

function TaskRow({ task }: { task: ReportedTask }) {
  const { t } = useTranslation();
  return (
    <tr className="h-row border-b border-line">
      <td className="py-1.5 pr-3">
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="text-sm text-ink-muted tabular-nums">{task.key}</span>
          <span className="min-w-0 break-words">{task.title}</span>
          {task.wasAdded && <Badge tone="warning">{t('sprints.addedLater')}</Badge>}
        </span>
      </td>
      <td className="hidden w-44 truncate pr-3 md:table-cell">
        {task.assignee ?? <span className="text-ink-muted">{t('tasks.unassigned')}</span>}
      </td>
      <td className={smallColumn}>{task.points}</td>
      <td className={smallColumn}>
        {task.estimateMinutes !== null && hoursText(task.estimateMinutes)}
      </td>
      <td className="w-28 text-right">
        <Badge tone={outcomeTones[task.outcome]}>{t(`sprints.outcomes.${task.outcome}`)}</Badge>
      </td>
    </tr>
  );
}

export function ReportedTasks({ tasks }: { tasks: readonly ReportedTask[] }) {
  const { t } = useTranslation();
  if (tasks.length === 0) return <p className="text-ink-muted">{t('sprints.report.noTasks')}</p>;
  return (
    <table aria-label={t('sprints.report.tasks')} className="w-full table-fixed text-left">
      <thead>
        <tr className="h-9 border-b border-line text-sm text-ink-muted [&>th]:font-medium">
          <th scope="col">{t('sprints.report.task')}</th>
          <th scope="col" className="hidden w-44 md:table-cell">
            {t('tasks.fields.assignee')}
          </th>
          <th scope="col" className={smallColumn}>
            {t('tasks.fields.points')}
          </th>
          <th scope="col" className={smallColumn}>
            {t('tasks.fields.estimate')}
          </th>
          <th scope="col" className="w-28 text-right">
            {t('sprints.report.outcome')}
          </th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <TaskRow key={task.key} task={task} />
        ))}
      </tbody>
    </table>
  );
}
