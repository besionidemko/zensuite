/** What a new task will be: the kept draft, matched to the project it is created in. */
import { useState } from 'react';
import type { ProjectDetail } from '@zensuite/contracts';
import { useCreateTaskMutation } from './create-task-api.ts';
import type { NewTaskDefaults } from './create-task-context.ts';
import { useNewTaskDraft } from './new-task-draft.ts';

export function useNewTask(
  project: ProjectDetail,
  defaults: NewTaskDefaults,
  onCreated: (taskKey: string) => void,
) {
  const { mutate, error, isPending } = useCreateTaskMutation();
  const { draft, change, discard } = useNewTaskDraft();
  const [chosenStatusId, setStatusId] = useState(defaults.statusId);

  // Choices made for one project mean nothing in another.
  const { statuses, members, labels } = project;
  const statusId = (
    statuses.find(({ id }) => id === chosenStatusId) ??
    statuses.find(({ category }) => category === 'to_do')
  )?.id;
  const assigneeId = members.find(({ id }) => id === draft.assigneeId)?.id;
  const labelIds = labels.map(({ id }) => id).filter((id) => draft.labelIds.includes(id));

  function create() {
    const { title, description, type, priority, dueDate } = draft;
    const { parentKey } = defaults;
    const values = {
      ...{ title, description, type, priority, labelIds },
      ...(statusId && { statusId }),
      ...(assigneeId && { assigneeId }),
      ...(dueDate && { dueDate }),
      ...(parentKey && { parentKey }),
    };
    mutate(
      { projectKey: project.key, values },
      {
        onSuccess: ({ key }) => {
          discard();
          onCreated(key);
        },
      },
    );
  }

  return {
    values: { ...draft, labelIds, statusId, assigneeId },
    change,
    setStatusId,
    create,
    error,
    isCreating: isPending,
  };
}
