/** Shows what the team commits to before a sprint starts. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OpenSprint } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, Field, Notice, TextInput } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { addDays, daysBetween } from '../../../plan-dates.ts';
import { WorkFigures } from '../work-figures.tsx';
import { useSprintCommand } from '../sprints-api.ts';
import { MAXIMUM_LENGTH_IN_DAYS } from '../suggest-sprint.ts';

type StartSprintDialogProps = { projectKey: string; sprint: OpenSprint; onClose: () => void };

export function StartSprintDialog({ projectKey, sprint, onClose }: StartSprintDialogProps) {
  const { t } = useTranslation();
  const today = useFormatters().today();
  const command = useSprintCommand(projectKey, onClose);
  const { startDate, endDate: plannedEnd, scope } = sprint;
  // A plan from the past would end before it starts, so it keeps its length instead.
  const [endDate, setEndDate] = useState(
    plannedEnd >= today ? plannedEnd : addDays(today, daysBetween(startDate, plannedEnd)),
  );

  return (
    <Dialog
      title={t('sprints.startTitle', { name: sprint.name })}
      description={t('sprints.startDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const body = { version: sprint.version, endDate };
          command.mutate({ type: 'start', sprintId: sprint.id, body });
        }}
      >
        <WorkFigures work={scope} />
        {scope.tasks === 0 && <Notice tone="warning">{t('sprints.startEmpty')}</Notice>}
        {startDate !== today && <Notice>{t('sprints.startsToday')}</Notice>}
        <Field label={t('sprints.end')}>
          {(control) => (
            <TextInput
              {...control}
              type="date"
              required
              min={today}
              max={addDays(today, MAXIMUM_LENGTH_IN_DAYS)}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          )}
        </Field>
        {command.error && (
          <Notice tone="danger">{t(`errors.${apiErrorCodeOf(command.error)}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={command.isPending}>
            {t('sprints.startAction')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
