/** Panel over the right side of a page that stays usable behind it. Covers the screen on phones. */
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { usePanelFocus } from './use-panel-focus.ts';

type SidePanelProps = {
  /** Names the panel for screen readers. The content shows its own visible heading. */
  title: string;
  onClose: () => void;
  children: ReactNode;
};

const isWriting = () =>
  document.activeElement?.matches(
    'input:not([type="checkbox"]), textarea, select, [contenteditable="true"]',
  );

export function SidePanel({ title, onClose, children }: SidePanelProps) {
  const focus = usePanelFocus();
  return (
    <RadixDialog.Root open modal={false} onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Content
          {...focus}
          // Clicking the page behind it chooses something else there; only closing closes it.
          onInteractOutside={(event) => event.preventDefault()}
          // While someone writes, Escape belongs to the field, not to the whole panel.
          onEscapeKeyDown={(event) => isWriting() && event.preventDefault()}
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-30 flex w-full animate-slide-in-end flex-col border-l border-line bg-surface-raised shadow-overlay outline-none md:w-160"
        >
          <RadixDialog.Title className="sr-only">{title}</RadixDialog.Title>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
