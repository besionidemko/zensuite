/** Changes the parts around a task: checklist, relations, files, watching and where it lives. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type {
  ChecklistItem,
  CreateRelation,
  TaskDetail,
  TaskSummary,
  UpdateChecklistItem,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../../api/api-client.ts';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { applySavedTask, removeCachedTasks } from '../data/task-cache.ts';
import { taskKeyOf, taskQuery } from '../data/task-queries.ts';

/** Shows failures as a message and always ends with what the server has. */
function useTaskPart<Input>(
  taskKey: string,
  send: (input: Input) => Promise<void>,
  preview?: (task: TaskDetail, input: Input) => Partial<TaskDetail>,
) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const { queryKey } = taskQuery(taskKey);

  return useMutation({
    mutationFn: send,
    scope: { id: `task-parts:${taskKey}` },
    onMutate: async (input) => {
      if (!preview) return;
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, (task) =>
        task ? { ...task, ...preview(task, input) } : task,
      );
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeyOf(taskKey) }),
  });
}

function withCounts(checklistItems: ChecklistItem[]): Partial<TaskDetail> {
  const done = checklistItems.filter(({ isDone }) => isDone).length;
  return { checklistItems, checklist: { done, total: checklistItems.length } };
}

export function useChecklist(taskKey: string) {
  const path = `/tasks/${taskKey}/checklist`;
  const add = useTaskPart(taskKey, (text: string) =>
    sendCommand(path, { method: 'POST', body: { text } }),
  );
  const change = useTaskPart(
    taskKey,
    ({ id, ...changes }: UpdateChecklistItem & { id: string }) =>
      sendCommand(`${path}/${id}`, { method: 'PATCH', body: changes }),
    (task, { id, text, isDone }) =>
      withCounts(
        task.checklistItems.map((item) =>
          item.id === id
            ? { ...item, text: text ?? item.text, isDone: isDone ?? item.isDone }
            : item,
        ),
      ),
  );
  const remove = useTaskPart(
    taskKey,
    (id: string) => sendCommand(`${path}/${id}`, { method: 'DELETE' }),
    (task, id) => withCounts(task.checklistItems.filter((item) => item.id !== id)),
  );
  return { add, change, remove };
}

export function useRelations(taskKey: string) {
  const path = `/tasks/${taskKey}/relations`;
  const add = useTaskPart(taskKey, (relation: CreateRelation) =>
    sendCommand(path, { method: 'POST', body: relation }),
  );
  const remove = useTaskPart(
    taskKey,
    (id: string) => sendCommand(`${path}/${id}`, { method: 'DELETE' }),
    (task, id) => ({ relations: task.relations.filter((relation) => relation.id !== id) }),
  );
  return { add, remove };
}

export function useWatching(taskKey: string, person: { id: string; fullName: string }) {
  return useTaskPart(
    taskKey,
    (isOn: boolean) =>
      sendCommand(`/tasks/${taskKey}/watching`, { method: isOn ? 'PUT' : 'DELETE' }),
    ({ watchers }, isOn) => ({
      watchers: isOn ? [...watchers, person] : watchers.filter(({ id }) => id !== person.id),
    }),
  );
}

export function useRemoveAttachment(taskKey: string) {
  return useTaskPart(
    taskKey,
    (id: string) => sendCommand(`/tasks/${taskKey}/attachments/${id}`, { method: 'DELETE' }),
    ({ attachments }, id) => ({ attachments: attachments.filter((file) => file.id !== id) }),
  );
}

export function useMoveToProject() {
  const { t } = useTranslation();
  const showToast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ task, projectKey }: { task: TaskSummary; projectKey: string }) =>
      fetchData<TaskSummary>(`/tasks/${task.key}/move-to-project`, {
        method: 'POST',
        body: { version: task.version, projectKey },
      }),
    onSuccess: (moved, { task }) => {
      removeCachedTasks(queryClient, [task.key]);
      applySavedTask(queryClient, moved);
      showToast({ text: t('tasks.movedToProject', { before: task.key, key: moved.key }) });
      void navigate({ to: '/tasks/$taskKey', params: { taskKey: moved.key }, search: {} });
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
  });
}
