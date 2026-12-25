/** Saved views under one heading, each opened with a click. */
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SavedView } from '@zensuite/contracts';
import { IconButton, iconSize } from '@zensuite/ui';

type ViewListProps = {
  title: string;
  views: SavedView[];
  canRemove: (view: SavedView) => boolean;
  onOpen: (view: SavedView) => void;
  onRemove: (view: SavedView) => void;
};

export function ViewList({ title, views, canRemove, onOpen, onRemove }: ViewListProps) {
  const { t } = useTranslation();
  if (views.length === 0) return null;
  return (
    <section>
      <h3 className="px-2 pt-2 pb-1 text-xs font-medium text-ink-muted">{title}</h3>
      <ul>
        {views.map((view) => (
          <li key={view.id} className="flex items-center">
            <button
              type="button"
              onClick={() => onOpen(view)}
              className="flex h-control min-w-0 flex-1 items-center justify-between gap-3 rounded-sm px-2 text-left hover:bg-surface-hover"
            >
              <span className="truncate">{view.name}</span>
              <span className="shrink-0 text-sm text-ink-muted">{t(`views.${view.view}`)}</span>
            </button>
            {canRemove(view) && (
              <IconButton
                label={t('views.remove', { name: view.name })}
                icon={<Trash2 aria-hidden size={iconSize.small} />}
                onClick={() => onRemove(view)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
