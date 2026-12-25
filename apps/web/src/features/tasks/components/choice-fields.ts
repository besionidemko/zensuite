/** The fields of a task that are set by choosing: what is chosen now and what a choice changes. */
import { taskPriorities, taskTypes, type TaskSummary } from '@zensuite/contracts';
import type { PickerOption } from '@zensuite/ui';
import { oneOf } from '../../../one-of.ts';
import type { TaskChanges } from '../data/preview-changes.ts';
import { NONE, type TaskOptions } from './use-task-options.tsx';

export type ChoiceFieldName =
  'type' | 'status' | 'priority' | 'assignee' | 'reporter' | 'component' | 'milestone';

type ChoiceFieldState = {
  options: PickerOption<string>[];
  value: string;
  toChanges: (value: string) => TaskChanges;
  /** Someone who left the project stays on their tasks without being a choice anymore. */
  fallbackLabel?: string;
};

const orNull = (value: string) => (value === NONE ? null : value);

type ChoosableTask = Pick<
  TaskSummary,
  'type' | 'status' | 'priority' | 'assignee' | 'reporter' | 'componentId' | 'milestoneId'
>;

export function choiceFieldOf(
  task: ChoosableTask,
  name: ChoiceFieldName,
  options: TaskOptions,
): ChoiceFieldState {
  const fields: Record<ChoiceFieldName, () => ChoiceFieldState> = {
    type: () => ({
      options: options.type,
      value: task.type,
      toChanges: (value) => ({ type: oneOf(taskTypes, value) ?? task.type }),
    }),
    status: () => ({
      options: options.status,
      value: task.status.id,
      toChanges: (statusId) => ({ statusId }),
      fallbackLabel: task.status.name,
    }),
    priority: () => ({
      options: options.priority,
      value: task.priority,
      toChanges: (value) => ({ priority: oneOf(taskPriorities, value) ?? task.priority }),
    }),
    assignee: () => ({
      options: [options.nobody, ...options.person],
      value: task.assignee?.id ?? NONE,
      toChanges: (value) => ({ assigneeId: orNull(value) }),
      ...(task.assignee && { fallbackLabel: task.assignee.fullName }),
    }),
    reporter: () => ({
      options: options.person,
      value: task.reporter.id,
      toChanges: (reporterId) => ({ reporterId }),
      fallbackLabel: task.reporter.fullName,
    }),
    component: () => ({
      options: [options.nothing, ...options.component],
      value: task.componentId ?? NONE,
      toChanges: (value) => ({ componentId: orNull(value) }),
    }),
    milestone: () => ({
      options: [options.nothing, ...options.milestone],
      value: task.milestoneId ?? NONE,
      toChanges: (value) => ({ milestoneId: orNull(value) }),
    }),
  };
  return fields[name]();
}
