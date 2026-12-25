/** Holds the dialog for a new task, so every page and shortcut opens the same one. */
import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react';
import { CreateTaskContext, type NewTaskDefaults } from './create-task-context.ts';

const CreateTaskDialog = lazy(async () => {
  const { CreateTaskDialog: Dialog } = await import('./create-task-dialog.tsx');
  return { default: Dialog };
});

export function CreateTaskProvider({ children }: { children: ReactNode }) {
  const [defaults, setDefaults] = useState<NewTaskDefaults>();
  const open = useCallback((chosen: NewTaskDefaults = {}) => setDefaults(chosen), []);
  return (
    <CreateTaskContext value={open}>
      {children}
      {defaults && (
        <Suspense>
          <CreateTaskDialog defaults={defaults} onClose={() => setDefaults(undefined)} />
        </Suspense>
      )}
    </CreateTaskContext>
  );
}
