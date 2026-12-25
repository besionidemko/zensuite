/** Lets any page open the dialog for a new task, with some fields already chosen. */
import { createContext, useContext } from 'react';

export type NewTaskDefaults = { projectKey?: string; statusId?: string; parentKey?: string };
export type OpenCreateTask = (defaults?: NewTaskDefaults) => void;

export const CreateTaskContext = createContext<OpenCreateTask | undefined>(undefined);

export function useCreateTask() {
  const openCreateTask = useContext(CreateTaskContext);
  if (!openCreateTask) throw new Error('useCreateTask must be used inside CreateTaskProvider.');
  return openCreateTask;
}
