/** Surface over a darkened page that keeps focus inside. The base of dialogs and drawers. */
import clsx from 'clsx';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { usePanelFocus } from './use-panel-focus.ts';

type ModalPanelProps = {
  /** Read to screen readers. Panels with a visible title leave it out and show their own. */
  title?: string;
  /** Set when the children include a `RadixDialog.Description`. */
  hasDescription?: boolean;
  onClose: () => void;
  className: string;
  children: ReactNode;
};

export function ModalPanel({
  title,
  hasDescription = false,
  onClose,
  className,
  children,
}: ModalPanelProps) {
  const focus = usePanelFocus();
  return (
    <RadixDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <RadixDialog.Content
          data-modal
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          {...(!hasDescription && { 'aria-describedby': undefined })}
          className={clsx(
            'fixed z-40 border-line bg-surface-raised shadow-overlay outline-none',
            className,
          )}
        >
          {title && <RadixDialog.Title className="sr-only">{title}</RadixDialog.Title>}
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
