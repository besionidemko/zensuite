/** Goal, time left and progress of the sprint that a board is showing. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Meter } from '@zensuite/ui';
import { openSprintsQuery } from '../../api/sprints.ts';
import { describeShare } from './measures.ts';
import { SprintDates } from './sprint-dates.tsx';

export function SprintStrip({ projectKey, sprintId }: { projectKey: string; sprintId: string }) {
  const { t } = useTranslation();
  const { data } = useQuery(openSprintsQuery(projectKey));
  const sprint = data?.find(({ id }) => id === sprintId);
  if (!sprint) return null;
  const { scope, done } = sprint;
  // Teams that do not use points still see how far they are.
  const measure = scope.points > 0 ? 'points' : 'tasks';
  const progress = describeShare(done, scope, measure, t);
  return (
    <section
      aria-label={sprint.name}
      className="flex flex-wrap items-center gap-x-6 gap-y-1 border-y border-line py-2"
    >
      <div className="flex min-w-0 flex-1 basis-60 flex-wrap items-baseline gap-x-3">
        <h2 className="font-semibold">{sprint.name}</h2>
        <span className="text-sm text-ink-muted">
          <SprintDates sprint={sprint} isRunning={sprint.status === 'active'} />
        </span>
        {sprint.goal && <p className="w-full break-words text-ink-muted">{sprint.goal}</p>}
      </div>
      <div className="flex w-full flex-col gap-1.5 sm:w-52">
        <span className="text-sm tabular-nums">{progress}</span>
        <Meter
          label={t('sprints.series.done')}
          value={done[measure]}
          maximum={scope[measure]}
          valueText={progress}
        />
      </div>
    </section>
  );
}
