/** Heading above the tasks that share a status, person, priority or type. */
import { useTranslation } from 'react-i18next';
import type { TaskGrouping } from '@zensuite/contracts';
import { choiceFieldOf } from '../components/choice-fields.ts';
import type { TaskOptions } from '../components/use-task-options.tsx';
import type { GroupRow } from './list-rows.ts';

type GroupTitleProps = {
  group: GroupRow;
  grouping: Exclude<TaskGrouping, 'none'>;
  options: TaskOptions;
  /** The number is certain only once every page of the list is here. */
  isComplete: boolean;
};

export function GroupTitle({ group, grouping, options, isComplete }: GroupTitleProps) {
  const { t } = useTranslation();
  const field = choiceFieldOf(group.example, grouping, options);
  const chosen = field.options.find(({ value }) => value === field.value);
  return (
    <div role="cell" className="flex h-row items-center gap-2 px-2 font-medium">
      {chosen?.icon}
      {chosen?.label ?? field.fallbackLabel ?? t('tasks.noValue')}
      {isComplete && (
        <span className="text-sm font-normal text-ink-muted tabular-nums">{group.count}</span>
      )}
    </div>
  );
}
