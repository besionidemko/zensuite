/** Modal dialog that traps focus, closes with Escape and fills the width on phones. */
import { X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';
import { focusPanel } from './focus-panel.ts';
import { IconButton } from './icon-button.tsx';

type DialogProps = {
  title: string;
  description?: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, description, closeLabel, onClose, children }: DialogProps) {
  return (
    <RadixDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <RadixDialog.Content
          onOpenAutoFocus={focusPanel}
          {...(!description && { 'aria-describedby': undefined })}
          className="fixed inset-x-4 top-1/2 z-40 mx-auto flex max-h-[85dvh] max-w-md -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border border-line bg-surface-raised p-5 shadow-overlay"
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
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** Buttons at the bottom of a dialog, stacked on phones. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>;
}
