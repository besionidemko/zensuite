/** Menu of actions opened by a button, fully usable with the keyboard. */
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';

const panelClasses =
  'z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 animate-appear overflow-y-auto rounded-md border border-line bg-surface-raised p-1 shadow-overlay';
const itemClasses =
  'flex h-control cursor-pointer items-center gap-2 rounded-sm px-2 outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-surface-hover';

type MenuProps = {
  /** A single button element that opens the menu. */
  trigger: ReactNode;
  children: ReactNode;
};

export function Menu({ trigger, children }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className={panelClasses}>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type MenuItemProps = {
  icon?: ReactNode;
  tone?: 'neutral' | 'danger';
  disabled?: boolean;
  onSelect: () => void;
  children: ReactNode;
};

export function MenuItem({
  icon,
  tone = 'neutral',
  disabled = false,
  onSelect,
  children,
}: MenuItemProps) {
  return (
    <DropdownMenu.Item
      disabled={disabled}
      onSelect={onSelect}
      className={clsx(itemClasses, tone === 'danger' ? 'text-danger-ink' : 'text-ink')}
    >
      {icon}
      {children}
    </DropdownMenu.Item>
  );
}

type SubmenuProps = { label: string; icon?: ReactNode; children: ReactNode };

export function Submenu({ label, icon, children }: SubmenuProps) {
  return (
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger className={itemClasses}>
        {icon}
        <span className="flex-1">{label}</span>
        <ChevronRight aria-hidden size={iconSize.small} className="text-ink-muted" />
      </DropdownMenu.SubTrigger>
      <DropdownMenu.Portal>
        <DropdownMenu.SubContent collisionPadding={8} className={panelClasses}>
          {children}
        </DropdownMenu.SubContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Sub>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DropdownMenu.Label className="px-2 py-1.5">{children}</DropdownMenu.Label>;
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="my-1 h-px bg-line" />;
}
