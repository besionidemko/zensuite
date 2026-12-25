/** Names the current filters and layout, for oneself or for everyone in the project. */
import { useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CreateSavedView, ProjectDetail, TaskView } from '@zensuite/contracts';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  Field,
  Notice,
  TextInput,
  useToast,
} from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { readViewSearch } from '../views/view-search.ts';
import { useSaveView } from './saved-views-api.ts';

const MAXIMUM_NAME_LENGTH = 60;

type SaveViewDialogProps = { project: ProjectDetail; view: TaskView; onClose: () => void };

export function SaveViewDialog({ project, view, onClose }: SaveViewDialogProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const saveView = useSaveView(project.key);
  const [name, setName] = useState('');
  const [isShared, setIsShared] = useState(false);
  const search = readViewSearch(useSearch({ strict: false }));

  function save() {
    const chosen: CreateSavedView['search'] = {};
    for (const [key, value] of Object.entries(search)) if (value) chosen[key] = value;
    saveView.mutate(
      { name, isShared, view, search: chosen },
      {
        onSuccess: () => {
          showToast({ text: t('views.savedToast', { name }) });
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      title={t('views.save')}
      description={t('views.saveDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label={t('common.name')}>
          {(control) => (
            <TextInput
              {...control}
              required
              autoFocus
              maxLength={MAXIMUM_NAME_LENGTH}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        {project.permissions.editTasks && (
          <Checkbox
            label={t('views.share')}
            description={t('views.shareDescription')}
            checked={isShared}
            onCheckedChange={setIsShared}
          />
        )}
        {saveView.error && (
          <Notice tone="danger">{t(`errors.${apiErrorCodeOf(saveView.error)}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={saveView.isPending}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
