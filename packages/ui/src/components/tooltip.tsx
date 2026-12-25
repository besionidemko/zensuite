/** Names a control on hover and focus. Never the only place where information appears. */
import { Tooltip as RadixTooltip } from 'radix-ui';
import type { ReactNode } from 'react';

const OPEN_DELAY = 400;

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <RadixTooltip.Provider delayDuration={OPEN_DELAY}>{children}</RadixTooltip.Provider>;
}

type TooltipProps = {
  label: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: ReactNode;
};

export function Tooltip({ label, side = 'bottom', children }: TooltipProps) {
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={6}
          className="z-50 animate-appear rounded-sm bg-surface-inverse px-2 py-1 text-xs text-ink-inverse"
        >
          {label}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
