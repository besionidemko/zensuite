/** The sprints that run in the person's projects, each with its progress. */
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { ActiveSprint } from '@zensuite/contracts';
import { Meter } from '@zensuite/ui';
import { describeShare } from '../sprints/measures.ts';
import { SprintDates } from '../sprints/sprint-dates.tsx';

function SprintLink({ sprint }: { sprint: ActiveSprint }) {
  const { t } = useTranslation();
  const { projectKey, projectName, name, scope, done } = sprint;
  const measure = scope.points > 0 ? 'points' : 'tasks';
  const progress = describeShare(done, scope, measure, t);
  return (
    <Link
      to="/projects/$projectKey/board"
      params={{ projectKey }}
      search={{ sprint: sprint.id }}
      className="flex flex-col gap-1.5 rounded-md px-2 py-2 transition-colors hover:bg-surface-hover"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate">
          {name} · {projectName}
        </span>
        <span className="shrink-0 text-sm text-ink-muted tabular-nums">{progress}</span>
      </span>
      <Meter
        label={t('sprints.series.done')}
        value={done[measure]}
        maximum={scope[measure]}
        valueText={progress}
      />
      <span className="text-sm text-ink-muted">
        <SprintDates sprint={sprint} isRunning />
      </span>
    </Link>
  );
}

export function SprintLinks({ sprints }: { sprints: readonly ActiveSprint[] }) {
  return (
    <ul className="pt-1">
      {sprints.map((sprint) => (
        <li key={sprint.id}>
          <SprintLink sprint={sprint} />
        </li>
      ))}
    </ul>
  );
}
