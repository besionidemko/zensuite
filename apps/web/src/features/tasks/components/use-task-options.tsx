/** Everything a task's fields can be set to in one project, ready for pickers. */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  statusCategories,
  taskPriorities,
  taskTypes,
  type ProjectDetail,
} from '@zensuite/contracts';
import { Avatar, ColorDot } from '@zensuite/ui';
import { PriorityIcon, StatusIcon, TypeIcon } from './task-icons.tsx';

/** Stands for "no value" in pickers and filters. */
export const NONE = 'none';

export type ProjectChoices = Pick<
  ProjectDetail,
  'statuses' | 'members' | 'labels' | 'components' | 'milestones' | 'sprints'
>;

export function useTaskOptions({
  statuses,
  members,
  labels,
  components,
  milestones,
  sprints,
}: ProjectChoices) {
  const { t } = useTranslation();

  return useMemo(() => {
    const none = (label: string) => ({ value: NONE, label });
    return {
      status: statuses.map(({ id, name, category }) => ({
        value: id,
        label: name,
        icon: <StatusIcon category={category} />,
      })),
      category: statusCategories.map((category) => ({
        value: category,
        label: t(`tasks.categories.${category}`),
        icon: <StatusIcon category={category} />,
      })),
      type: taskTypes.map((type) => ({
        value: type,
        label: t(`tasks.types.${type}`),
        icon: <TypeIcon type={type} />,
      })),
      priority: taskPriorities.map((priority) => ({
        value: priority,
        label: t(`tasks.priorities.${priority}`),
        icon: <PriorityIcon priority={priority} />,
      })),
      person: members.map(({ id, fullName }) => ({
        value: id,
        label: fullName,
        icon: <Avatar fullName={fullName} size="small" />,
      })),
      label: labels.map(({ id, name, color }) => ({
        value: id,
        label: name,
        icon: <ColorDot color={color} />,
      })),
      component: components.map(({ id, name }) => ({ value: id, label: name })),
      milestone: milestones.map(({ id, name }) => ({ value: id, label: name })),
      sprint: sprints.map(({ id, name }) => ({ value: id, label: name })),
      /** Tasks can no longer join a completed sprint. */
      openSprint: sprints
        .filter(({ status }) => status !== 'completed')
        .map(({ id, name }) => ({ value: id, label: name })),
      nobody: none(t('tasks.unassigned')),
      nothing: none(t('tasks.noValue')),
    };
  }, [statuses, members, labels, components, milestones, sprints, t]);
}

export type TaskOptions = ReturnType<typeof useTaskOptions>;
