/** Edits a list of named things, such as labels, and saves it as a whole. */
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton, iconSize, TextInput } from '@zensuite/ui';
import type { ListDraft, ListItem } from './use-list-draft.ts';

const MAXIMUM_NAME_LENGTH = 60;

type RowOptions<Item extends ListItem> = {
  draft: ListDraft<Item>;
  canEdit: boolean;
  /** Lets people change the order, where it means something. */
  isOrdered?: boolean;
  /** Fields beside the name. */
  renderFields?: (item: Item, change: (changes: Partial<Item>) => void) => ReactNode;
};

type ListEditorProps<Item extends ListItem> = RowOptions<Item> & {
  title: string;
  description: string;
  addLabel: string;
  newItem: Item;
  isSaving: boolean;
  /** Shown above the buttons, for questions that come up before saving. */
  children?: ReactNode;
  onSave: () => void;
};

function EditedRows<Item extends ListItem>({
  draft: { rows, rename, change, move, remove },
  canEdit,
  isOrdered = false,
  renderFields,
}: RowOptions<Item>) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-2">
      {rows.map(({ rowKey, item }, index) => (
        <li key={rowKey} className="flex flex-wrap items-center gap-2 md:flex-nowrap">
          <TextInput
            required
            autoFocus={item.id === undefined}
            aria-label={t('common.name')}
            maxLength={MAXIMUM_NAME_LENGTH}
            value={item.name}
            onChange={(event) => rename(rowKey, event.target.value)}
            className="min-w-40 flex-1 md:max-w-64"
          />
          {renderFields?.(item, (changes) => change(rowKey, changes))}
          {isOrdered && canEdit && (
            <span className="flex">
              <IconButton
                label={t('projectSettings.moveUp', { name: item.name })}
                icon={<ArrowUp aria-hidden size={iconSize.small} />}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              />
              <IconButton
                label={t('projectSettings.moveDown', { name: item.name })}
                icon={<ArrowDown aria-hidden size={iconSize.small} />}
                disabled={index === rows.length - 1}
                onClick={() => move(index, 1)}
              />
            </span>
          )}
          {canEdit && (
            <IconButton
              label={t('projectSettings.remove', { name: item.name })}
              icon={<Trash2 aria-hidden size={iconSize.small} />}
              onClick={() => remove(rowKey)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function ListEditor<Item extends ListItem>({
  title,
  description,
  addLabel,
  newItem,
  isSaving,
  children,
  onSave,
  ...rowOptions
}: ListEditorProps<Item>) {
  const { t } = useTranslation();
  const { draft, canEdit } = rowOptions;
  return (
    <section className="flex flex-col gap-3 border-t border-line py-6">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="max-w-prose text-ink-muted">{description}</p>
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <fieldset disabled={!canEdit} aria-label={title}>
          <EditedRows {...rowOptions} />
          {draft.rows.length === 0 && <p className="text-ink-muted">{t('projectSettings.none')}</p>}
        </fieldset>
        {children}
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<Plus aria-hidden size={iconSize.small} />}
              onClick={() => draft.add(newItem)}
            >
              {addLabel}
            </Button>
            {draft.isChanged && (
              <>
                <Button type="submit" variant="primary" isBusy={isSaving}>
                  {t('common.save')}
                </Button>
                <Button variant="quiet" onClick={draft.reset}>
                  {t('common.cancel')}
                </Button>
              </>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
