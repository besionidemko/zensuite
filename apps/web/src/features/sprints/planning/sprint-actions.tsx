/** What a lead can do with a sprint, and the pages about it for everyone. */
import { Link } from '@tanstack/react-router';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint, ProjectDetail } from '@zensuite/contracts';
import {
  Button,
  buttonClasses,
  Dialog,
  DialogActions,
  IconButton,
  iconSize,
  Menu,
  MenuItem,
  Notice,
} from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { useSprintCommand } from '../sprints-api.ts';
import { CloseSprintDialog } from './close-sprint-dialog.tsx';
import { SprintFormDialog } from './sprint-form-dialog.tsx';
import { StartSprintDialog } from './start-sprint-dialog.tsx';

type OpenDialog = 'start' | 'close' | 'edit' | 'delete';
type SprintProps = { project: ProjectDetail; sprint: OpenSprint };
type DialogProps = SprintProps & { onClose: () => void };

function DeleteSprintDialog({ project, sprint, onClose }: DialogProps) {
  const { t } = useTranslation();
  const command = useSprintCommand(project.key, onClose);
  return (
    <Dialog
      title={t('sprints.deleteTitle', { name: sprint.name })}
      description={t('sprints.deleteDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {command.error && (
        <Notice tone="danger">{t(`errors.${apiErrorCodeOf(command.error)}`)}</Notice>
      )}
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="danger"
          isBusy={command.isPending}
          onClick={() => command.mutate({ type: 'delete', sprintId: sprint.id })}
        >
          {t('common.delete')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SprintDialog({ dialog, project, sprint, onClose }: DialogProps & { dialog: OpenDialog }) {
  const { name, goal, startDate, endDate } = sprint;
  const shared = { projectKey: project.key, sprint, onClose };
  // The project lists the latest sprint first.
  const planned = project.sprints.filter(({ status }) => status === 'planned').toReversed();
  switch (dialog) {
    case 'start':
      return <StartSprintDialog {...shared} />;
    case 'close':
      return <CloseSprintDialog {...shared} planned={planned} />;
    case 'edit':
      return <SprintFormDialog {...shared} initial={{ name, goal, startDate, endDate }} />;
    case 'delete':
      return <DeleteSprintDialog project={project} sprint={sprint} onClose={onClose} />;
  }
}

export function SprintActions({ project, sprint }: SprintProps) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<OpenDialog>();
  const isActive = sprint.status === 'active';
  const hasActive = project.sprints.some(({ status }) => status === 'active');
  const params = { projectKey: project.key };

  return (
    <div className="flex items-center gap-2">
      {isActive && (
        <>
          <Link
            to="/projects/$projectKey/board"
            params={params}
            search={{ sprint: sprint.id }}
            className={buttonClasses('quiet')}
          >
            {t('views.board')}
          </Link>
          <Link
            to="/projects/$projectKey/sprints/$sprintId"
            params={{ ...params, sprintId: sprint.id }}
            className={buttonClasses('quiet')}
          >
            {t('sprints.charts')}
          </Link>
        </>
      )}
      {project.permissions.manage && (
        <>
          {isActive && (
            <Button onClick={() => setDialog('close')}>{t('sprints.closeAction')}</Button>
          )}
          {!isActive && !hasActive && (
            <Button onClick={() => setDialog('start')}>{t('sprints.startAction')}</Button>
          )}
          <Menu
            trigger={
              <IconButton
                label={t('sprints.actionsFor', { name: sprint.name })}
                icon={<Ellipsis aria-hidden size={iconSize.medium} />}
              />
            }
          >
            <MenuItem
              icon={<Pencil aria-hidden size={iconSize.small} />}
              onSelect={() => setDialog('edit')}
            >
              {t('common.edit')}
            </MenuItem>
            {!isActive && (
              <MenuItem
                tone="danger"
                icon={<Trash2 aria-hidden size={iconSize.small} />}
                onSelect={() => setDialog('delete')}
              >
                {t('common.delete')}
              </MenuItem>
            )}
          </Menu>
        </>
      )}
      {dialog && (
        <SprintDialog
          dialog={dialog}
          project={project}
          sprint={sprint}
          onClose={() => setDialog(undefined)}
        />
      )}
    </div>
  );
}
