/** Heading of a lane: whose tasks, or which priority, it holds. */
import { useTranslation } from 'react-i18next';
import { Avatar } from '@zensuite/ui';
import { PriorityIcon } from '../components/task-icons.tsx';
import type { Lane, LaneName } from './board-lanes.ts';

function LaneNameText({ name }: { name: LaneName }) {
  const { t } = useTranslation();
  if (name.kind === 'person') {
    return (
      <>
        <Avatar fullName={name.fullName} size="small" />
        {name.fullName}
      </>
    );
  }
  if (name.kind === 'priority') {
    return (
      <>
        <PriorityIcon priority={name.priority} />
        {t(`tasks.priorities.${name.priority}`)}
      </>
    );
  }
  return t('tasks.unassigned');
}

export function LaneTitle({ lane }: { lane: Lane }) {
  return (
    <h3 className="sticky left-0 flex h-10 w-fit items-center gap-2 font-medium">
      <LaneNameText name={lane.name} />
      <span className="text-sm text-ink-muted tabular-nums">{lane.count}</span>
    </h3>
  );
}
