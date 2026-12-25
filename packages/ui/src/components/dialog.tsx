/** Modal dialog that traps focus, closes with Escape and fills the width on phones. */
import clsx from 'clsx';
import { X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';
import { IconButton } from './icon-button.tsx';
import { ModalPanel } from './modal-panel.tsx';

type DialogProps = {
  title: string;
  description?: string;
  closeLabel: string;
  onClose: () => void;
  /** Forms with several fields side by side need the wide one. */
  size?: 'normal' | 'wide';
  children: ReactNode;
};

export function Dialog({
  title,
  description,
  closeLabel,
  onClose,
  size = 'normal',
  children,
}: DialogProps) {
  return (
    <ModalPanel
      onClose={onClose}
      hasDescription={description !== undefined}
      className={clsx(
        'inset-x-4 top-1/2 mx-auto flex max-h-[85dvh] -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border p-5',
        size === 'wide' ? 'max-w-2xl' : 'max-w-md',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <RadixDialog.Title className="text-lg font-semibold break-words">
            {title}
          </RadixDialog.Title>
          {description && (
            <RadixDialog.Description className="text-ink-muted">
              {description}
            </RadixDialog.Description>
          )}
        </div>
        <IconButton
          label={closeLabel}
          icon={<X aria-hidden size={iconSize.medium} />}
          onClick={onClose}
          className="-mt-1.5 -mr-1.5"
        />
      </div>
      {children}
    </ModalPanel>
  );
}

/** Buttons at the bottom of a dialog, stacked on phones. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>;
}
