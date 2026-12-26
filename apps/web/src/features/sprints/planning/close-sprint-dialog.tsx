/** Closes a sprint and asks where its unfinished tasks go. */
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint, SprintReference } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, Notice, Select } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { useSprintCommand } from '../sprints-api.ts';

const BACKLOG = 'backlog';

type CloseSprintDialogProps = {
  projectKey: string;
  sprint: OpenSprint;
  /** Sprints that have not started, the earliest first. */
  planned: readonly SprintReference[];
  onClose: () => void;
};

export function CloseSprintDialog({
  projectKey,
  sprint,
  planned,
  onClose,
}: CloseSprintDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const command = useSprintCommand(projectKey, () => {
    onClose();
    void navigate({
      to: '/projects/$projectKey/sprints/$sprintId',
      params: { projectKey, sprintId: sprint.id },
    });
  });
  const [target, setTarget] = useState(planned[0]?.id ?? BACKLOG);
  const unfinished = sprint.scope.tasks - sprint.done.tasks;
  // A colleague may have removed the chosen sprint while this was open.
  const isKnown = planned.some(({ id }) => id === target);
  const moveUnfinishedTo = isKnown ? target : null;

  return (
    <Dialog
      title={t('sprints.closeTitle', { name: sprint.name })}
      description={t('sprints.closeDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const body = { version: sprint.version, moveUnfinishedTo };
          command.mutate({ type: 'close', sprintId: sprint.id, body });
        }}
      >
        <p>
          {t('sprints.finishedOf', { done: sprint.done.tasks, count: sprint.scope.tasks })}
          {unfinished === 0 && ` ${t('sprints.allFinished')}`}
        </p>
        {unfinished > 0 && (
          <Field label={t('sprints.moveUnfinished', { count: unfinished })}>
            {(control) => (
              <Select
                {...control}
                value={moveUnfinishedTo ?? BACKLOG}
                options={[
                  ...planned.map(({ id, name }) => ({ value: id, label: name })),
                  { value: BACKLOG, label: t('sprints.backlog') },
                ]}
                onValueChange={setTarget}
              />
            )}
          </Field>
        )}
        {command.error && (
          <Notice tone="danger">{t(`errors.${apiErrorCodeOf(command.error)}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={command.isPending}>
            {t('sprints.closeAction')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
