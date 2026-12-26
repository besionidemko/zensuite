/** Creates, changes, starts, closes and deletes sprints. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CloseSprint, SaveSprint, StartSprint, UpdateSprint } from '@zensuite/contracts';
import { sendCommand } from '../../api/api-client.ts';
import { projectQuery } from '../../api/projects.ts';
import { SPRINTS_KEY } from '../../api/sprints.ts';
import { TASK_LISTS_KEY } from '../tasks/data/task-queries.ts';

type SprintCommand =
  | { type: 'create'; body: SaveSprint }
  | { type: 'update'; sprintId: string; body: UpdateSprint }
  | { type: 'delete'; sprintId: string }
  | { type: 'start'; sprintId: string; body: StartSprint }
  | { type: 'close'; sprintId: string; body: CloseSprint };

function send(projectKey: string, command: SprintCommand) {
  const all = `/projects/${projectKey}/sprints`;
  if (command.type === 'create') return sendCommand(all, { method: 'POST', body: command.body });
  const one = `${all}/${command.sprintId}`;
  switch (command.type) {
    case 'update':
      return sendCommand(one, { method: 'PATCH', body: command.body });
    case 'delete':
      return sendCommand(one, { method: 'DELETE' });
    case 'start':
    case 'close':
      return sendCommand(`${one}/${command.type}`, { method: 'POST', body: command.body });
  }
}

/**
 * Calls `onDone` once everything on screen is up to date. It does so even if the caller is gone by
 * then, as happens when closing the only sprint of a page.
 */
export function useSprintCommand(projectKey: string, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: SprintCommand) => send(projectKey, command),
    // Also after a refusal, which usually means that a colleague was faster.
    onSettled: async (_answer, error) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectQuery(projectKey).queryKey }),
        queryClient.invalidateQueries({ queryKey: SPRINTS_KEY }),
        queryClient.invalidateQueries({ queryKey: TASK_LISTS_KEY }),
      ]);
      if (!error) onDone();
    },
  });
}
