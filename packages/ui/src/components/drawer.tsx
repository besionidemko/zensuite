/** Panel that slides in from the left, used for navigation on small screens. */
import { X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';
import { IconButton } from './icon-button.tsx';
import { ModalPanel } from './modal-panel.tsx';

type DrawerProps = {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export function Drawer({ title, closeLabel, onClose, children }: DrawerProps) {
  return (
    <ModalPanel
      onClose={onClose}
      className="inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in flex-col border-r"
    >
      <div className="flex h-14 items-center justify-between pr-2 pl-4">
        <RadixDialog.Title className="text-lg font-semibold">{title}</RadixDialog.Title>
        <IconButton
          label={closeLabel}
          icon={<X aria-hidden size={iconSize.medium} />}
          onClick={onClose}
        />
      </div>
      {children}
    </ModalPanel>
  );
}
