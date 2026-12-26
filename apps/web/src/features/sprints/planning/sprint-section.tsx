/** One open sprint while planning: its facts, its capacity and the tasks in it. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint, ProjectDetail } from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';
import { describeWork } from '../measures.ts';
import { SprintDates } from '../sprint-dates.tsx';
import { SprintActions } from './sprint-actions.tsx';
import { SprintCapacity } from './sprint-capacity.tsx';

type SprintSectionProps = {
  project: ProjectDetail;
  sprint: OpenSprint;
  showsCapacity: boolean;
  /** The list of tasks. */
  children: ReactNode;
};

function SprintTotals({ sprint }: { sprint: OpenSprint }) {
  const { t } = useTranslation();
  const inWords = (work: OpenSprint['scope']) =>
    [
      describeWork(work, 'tasks', t),
      describeWork(work, 'points', t),
      describeWork(work, 'minutes', t),
    ].join(' · ');
  return (
    <p className="text-sm text-ink-muted tabular-nums">
      {inWords(sprint.scope)}
      {sprint.committed && (
        <>
          <br />
          {t('sprints.committedWork', { work: inWords(sprint.committed) })}
          {sprint.addedTasks > 0 && ` · ${t('sprints.addedCount', { count: sprint.addedTasks })}`}
        </>
      )}
    </p>
  );
}

export function SprintSection({ project, sprint, showsCapacity, children }: SprintSectionProps) {
  const { t } = useTranslation();
  const isActive = sprint.status === 'active';
  return (
    <section aria-label={sprint.name} className="flex flex-col gap-2 border-b border-line pb-5">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-0.5">
          <div className="flex min-h-control flex-wrap items-center gap-x-2">
            <h2 className="font-semibold break-words">{sprint.name}</h2>
            <Badge tone={isActive ? 'accent' : 'neutral'}>
              {t(`sprints.statuses.${sprint.status}`)}
            </Badge>
            <span className="text-sm text-ink-muted">
              <SprintDates sprint={sprint} isRunning={isActive} />
            </span>
          </div>
          {sprint.goal && <p className="max-w-prose break-words">{sprint.goal}</p>}
          <SprintTotals sprint={sprint} />
        </div>
        <SprintActions project={project} sprint={sprint} />
      </header>
      <SprintCapacity sprint={sprint} isOpenAtFirst={showsCapacity} />
      {children}
    </section>
  );
}
