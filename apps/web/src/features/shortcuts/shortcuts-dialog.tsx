/** Lists every keyboard shortcut. */
import { useTranslation } from 'react-i18next';
import { Dialog } from '@zensuite/ui';
import { shortcutModifier } from './shortcut-modifier.ts';

const shortcuts = [
  { keys: [shortcutModifier, 'K'], action: 'palette' },
  { keys: ['/'], action: 'search' },
  { keys: ['C'], action: 'create' },
  { keys: ['T'], action: 'timer' },
  { keys: ['↑', '↓', '←', '→'], action: 'move' },
  { keys: ['↑', '↓', '←', '→'], action: 'cells' },
  { keys: ['Enter'], action: 'open' },
  { keys: [shortcutModifier, 'Enter'], action: 'send' },
  { keys: ['Esc'], action: 'close' },
  { keys: ['?'], action: 'help' },
] as const;

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog title={t('shortcuts.title')} closeLabel={t('common.close')} onClose={onClose}>
      <dl className="flex flex-col">
        {shortcuts.map(({ keys, action }) => (
          <div
            key={action}
            className="flex min-h-10 items-center justify-between gap-4 border-b border-line last:border-b-0"
          >
            <dt>{t(`shortcuts.${action}`)}</dt>
            <dd className="flex gap-1">
              {keys.map((key) => (
                <kbd
                  key={key}
                  className="min-w-6 rounded-sm border border-line-control px-1.5 py-0.5 text-center font-sans text-sm"
                >
                  {key}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
