/** Square button showing only an icon, always with a name for screen readers and a tooltip. */
import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import { Tooltip } from './tooltip.tsx';

type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
  label: string;
  icon: ReactNode;
};

export function IconButton({ label, icon, className, ...buttonProps }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        {...buttonProps}
        aria-label={label}
        className={clsx(
          'inline-flex size-control shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors',
          'hover:bg-surface-hover hover:text-ink disabled:pointer-events-none disabled:opacity-50',
          className,
        )}
      >
        {icon}
      </button>
    </Tooltip>
  );
}
