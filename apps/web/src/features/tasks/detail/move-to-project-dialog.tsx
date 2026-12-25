/** Moves a task, with everything inside it, to another project. */
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskDetail } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, Select } from '@zensuite/ui';
import { projectsQuery } from '../../../api/projects.ts';
import { useMoveToProject } from './task-parts-api.ts';

type MoveToProjectDialogProps = { task: TaskDetail; onClose: () => void };

export function MoveToProjectDialog({ task, onClose }: MoveToProjectDialogProps) {
  const { t } = useTranslation();
  const { data: projects = [] } = useQuery(projectsQuery);
  const moveToProject = useMoveToProject();
  const others = projects.filter(({ key }) => key !== task.projectKey);
  const [chosenKey, setChosenKey] = useState<string>();
  const projectKey = chosenKey ?? others[0]?.key;

  return (
    <Dialog
      title={t('tasks.moveToProjectTitle', { key: task.key })}
      description={t(others.length > 0 ? 'tasks.moveToProjectHelp' : 'tasks.noOtherProject')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {projectKey && (
        <Field label={t('tasks.fields.project')}>
          {(control) => (
            <Select
              {...control}
              value={projectKey}
              options={others.map(({ key, name }) => ({ value: key, label: `${name} (${key})` }))}
              onValueChange={setChosenKey}
            />
          )}
        </Field>
      )}
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        {projectKey && (
          <Button
            variant="primary"
            isBusy={moveToProject.isPending}
            onClick={() => moveToProject.mutate({ task, projectKey }, { onSuccess: onClose })}
          >
            {t('tasks.move')}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
