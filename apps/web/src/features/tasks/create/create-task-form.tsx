/** Fields of a new task. What is written survives closing the dialog until the task is created. */
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, ProjectSummary } from '@zensuite/contracts';
import { Button, DialogActions, Field, Notice, Select, TextInput } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { LazyEditor } from '../editor/lazy-editor.tsx';
import type { NewTaskDefaults } from './create-task-context.ts';
import { NewTaskFields } from './new-task-fields.tsx';
import { useNewTask } from './use-new-task.ts';

const MAXIMUM_TITLE_LENGTH = 250;

type CreateTaskFormProps = {
  projects: ProjectSummary[];
  project: ProjectDetail;
  defaults: NewTaskDefaults;
  onProjectChange: (projectKey: string) => void;
  onCreated: (taskKey: string) => void;
  onClose: () => void;
};

export function CreateTaskForm({
  projects,
  project,
  defaults,
  onProjectChange,
  onCreated,
  onClose,
}: CreateTaskFormProps) {
  const { t } = useTranslation();
  const task = useNewTask(project, defaults, onCreated);
  const { values, change } = task;
  const canCreate = project.permissions.editTasks;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        task.create();
      }}
    >
      {defaults.parentKey ? (
        <p className="text-ink-muted">{t('tasks.insideOf', { key: defaults.parentKey })}</p>
      ) : (
        <Select
          aria-label={t('tasks.fields.project')}
          value={project.key}
          options={projects.map(({ key, name }) => ({ value: key, label: `${name} (${key})` }))}
          onValueChange={onProjectChange}
          className="max-w-xs"
        />
      )}
      {!canCreate && <Notice tone="warning">{t('tasks.cannotCreateHere')}</Notice>}
      <Field label={t('tasks.fields.title')}>
        {(control) => (
          <TextInput
            {...control}
            required
            autoFocus
            maxLength={MAXIMUM_TITLE_LENGTH}
            value={values.title}
            onChange={(event) => change({ title: event.target.value })}
          />
        )}
      </Field>
      <LazyEditor
        label={t('tasks.fields.description')}
        initialHtml={values.description}
        placeholder={t('tasks.descriptionPlaceholder')}
        people={project.members}
        onChange={(description) => change({ description })}
      />
      <NewTaskFields
        project={project}
        values={values}
        onChange={change}
        onStatusChange={task.setStatusId}
      />
      {task.error && <Notice tone="danger">{t(`errors.${apiErrorCodeOf(task.error)}`)}</Notice>}
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" variant="primary" disabled={!canCreate} isBusy={task.isCreating}>
          {t('tasks.create')}
        </Button>
      </DialogActions>
    </form>
  );
}
