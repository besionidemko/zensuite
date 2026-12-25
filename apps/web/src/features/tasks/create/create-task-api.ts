/** Creates a task and shows it wherever it belongs. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateTask, TaskSummary } from '@zensuite/contracts';
import { fetchData } from '../../../api/api-client.ts';
import { applySavedTask, refreshFilteredLists } from '../data/task-cache.ts';
import { taskQuery } from '../data/task-queries.ts';

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectKey, values }: { projectKey: string; values: CreateTask }) =>
      fetchData<TaskSummary>(`/projects/${projectKey}/tasks`, { method: 'POST', body: values }),
    onSuccess: (task) => {
      applySavedTask(queryClient, task);
      void refreshFilteredLists(queryClient, task.projectKey);
      if (task.parent) void queryClient.invalidateQueries(taskQuery(task.parent.key));
    },
  });
}
