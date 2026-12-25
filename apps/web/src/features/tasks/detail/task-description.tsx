/** Description of a task: read by default, edited on request, and never lost while writing. */
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersonReference, TaskDetail } from '@zensuite/contracts';
import { Button, iconSize, Notice, useToast } from '@zensuite/ui';
import { useChangeTask } from '../data/task-mutations.ts';
import { LazyEditor } from '../editor/lazy-editor.tsx';
import { RichText } from '../editor/rich-text.tsx';
import { SectionTitle } from './section-title.tsx';
import { useDescriptionDraft } from './use-description-draft.ts';

type TaskDescriptionProps = {
  task: TaskDetail;
  people: readonly PersonReference[];
  canEdit: boolean;
};

type ReadDescriptionProps = {
  html: string;
  hasDraft: boolean;
  onEdit: (() => void) | undefined;
};

function ReadDescription({ html, hasDraft, onEdit }: ReadDescriptionProps) {
  const { t } = useTranslation();
  return (
    <section>
      <SectionTitle
        title={t('tasks.fields.description')}
        action={
          onEdit && (
            <Button
              variant="quiet"
              icon={<Pencil aria-hidden size={iconSize.small} />}
              onClick={onEdit}
            >
              {t(hasDraft ? 'tasks.continueDraft' : 'common.edit')}
            </Button>
          )
        }
      />
      {html ? (
        <RichText html={html} />
      ) : (
        <p className="text-ink-muted">{t('tasks.noDescription')}</p>
      )}
    </section>
  );
}

export function TaskDescription({ task, people, canEdit }: TaskDescriptionProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const { draft, isChangedByOthers, write, discard, restore } = useDescriptionDraft(task);
  const [isEditing, setIsEditing] = useState(false);
  const changeTask = useChangeTask();
  // While saving, the new text on the server is one's own.
  const hasConflict = isChangedByOthers && !changeTask.isPending;

  function stopEditing() {
    discard();
    setIsEditing(false);
  }

  function cancel() {
    stopEditing();
    if (!draft) return;
    const bringBack = () => {
      restore(draft);
      setIsEditing(true);
    };
    showToast({
      text: t('tasks.draftDiscarded'),
      action: { label: t('common.undo'), onSelect: bringBack },
    });
  }

  function save() {
    if (!draft || draft.text === task.description) stopEditing();
    else {
      const changes = { description: draft.text };
      changeTask.mutate({ task, changes }, { onSuccess: stopEditing });
    }
  }

  if (!isEditing) {
    const edit = canEdit ? () => setIsEditing(true) : undefined;
    return <ReadDescription html={task.description} hasDraft={!!draft} onEdit={edit} />;
  }

  return (
    <section className="flex flex-col gap-2">
      <SectionTitle title={t('tasks.fields.description')} />
      <LazyEditor
        autoFocus
        label={t('tasks.fields.description')}
        initialHtml={draft?.text ?? task.description}
        placeholder={t('tasks.descriptionPlaceholder')}
        people={people}
        onChange={write}
        onSubmit={save}
      />
      {hasConflict && (
        <Notice tone="warning">
          <p>{t('tasks.descriptionChanged')}</p>
          <RichText html={task.description} className="mt-2 border-t border-current pt-2" />
        </Notice>
      )}
      <div className="flex gap-2">
        <Button variant="primary" isBusy={changeTask.isPending} onClick={save}>
          {t(hasConflict ? 'tasks.replaceWithMine' : 'common.save')}
        </Button>
        <Button onClick={cancel}>{t('common.cancel')}</Button>
      </div>
    </section>
  );
}
