/** Compares the time each person has during a sprint with the time their tasks need. */
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDuration, type OpenSprint, type PersonCapacity } from '@zensuite/contracts';
import { Avatar, iconSize, Meter } from '@zensuite/ui';
import { describeWork } from '../measures.ts';

function PersonRow({ entry }: { entry: PersonCapacity }) {
  const { t } = useTranslation();
  const { person, availableMinutes, planned, unestimatedTasks } = entry;
  const excess = planned.minutes - availableMinutes;
  const text = t('sprints.plannedOf', {
    planned: formatDuration(planned.minutes),
    available: formatDuration(availableMinutes),
  });
  return (
    <li className="flex items-center gap-3 py-1.5">
      <Avatar fullName={person.fullName} size="small" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="truncate" title={person.fullName}>
            {person.fullName}
          </span>
          <span className="shrink-0 text-ink-muted tabular-nums">{text}</span>
        </div>
        <Meter
          label={t('sprints.capacityOf', { name: person.fullName })}
          value={planned.minutes}
          maximum={availableMinutes}
          valueText={text}
        />
        {(excess > 0 || unestimatedTasks > 0) && (
          <span className="flex flex-wrap gap-x-3 text-xs">
            {excess > 0 && (
              <span className="text-danger-ink">
                {t('sprints.tooMuch', { time: formatDuration(excess) })}
              </span>
            )}
            {unestimatedTasks > 0 && (
              <span className="text-ink-muted">
                {t('sprints.unestimated', { count: unestimatedTasks })}
              </span>
            )}
          </span>
        )}
      </div>
    </li>
  );
}

type SprintCapacityProps = { sprint: OpenSprint; isOpenAtFirst: boolean };

export function SprintCapacity({ sprint, isOpenAtFirst }: SprintCapacityProps) {
  const { t } = useTranslation();
  const { capacity, unassigned, scope } = sprint;
  const available = capacity.reduce((sum, entry) => sum + entry.availableMinutes, 0);
  return (
    <details open={isOpenAtFirst} className="group">
      <summary className="flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          size={iconSize.small}
          className="transition-transform group-open:rotate-90"
        />
        <span className="font-medium">{t('sprints.capacity')}</span>
        <span className="tabular-nums">
          {t('sprints.plannedOf', {
            planned: formatDuration(scope.minutes),
            available: formatDuration(available),
          })}
        </span>
      </summary>
      <ul className="grid gap-x-6 pb-2 sm:grid-cols-2">
        {capacity.map((entry) => (
          <PersonRow key={entry.person.id} entry={entry} />
        ))}
      </ul>
      {unassigned.tasks > 0 && (
        <p className="pb-2 text-sm text-ink-muted">
          {t('sprints.withoutAssignee', {
            tasks: describeWork(unassigned, 'tasks', t),
            time: formatDuration(unassigned.minutes),
          })}
        </p>
      )}
    </details>
  );
}
