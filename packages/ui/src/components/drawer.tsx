/** Panel that slides in from the left, used for navigation on small screens. */
import { X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';
import { focusPanel } from './focus-panel.ts';
import { IconButton } from './icon-button.tsx';

type DrawerProps = {
  title: string;
  closeLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

export function Drawer({ title, closeLabel, open, onOpenChange, children }: DrawerProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <RadixDialog.Content
          onOpenAutoFocus={focusPanel}
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] animate-slide-in flex-col border-r border-line bg-surface-raised"
        >
          <div className="flex h-14 items-center justify-between pr-2 pl-4">
            <RadixDialog.Title className="text-lg font-semibold">{title}</RadixDialog.Title>
            <IconButton
              label={closeLabel}
              icon={<X aria-hidden size={iconSize.medium} />}
              onClick={() => onOpenChange(false)}
            />
          </div>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
