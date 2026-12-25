/** Small steps inside a task, ticked off as they are done. */
import clsx from 'clsx';
import { X } from 'lucide-react';
import { startTransition, useOptimistic, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChecklistItem, TaskDetail } from '@zensuite/contracts';
import { Button, IconButton, iconSize, TextInput } from '@zensuite/ui';
import { InlineText } from './inline-text.tsx';
import { SectionTitle } from './section-title.tsx';
import { useChecklist } from './task-parts-api.ts';

const MAXIMUM_LENGTH = 500;

type ItemProps = {
  item: ChecklistItem;
  canEdit: boolean;
  onRename: (text: string) => void;
  /** Finishes once the change is saved or refused. */
  onTick: (isDone: boolean) => Promise<void>;
  onRemove: () => void;
};

function ChecklistRow({ item, canEdit, onRename, onTick, onRemove }: ItemProps) {
  const { t } = useTranslation();
  const [isDone, showDone] = useOptimistic(item.isDone);

  function tick(isTicked: boolean) {
    startTransition(async () => {
      showDone(isTicked);
      await onTick(isTicked);
    });
  }

  return (
    <li className="group flex min-h-9 items-center gap-2">
      <input
        type="checkbox"
        aria-label={item.text}
        checked={isDone}
        disabled={!canEdit}
        onChange={(event) => tick(event.target.checked)}
        className="size-4 shrink-0 accent-accent"
      />
      {canEdit ? (
        <>
          <InlineText
            label={t('checklist.textOf', { text: item.text })}
            text={item.text}
            maxLength={MAXIMUM_LENGTH}
            onSave={onRename}
            className={clsx(
              'min-w-0 flex-1 py-1.5 pointer-coarse:text-lg',
              isDone && 'text-ink-muted line-through',
            )}
          />
          <IconButton
            label={t('checklist.remove', { text: item.text })}
            icon={<X aria-hidden size={iconSize.small} />}
            onClick={onRemove}
            className="size-8"
          />
        </>
      ) : (
        <span className={isDone ? 'px-2 text-ink-muted line-through' : 'px-2'}>{item.text}</span>
      )}
    </li>
  );
}

export function TaskChecklist({ task, canEdit }: { task: TaskDetail; canEdit: boolean }) {
  const { t } = useTranslation();
  const { add, change, remove } = useChecklist(task.key);
  const [text, setText] = useState('');
  const { done, total } = task.checklist;
  if (!canEdit && total === 0) return null;

  function addItem() {
    if (!text.trim()) return;
    // The text stays in the field when saving fails.
    add.mutate(text.trim(), { onSuccess: () => setText('') });
  }

  return (
    <section>
      <SectionTitle
        title={t('tasks.fields.checklist')}
        detail={total > 0 ? `${String(done)}/${String(total)}` : undefined}
      />
      <ul>
        {task.checklistItems.map((item) => (
          <ChecklistRow
            key={item.id}
            item={item}
            canEdit={canEdit}
            onRename={(text) => change.mutate({ id: item.id, text })}
            onTick={async (isDone) => {
              // A failure is already shown as a message.
              await change.mutateAsync({ id: item.id, isDone }).catch(() => undefined);
            }}
            onRemove={() => remove.mutate(item.id)}
          />
        ))}
      </ul>
      {canEdit && (
        <form
          className="flex gap-2 pt-1"
          onSubmit={(event) => {
            event.preventDefault();
            addItem();
          }}
        >
          <TextInput
            aria-label={t('checklist.add')}
            placeholder={t('checklist.add')}
            maxLength={MAXIMUM_LENGTH}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <Button type="submit" isBusy={add.isPending}>
            {t('common.add')}
          </Button>
        </form>
      )}
    </section>
  );
}
