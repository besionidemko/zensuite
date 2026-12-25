/** Unfinished new task: kept in the browser until it is created or discarded. */
import { taskPriorities, taskTypes, type TaskPriority, type TaskType } from '@zensuite/contracts';
import { oneOf, textOrNothing } from '../../../one-of.ts';
import { useDraft } from '../../../use-draft.ts';

export type NewTaskDraft = {
  title: string;
  description: string;
  type: TaskType;
  priority: TaskPriority;
  assigneeId?: string | undefined;
  labelIds: string[];
  dueDate?: string | undefined;
};

const emptyDraft: NewTaskDraft = {
  title: '',
  description: '',
  type: 'task',
  priority: 'medium',
  labelIds: [],
};

/** Drafts can come from an earlier version of the app, so nothing about them is certain. */
function readDraft(stored: string | undefined): NewTaskDraft {
  if (!stored) return emptyDraft;
  const value: unknown = JSON.parse(stored);
  if (typeof value !== 'object' || value === null) return emptyDraft;
  const fields = value as Partial<Record<keyof NewTaskDraft, unknown>>;
  return {
    title: textOrNothing(fields.title) ?? '',
    description: textOrNothing(fields.description) ?? '',
    type: oneOf(taskTypes, fields.type) ?? emptyDraft.type,
    priority: oneOf(taskPriorities, fields.priority) ?? emptyDraft.priority,
    assigneeId: textOrNothing(fields.assigneeId),
    labelIds: Array.isArray(fields.labelIds)
      ? fields.labelIds.filter((id) => typeof id === 'string')
      : [],
    dueDate: textOrNothing(fields.dueDate),
  };
}

export function useNewTaskDraft() {
  const [stored, save] = useDraft('new-task');
  const draft = readDraft(stored);
  return {
    draft,
    change: (changes: Partial<NewTaskDraft>) => save(JSON.stringify({ ...draft, ...changes })),
    discard: () => save(undefined),
  };
}
